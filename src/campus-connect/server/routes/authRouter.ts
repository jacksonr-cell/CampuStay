import { Router } from 'express';
import { ensureSeeded } from '../../../db/seed.ts';
import {
  getAllUsers,
  getUserByEmail,
  registerLocalUser,
  exportUserData,
  deleteUserData
} from '../../../db/users.ts';
import { requireAuth, type AuthenticatedRequest } from '../../../middleware/auth.ts';
import { notifyDeskInBackground } from '../utils/notifications.ts';

export const authRouter = Router();

// GET /api/v1/auth/me (Firebase ID Token verified profile)
authRouter.get('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    await ensureSeeded();
    res.json({ success: true, data: req.user });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to resolve profile' });
  }
});

// POST /api/v1/auth/login
authRouter.post('/login', async (req, res) => {
  try {
    await ensureSeeded();
    const { email } = req.body;
    if (!email) {
      return res.status(400).json({ success: false, error: 'Email is required' });
    }

    const user = await getUserByEmail(String(email));
    if (!user) {
      return res.status(404).json({ success: false, error: 'User account not found' });
    }

    res.json({
      success: true,
      data: {
        user,
        token: `session_${user.id}_${Date.now()}`
      },
      message: `Signed in as ${user.fullName} (${user.role})`
    });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Login failed' });
  }
});

// POST /api/v1/auth/register
authRouter.post('/register', async (req, res) => {
  try {
    await ensureSeeded();
    const { email, fullName, role, phoneNumber, university } = req.body;
    if (!email || !fullName) {
      return res.status(400).json({ success: false, error: 'Email and full name are required' });
    }

    const newUser = await registerLocalUser({
      email: String(email),
      fullName: String(fullName),
      role: role || 'landlord',
      phoneNumber,
      university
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

    res.status(201).json({
      success: true,
      data: {
        user: newUser,
        token: `session_${newUser.id}_${Date.now()}`
      },
      message: 'CampusStay account registered successfully'
    });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message || 'Registration failed' });
  }
});

// GET /api/v1/auth/users
authRouter.get('/users', async (_req, res) => {
  try {
    await ensureSeeded();
    const users = await getAllUsers();
    res.json({ success: true, count: users.length, data: users });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to load users' });
  }
});

// GET /api/v1/auth/compliance/export/:userId (KDPA 2019 Right to Access)
authRouter.get('/compliance/export/:userId', async (req, res) => {
  try {
    await ensureSeeded();
    const data = await exportUserData(req.params.userId);
    res.setHeader('Content-Disposition', `attachment; filename=campusstay_data_${req.params.userId}.json`);
    res.json(data);
  } catch (err: any) {
    res.status(404).json({ success: false, error: err.message || 'User data export failed' });
  }
});

// DELETE /api/v1/auth/compliance/delete/:userId (KDPA 2019 Right to Erasure)
authRouter.delete('/compliance/delete/:userId', async (req, res) => {
  try {
    await ensureSeeded();
    const ok = await deleteUserData(req.params.userId);
    if (!ok) {
      return res.status(404).json({ success: false, error: 'User not found' });
    }
    res.json({ success: true, message: 'Personal data deleted and account anonymized per KDPA 2019' });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to fulfill erasure request' });
  }
});
