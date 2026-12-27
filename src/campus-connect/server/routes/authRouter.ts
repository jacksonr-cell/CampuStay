import { Router, type Request, type Response } from 'express';
import { ensureSeeded } from '../../../db/seed.ts';
import {
  authenticateUserWithPassword,
  claimFirstAdminPassword,
  createPasswordResetToken,
  getAdminClaimStatus,
  getAllUsers,
  registerLocalUser,
  resetPasswordWithToken,
  exportUserData,
  deleteUserData
} from '../../../db/users.ts';
import {
  SESSION_COOKIE_NAME,
  optionalAuth,
  requireAdmin,
  requireAuth,
  type AuthenticatedRequest
} from '../../../middleware/auth.ts';
import { signSessionToken } from '../utils/session.ts';
import {
  dispatchEmailNotification,
  getEmailConfigStatus,
  notifyDeskInBackground
} from '../utils/notifications.ts';
import { createRateLimiter } from '../../../middleware/rateLimit.ts';

export const authRouter = Router();

const authAttemptLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 25,
  keyPrefix: 'auth_attempt',
  message: 'Too many authentication attempts. Please wait before trying again.'
});

const registerAttemptLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  maxRequests: 15,
  keyPrefix: 'auth_register',
  message: 'Too many registration attempts from this network. Please try again later.'
});

function isHttpsRequest(req: Request): boolean {
  const forwardedProto = String(req.headers['x-forwarded-proto'] || '').split(',')[0].trim().toLowerCase();
  return req.secure || req.protocol === 'https' || forwardedProto === 'https';
}

function setSessionCookie(req: Request, res: Response, token: string) {
  const isHttps = isHttpsRequest(req);
  const cookieParts = [
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'Path=/',
    'HttpOnly',
    'Max-Age=86400'
  ];
  if (isHttps) {
    cookieParts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    cookieParts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', cookieParts.join('; '));
}

function clearSessionCookie(req: Request, res: Response) {
  const isHttps = isHttpsRequest(req);
  const cookieParts = [
    `${SESSION_COOKIE_NAME}=`,
    'Path=/',
    'HttpOnly',
    'Max-Age=0'
  ];
  if (isHttps) {
    cookieParts.push('Secure', 'SameSite=None', 'Partitioned');
  } else {
    cookieParts.push('SameSite=Lax');
  }
  res.setHeader('Set-Cookie', cookieParts.join('; '));
}

// GET /api/v1/auth/session (Silent session check on page load without 401 console noise)
authRouter.get('/session', optionalAuth, async (req: AuthenticatedRequest, res) => {
  try {
    await ensureSeeded();
    if (!req.user) {
      return res.json({ success: true, authenticated: false, data: null });
    }
    const token = signSessionToken(req.user.id, req.user.role);
    res.json({
      success: true,
      authenticated: true,
      data: { user: req.user, token }
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to inspect session' });
  }
});

// GET /api/v1/auth/me (Session cookie, signed Bearer token, or Firebase ID Token verified profile)
authRouter.get('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    await ensureSeeded();
    const token = signSessionToken(req.user!.id, req.user!.role);
    res.json({ success: true, data: req.user, token });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to resolve profile' });
  }
});

// GET /api/v1/auth/admin-setup-status
authRouter.get('/admin-setup-status', async (_req, res) => {
  try {
    await ensureSeeded();
    const status = await getAdminClaimStatus();
    res.json({ success: true, data: status });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to inspect admin setup status' });
  }
});

// POST /api/v1/auth/admin-claim (one-time first-run setup when ADMIN_PASSCODE env is unset)
authRouter.post('/admin-claim', authAttemptLimiter, async (req, res) => {
  try {
    await ensureSeeded();
    const email = String(req.body?.email || '').trim();
    const password = String(req.body?.password || '');

    const result = await claimFirstAdminPassword(email, password);
    if (!result.user) {
      return res.status(result.status || 403).json({
        success: false,
        error: result.error || 'Unable to claim administrator setup.'
      });
    }

    const token = signSessionToken(result.user.id, result.user.role);
    setSessionCookie(req, res, token);
    res.json({
      success: true,
      data: { user: result.user, token },
      message: 'Administrator credentials configured and signed in.'
    });
  } catch (err: any) {
    console.error('Admin claim error:', err?.message || err);
    res.status(500).json({ success: false, error: 'Failed to claim administrator setup' });
  }
});

// POST /api/v1/auth/login
authRouter.post('/login', authAttemptLimiter, async (req, res) => {
  try {
    await ensureSeeded();
    const email = String(req.body?.email || '').trim();
    const password = String(req.body?.password || '');
    if (!email || !password) {
      return res.status(400).json({ success: false, error: 'Email and password are required.' });
    }

    const authResult = await authenticateUserWithPassword(email, password);
    if (!authResult.user) {
      return res.status(401).json({
        success: false,
        error: authResult.error || 'Invalid email or password.'
      });
    }

    const token = signSessionToken(authResult.user.id, authResult.user.role);
    setSessionCookie(req, res, token);
    res.json({
      success: true,
      data: {
        user: authResult.user,
        token
      },
      message: `Signed in as ${authResult.user.fullName} (${authResult.user.role})`
    });
  } catch (err: any) {
    console.error('Login error:', err?.message || err);
    res.status(500).json({ success: false, error: 'Login failed' });
  }
});

// POST /api/v1/auth/register
authRouter.post('/register', registerAttemptLimiter, async (req, res) => {
  try {
    await ensureSeeded();
    const { email, fullName, password, role, phoneNumber, university } = req.body || {};
    if (!email || !fullName || !password) {
      return res.status(400).json({
        success: false,
        error: 'Email, full name, and password are required.'
      });
    }

    if (role === 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Administrator accounts cannot be created via public registration.'
      });
    }

    const newUser = await registerLocalUser({
      email: String(email),
      fullName: String(fullName),
      password: String(password),
      role: role === 'landlord' ? 'landlord' : 'student',
      phoneNumber: phoneNumber ? String(phoneNumber) : undefined,
      university: university ? String(university) : undefined
    });

    if (newUser.role === 'landlord') {
      void notifyDeskInBackground({
        id: `reg-${newUser.id}-${Date.now()}`,
        name: newUser.fullName,
        email: newUser.email,
        phone: newUser.phoneNumber,
        topic: 'New Landlord Registration',
        message: `New landlord account registered: ${newUser.fullName} (${newUser.email}${
          newUser.phoneNumber ? ` · ${newUser.phoneNumber}` : ''
        }).`
      });
    }

    const token = signSessionToken(newUser.id, newUser.role);
    setSessionCookie(req, res, token);
    res.status(201).json({
      success: true,
      data: {
        user: newUser,
        token
      },
      message: 'CampusStay account registered successfully'
    });
  } catch (err: any) {
    const status = err.message?.includes('Administrator') ? 403 : 400;
    res.status(status).json({ success: false, error: err.message || 'Registration failed' });
  }
});

// POST /api/v1/auth/forgot-password
authRouter.post('/forgot-password', authAttemptLimiter, async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const email = String(req.body?.email || '').trim().toLowerCase();
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({ success: false, error: 'Please enter a valid email address.' });
    }

    const emailStatus = getEmailConfigStatus();
    if (!emailStatus.emailConfigured) {
      return res.status(503).json({
        success: false,
        error:
          'Automated reset emails are not configured yet on this server. Please contact the CampusStay desk (jacksonkipchumba001@gmail.com) for account recovery.'
      });
    }

    const issued = await createPasswordResetToken(email);
    if (issued) {
      const configuredAppUrl = (process.env.APP_URL || '').trim();
      const hostHeader = typeof req.headers.host === 'string' ? req.headers.host.trim() : '';
      const safeHost = /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(hostHeader) ? hostHeader : '';
      const proto = isHttpsRequest(req) ? 'https' : 'http';
      let safeBase = 'http://localhost:3000';
      if (configuredAppUrl) {
        try {
          safeBase = new URL(configuredAppUrl).origin;
        } catch {
          // keep fallback
        }
      } else if (safeHost) {
        safeBase = `${proto}://${safeHost}`;
      }
      const resetUrl = `${safeBase}/?resetToken=${issued.rawToken}`;

      void dispatchEmailNotification({
        id: `pwreset-${Date.now()}`,
        name: 'CampusStay Security',
        email: 'jacksonkipchumba001@gmail.com',
        targetEmail: issued.user.email,
        topic: 'Reset your CampusStay password',
        message: `We received a request to reset your CampusStay password.\n\nOpen this single-use link within 30 minutes to choose a new password:\n${resetUrl}\n\nIf you did not request this, you can safely ignore this email.`
      });
    }

    res.json({
      success: true,
      message: 'If an eligible account exists for that email, a password reset link has been sent.'
    });
  } catch (err: any) {
    console.error('Forgot password error:', err?.message || err);
    res.status(500).json({ success: false, error: 'Unable to process password reset request.' });
  }
});

// POST /api/v1/auth/reset-password
authRouter.post('/reset-password', authAttemptLimiter, async (req: Request, res: Response) => {
  try {
    await ensureSeeded();
    const token = String(req.body?.token || '').trim();
    const newPassword = String(req.body?.newPassword || '');
    const result = await resetPasswordWithToken(token, newPassword);
    if (!result.ok) {
      return res.status(400).json({ success: false, error: result.error });
    }

    const sessionToken = signSessionToken(result.user.id, result.user.role);
    setSessionCookie(req, res, sessionToken);
    res.json({
      success: true,
      data: { user: result.user, token: sessionToken },
      message: 'Your password has been updated and you are now signed in.'
    });
  } catch (err: any) {
    console.error('Reset password error:', err?.message || err);
    res.status(500).json({ success: false, error: 'Failed to reset password.' });
  }
});

// POST /api/v1/auth/logout
authRouter.post('/logout', (req, res) => {
  clearSessionCookie(req, res);
  res.json({ success: true, message: 'Signed out cleanly' });
});

// GET /api/v1/auth/users (Admin only)
authRouter.get('/users', requireAuth, requireAdmin, async (_req, res) => {
  try {
    await ensureSeeded();
    const users = await getAllUsers();
    res.json({ success: true, count: users.length, data: users });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to load users' });
  }
});

// GET /api/v1/auth/compliance/export/:userId (KDPA 2019 Right to Access — self or admin only)
authRouter.get('/compliance/export/:userId', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    await ensureSeeded();
    if (req.user!.id !== req.params.userId && req.user!.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: You may only export your own personal data.'
      });
    }
    const data = await exportUserData(req.params.userId);
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=campusstay_data_${req.params.userId.replace(/[^a-zA-Z0-9_-]/g, '')}.json`
    );
    res.json(data);
  } catch (err: any) {
    const status = err.message === 'User not found' ? 404 : 500;
    res.status(status).json({ success: false, error: err.message || 'User data export failed' });
  }
});

// DELETE /api/v1/auth/compliance/delete/:userId (KDPA 2019 Right to Erasure — self or admin only)
authRouter.delete('/compliance/delete/:userId', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    await ensureSeeded();
    if (req.user!.id !== req.params.userId && req.user!.role !== 'admin') {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: You may only delete your own personal data.'
      });
    }
    const ok = await deleteUserData(req.params.userId);
    if (!ok) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    if (req.user!.id === req.params.userId) {
      clearSessionCookie(req, res);
    }
    res.json({ success: true, message: 'Personal data deleted and account anonymized per KDPA 2019' });
  } catch (err: any) {
    const isAdminBlock = err.message?.includes('Administrator');
    if (!isAdminBlock) {
      console.error('Erasure error:', err?.message || err);
    }
    res.status(isAdminBlock ? 403 : 500).json({
      success: false,
      error: isAdminBlock ? err.message : 'Failed to fulfill erasure request'
    });
  }
});

