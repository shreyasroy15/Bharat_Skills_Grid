import type { Request, Response, NextFunction } from 'express';
import { eq } from 'drizzle-orm';
import { ZodError } from 'zod';
import { verifyAccessToken, type JwtUserPayload } from '../utils/jwt.js';
import { AppError } from '../utils/errors.js';
import { getDb, schema } from '../db/index.js';
import { env } from '../config/env.js';

export interface AuthenticatedRequest extends Request {
  user?: JwtUserPayload & {
    name: string;
    isActive: boolean;
    preferredLanguage: string;
  };
}

function extractToken(req: Request): string | null {
  const cookieToken = req.cookies?.bsg_access;
  if (typeof cookieToken === 'string' && cookieToken.length > 0) {
    return cookieToken;
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

export async function authenticate(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  try {
    const token = extractToken(req);
    if (!token) {
      throw new AppError('Authentication required. Please log in.', 401, 'UNAUTHORIZED');
    }

    const decoded = verifyAccessToken(token);
    const db = getDb();
    const [user] = await db
      .select({
        id: schema.users.id,
        email: schema.users.email,
        name: schema.users.name,
        role: schema.users.role,
        isActive: schema.users.isActive,
        status: schema.users.status,
        preferredLanguage: schema.users.preferredLanguage,
      })
      .from(schema.users)
      .where(eq(schema.users.id, decoded.sub))
      .limit(1);

    if (!user || !user.isActive || user.status === 'suspended') {
      throw new AppError('Account is inactive or suspended.', 403, 'ACCOUNT_INACTIVE');
    }

    req.user = {
      sub: user.id,
      email: user.email,
      role: user.role as 'worker' | 'client' | 'admin',
      name: user.name,
      isActive: user.isActive,
      preferredLanguage: user.preferredLanguage,
    };

    next();
  } catch (err) {
    if (err instanceof AppError) {
      next(err);
      return;
    }
    next(new AppError('Invalid or expired session token.', 401, 'INVALID_TOKEN'));
  }
}

export async function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): Promise<void> {
  const token = extractToken(req);
  if (!token) {
    next();
    return;
  }
  try {
    const decoded = verifyAccessToken(token);
    const db = getDb();
    const [user] = await db
      .select({
        id: schema.users.id,
        email: schema.users.email,
        name: schema.users.name,
        role: schema.users.role,
        isActive: schema.users.isActive,
        preferredLanguage: schema.users.preferredLanguage,
      })
      .from(schema.users)
      .where(eq(schema.users.id, decoded.sub))
      .limit(1);

    if (user && user.isActive) {
      req.user = {
        sub: user.id,
        email: user.email,
        role: user.role as 'worker' | 'client' | 'admin',
        name: user.name,
        isActive: user.isActive,
        preferredLanguage: user.preferredLanguage,
      };
    }
  } catch {
    // Ignore invalid optional token
  }
  next();
}

export function requireRole(...roles: Array<'worker' | 'client' | 'admin'>) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
    if (!req.user) {
      next(new AppError('Authentication required.', 401, 'UNAUTHORIZED'));
      return;
    }
    if (!roles.includes(req.user.role)) {
      next(new AppError('You do not have permission to perform this action.', 403, 'FORBIDDEN'));
      return;
    }
    next();
  };
}

export function csrfProtection(req: Request, _res: Response, next: NextFunction): void {
  const safeMethods = ['GET', 'HEAD', 'OPTIONS'];
  if (safeMethods.includes(req.method)) {
    next();
    return;
  }

  // Only enforce strict origin check when cookie auth is present and no Bearer token is used
  const hasCookie = Boolean(req.cookies?.bsg_access || req.cookies?.bsg_refresh);
  const hasBearer = Boolean(req.headers.authorization?.startsWith('Bearer '));
  if (!hasCookie || hasBearer) {
    next();
    return;
  }

  const origin = req.headers.origin || req.headers.referer;
  if (!origin) {
    next();
    return;
  }

  const allowedOrigins = [env.frontendUrl, env.backendUrl, 'http://localhost:5173', 'http://127.0.0.1:5173'];
  const matches = allowedOrigins.some((allowed) => origin.startsWith(allowed));
  if (!matches && env.isProd) {
    next(new AppError('CSRF origin validation failed.', 403, 'CSRF_BLOCKED'));
    return;
  }

  next();
}

export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      success: false,
      code: err.code,
      message: err.message,
      ...(err.details ? { details: err.details } : {}),
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      success: false,
      code: 'VALIDATION_ERROR',
      message: 'Validation failed. Please check the submitted fields.',
      details: err.issues.map((issue) => ({
        path: issue.path.join('.'),
        message: issue.message,
      })),
    });
    return;
  }

  const message = err instanceof Error ? err.message : 'Internal server error';
  if (!env.isProd) {
    console.error('Unhandled API error:', err);
  }
  res.status(500).json({
    success: false,
    code: 'INTERNAL_ERROR',
    message: env.isProd ? 'An unexpected server error occurred.' : message,
  });
}
