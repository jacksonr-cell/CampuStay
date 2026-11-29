import { Router } from 'express';
import { ensureSeeded } from '../../../db/seed.ts';
import {
  getAllUsers,
  getUserByEmail,
  updateAuthenticatedUserProfile,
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

// Login and registration are backed by Firebase Authentication.
// The requireAuth middleware verifies the Firebase ID token before either route runs.
authRouter.post('/login', requireAuth, async (req: AuthenticatedRequest, res) => {
  res.json({ success: true, data: req.user, message: 'Authenticated with Firebase.' });
});

authRouter.post('/register', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const { fullName, role, phoneNumber, university } = req.body;
    const user = await updateAuthenticatedUserProfile(req.user!.id, {
      fullName: typeof fullName === 'string' ? fullName : undefined,
      phoneNumber: typeof phoneNumber === 'string' ? phoneNumber : undefined,
      university: typeof university === 'string' ? university : undefined,
      role: role === 'landlord' ? 'landlord' : 'student'
    });
    res.status(200).json({
      success: true,
      data: user,
      message: 'CampusStay profile saved.'
    });
  } catch (err: any) {
    res.status(400).json({ success: false, error: err.message || 'Registration failed' });
  }
});

// GET /api/v1/auth/users
authRouter.get('/users', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (req.user?.role !== 'admin') {
    res.status(403).json({ success: false, error: 'Administrator access required' });
    return;
  }
  try {
    await ensureSeeded();
    const users = await getAllUsers();
    res.json({ success: true, count: users.length, data: users });
  } catch (err: any) {
    res.status(500).json({ success: false, error: err.message || 'Failed to load users' });
  }
});

// GET /api/v1/auth/compliance/export/:userId (KDPA 2019 Right to Access)
authRouter.get('/compliance/export/:userId', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (req.user?.id !== req.params.userId && req.user?.role !== 'admin') {
    res.status(403).json({ success: false, error: 'You can only export your own account data' });
    return;
  }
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
authRouter.delete('/compliance/delete/:userId', requireAuth, async (req: AuthenticatedRequest, res) => {
  if (req.user?.id !== req.params.userId && req.user?.role !== 'admin') {
    res.status(403).json({ success: false, error: 'You can only delete your own account data' });
    return;
  }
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
