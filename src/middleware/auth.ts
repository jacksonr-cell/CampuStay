import type { Request, Response, NextFunction } from 'express';
import { adminAuth } from '../lib/firebase-admin.ts';
import { getOrCreateUser, getUserByUid } from '../db/users.ts';
import type { User, UserRole } from '../campus-connect/types.ts';
import { verifySessionToken } from '../campus-connect/server/utils/session.ts';

export interface AuthenticatedRequest extends Request {
  user?: User;
  firebaseUid?: string;
}

export const SESSION_COOKIE_NAME = 'campusstay_sid';

function readCookieValue(cookieHeader: string | undefined, cookieName: string): string | null {
  if (!cookieHeader) return null;
  const pairs = cookieHeader.split(';');
  for (const part of pairs) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    if (key === cookieName) {
      const rawVal = part.slice(eqIndex + 1).trim();
      try {
        return decodeURIComponent(rawVal);
      } catch {
        return rawVal;
      }
    }
  }
  return null;
}

function isSameOriginMutation(req: Request): boolean {
  const method = req.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return true;
  }
  if (req.headers['x-requested-with']) {
    return true;
  }
  const origin = req.headers.origin;
  if (!origin) return false;
  try {
    const originHost = new URL(origin).host;
    const hostHeader = req.headers.host;
    const forwardedHost = typeof req.headers['x-forwarded-host'] === 'string'
      ? req.headers['x-forwarded-host'].split(',')[0].trim()
      : '';
    return originHost === hostHeader || (forwardedHost.length > 0 && originHost === forwardedHost);
  } catch {
    return false;
  }
}

async function resolveUserFromRequest(req: Request): Promise<User | null> {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (!token || token.startsWith('mock_') || token.startsWith('eval_') || token.startsWith('student-')) {
      return null;
    }

    const sessionPayload = verifySessionToken(token);
    if (sessionPayload) {
      const dbUser = await getUserByUid(sessionPayload.uid);
      return dbUser ?? null;
    }

    const decoded = await adminAuth.verifyIdToken(token);
    const email = decoded.email || `${decoded.uid}@campusstay.co.ke`;
    const name = decoded.name || email.split('@')[0] || 'CampusStay User';
    return getOrCreateUser(decoded.uid, email, name, decoded.picture);
  }

  const cookieToken = readCookieValue(req.headers.cookie, SESSION_COOKIE_NAME);
  if (!cookieToken) {
    return null;
  }
  if (!isSameOriginMutation(req)) {
    return null;
  }
  const sessionPayload = verifySessionToken(cookieToken);
  if (!sessionPayload) {
    return null;
  }
  const dbUser = await getUserByUid(sessionPayload.uid);
  return dbUser ?? null;
}

export async function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const user = await resolveUserFromRequest(req);
    if (!user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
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
    const user = await resolveUserFromRequest(req);
    if (user) {
      req.user = user;
      req.firebaseUid = user.id;
    }
  } catch {
    // Public routes proceed cleanly when optional token is invalid/absent
  }
  next();
}

export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({ success: false, error: 'Authentication required' });
      return;
    }
    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        error: `Forbidden: requires ${allowedRoles.join(' or ')} permissions`
      });
      return;
    }
    next();
  };
}

export const requireAdmin = requireRole('admin');
export const requireLandlordOrAdmin = requireRole('landlord', 'admin');
