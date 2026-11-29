import type { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getOrCreateUser } from '../db/users.ts';
import type { User } from '../campus-connect/types.ts';

export interface AuthenticatedRequest extends Request {
  user?: User;
  firebaseUid?: string;
}

async function resolveUserFromAuthHeader(req: Request): Promise<User | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }

  const token = authHeader.slice(7).trim();
  if (!token || token.startsWith('mock_')) {
    return null;
  }

  const decoded = await adminAuth.verifyIdToken(token);
  const email = decoded.email || `${decoded.uid}@campusstay.co.ke`;
  const name = decoded.name || email.split('@')[0] || 'CampusStay User';
  return getOrCreateUser(decoded.uid, email, name, decoded.picture);
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({ success: false, error: 'Missing Authorization Bearer token' });
      return;
    }

    const user = await resolveUserFromAuthHeader(req);
    if (!user) {
      res.status(401).json({ success: false, error: 'Invalid or expired authentication token' });
      return;
    }

    req.user = user;
    req.firebaseUid = user.id;
    next();
  } catch (err) {
    console.error('Auth verification error:', err);
    res.status(401).json({ success: false, error: 'Authentication verification failed' });
  }
}

export async function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await resolveUserFromAuthHeader(req);
    if (user) {
      req.user = user;
      req.firebaseUid = user.id;
    }
  } catch {
    // Public routes proceed cleanly when optional token is invalid/absent
  }
  next();
}
