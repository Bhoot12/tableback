import jwt from 'jsonwebtoken';
import type { Request, Response, NextFunction } from 'express';

export type SessionRole = 'owner' | 'cashier' | 'admin' | 'cafe_owner' | 'super_admin';

export interface SessionPayload {
  role: SessionRole;
  cafeId?: string;
  slug?: string;
  name: string;
  adminEmail?: string;
  impersonated?: boolean;
  ownerPinVersion?: number;
  staffPinVersion?: number;
}

declare global {
  namespace Express {
    interface Request {
      session?: SessionPayload;
      rawBody?: Buffer;
    }
  }
}

export const SESSION_COOKIE_NAME = 'tb_session';

function getJwtSecret(): string {
  const secret = process.env.JWT_SECRET?.trim();
  if (secret && secret.length >= 16) return secret;
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET must be set in production (at least 16 characters)');
  }
  return 'tableback-dev-jwt-secret-change-in-production-32bytes';
}

export function normalizeRole(role: SessionRole): 'super_admin' | 'cafe_owner' | 'cashier' {
  if (role === 'admin' || role === 'super_admin') return 'super_admin';
  if (role === 'owner' || role === 'cafe_owner') return 'cafe_owner';
  return 'cashier';
}

export function signSession(payload: SessionPayload): string {
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '7d' });
}

export function verifySession(token: string): SessionPayload | null {
  try {
    return jwt.verify(token, getJwtSecret()) as SessionPayload;
  } catch {
    return null;
  }
}

export function extractToken(req: Request): string | null {
  const auth = req.headers.authorization;
  if (auth && auth.startsWith('Bearer ')) {
    return auth.slice(7).trim();
  }
  const cookieToken = req.cookies?.[SESSION_COOKIE_NAME];
  if (typeof cookieToken === 'string' && cookieToken.length > 0) {
    return cookieToken;
  }
  return null;
}

export function requireRole(allowedRoles: SessionRole[]) {
  const normalizedAllowed = new Set(allowedRoles.map(normalizeRole));
  return (req: Request, res: Response, next: NextFunction) => {
    const token = extractToken(req);
    if (!token) {
      res.status(401).json({
        error: { code: 'UNAUTHORIZED', message: 'Authentication required' },
      });
      return;
    }
    const payload = verifySession(token);
    if (!payload) {
      res.status(401).json({
        error: { code: 'INVALID_SESSION', message: 'Session expired or invalid' },
      });
      return;
    }
    if (!normalizedAllowed.has(normalizeRole(payload.role))) {
      res.status(403).json({
        error: {
          code: 'FORBIDDEN',
          message: `Role '${payload.role}' does not have permission for this action`,
        },
      });
      return;
    }
    req.session = payload;
    next();
  };
}

export function apiError(res: Response, status: number, code: string, message: string, details?: unknown) {
  res.status(status).json({
    error: { code, message, ...(details !== undefined ? { details } : {}) },
  });
}
