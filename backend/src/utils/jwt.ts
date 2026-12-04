import crypto from 'node:crypto';
import jwt, { type SignOptions } from 'jsonwebtoken';
import type { Response } from 'express';
import { env } from '../config/env.js';

export interface JwtUserPayload {
  sub: number;
  email: string;
  role: 'worker' | 'client' | 'admin';
}

export function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

export function generateRandomToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('hex');
}

export function signAccessToken(payload: JwtUserPayload): string {
  return jwt.sign(payload, env.jwtAccessSecret, {
    expiresIn: env.jwtAccessExpiresIn as SignOptions['expiresIn'],
  });
}

export function signRefreshToken(payload: JwtUserPayload): string {
  return jwt.sign(payload, env.jwtRefreshSecret, {
    expiresIn: env.jwtRefreshExpiresIn as SignOptions['expiresIn'],
  });
}

export function verifyAccessToken(token: string): JwtUserPayload {
  const decoded = jwt.verify(token, env.jwtAccessSecret) as unknown as JwtUserPayload;
  return decoded;
}

export function verifyRefreshToken(token: string): JwtUserPayload {
  const decoded = jwt.verify(token, env.jwtRefreshSecret) as unknown as JwtUserPayload;
  return decoded;
}

export function setAuthCookies(res: Response, accessToken: string, refreshToken: string): void {
  const common = {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: (env.isProd ? 'none' : 'lax') as 'none' | 'lax',
    path: '/',
  };

  res.cookie('bsg_access', accessToken, {
    ...common,
    maxAge: 15 * 60 * 1000,
  });

  res.cookie('bsg_refresh', refreshToken, {
    ...common,
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function clearAuthCookies(res: Response): void {
  const common = {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: (env.isProd ? 'none' : 'lax') as 'none' | 'lax',
    path: '/',
  };
  res.clearCookie('bsg_access', common);
  res.clearCookie('bsg_refresh', common);
}
