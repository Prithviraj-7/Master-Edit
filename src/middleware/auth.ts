import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { users } from '../db/schema.ts';
import { eq } from 'drizzle-orm';

export interface AuthRequest extends Request {
  user?: DecodedIdToken;
  dbUser?: {
    id: number;
    uid: string;
    email: string;
    displayName: string | null;
    role: string;
  };
}

const DEFAULT_ADMIN_EMAILS = ['asusinhaasusinha898@gmail.com'];

function getAdminEmailAllowlist(): Set<string> {
  const fromEnv = (process.env['ADMIN_EMAILS'] || '')
    .split(',')
    .map((email) => email.trim().toLowerCase())
    .filter(Boolean);
  return new Set([...DEFAULT_ADMIN_EMAILS, ...fromEnv]);
}

export function isAllowlistedAdmin(email: string | undefined): boolean {
  if (!email) return false;
  return getAdminEmailAllowlist().has(email.trim().toLowerCase());
}

export const syncAuthenticatedUser = async (decoded: DecodedIdToken) => {
  const email = (decoded.email || '').trim().toLowerCase();
  const displayName = decoded.name || '';
  const allowlisted = isAllowlistedAdmin(email);

  const existing = await db
    .select({
      id: users.id,
      uid: users.uid,
      email: users.email,
      displayName: users.displayName,
      role: users.role,
    })
    .from(users)
    .where(eq(users.uid, decoded.uid))
    .limit(1);

  if (existing.length > 0) {
    const current = existing[0];
    const nextRole = allowlisted ? 'admin' : current.role;
    const [updated] = await db
      .update(users)
      .set({
        email: email || current.email,
        displayName: displayName || current.displayName,
        role: nextRole,
        updatedAt: new Date(),
      })
      .where(eq(users.uid, decoded.uid))
      .returning({
        id: users.id,
        uid: users.uid,
        email: users.email,
        displayName: users.displayName,
        role: users.role,
      });
    return updated;
  }

  const [created] = await db
    .insert(users)
    .values({
      uid: decoded.uid,
      email,
      displayName,
      role: allowlisted ? 'admin' : 'viewer',
    })
    .onConflictDoUpdate({
      target: users.uid,
      set: {
        email,
        displayName,
        ...(allowlisted ? { role: 'admin' } : {}),
        updatedAt: new Date(),
      },
    })
    .returning({
      id: users.id,
      uid: users.uid,
      email: users.email,
      displayName: users.displayName,
      role: users.role,
    });

  return created;
};

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication token missing.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    req.dbUser = await syncAuthenticatedUser(decoded);
    next();
  } catch (error) {
    console.error('Firebase token verification failed:', error);
    res.status(401).json({ error: 'Invalid or expired authentication session.' });
  }
};

export const requireAdmin = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  await requireAuth(req, res, () => {
    if (!req.dbUser || req.dbUser.role !== 'admin') {
      res.status(403).json({
        error: 'Access denied. Only authorized studio administrators can access this area.',
      });
      return;
    }
    next();
  });
};
