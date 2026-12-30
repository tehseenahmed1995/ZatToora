import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import type { Response } from 'express';
import { env } from '../config/env';

/** bcryptjs (pure JS) at cost 12 per the blueprint; hashes are never logged
 * or returned. Laravel analogue: Hash::make / Hash::check. */
export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 12);
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}

export const SESSION_COOKIE = 'pti_session';
const SESSION_MAX_AGE_SECONDS = 7 * 24 * 60 * 60;

/** JWT (7-day) delivered in an httpOnly cookie. In production the web app
 * lives on a different origin (Vercel) than the API, so the cookie must be
 * SameSite=None + Secure for cross-site requests with credentials. */
export function setSessionCookie(res: Response, token: string): void {
  res.cookie(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
    maxAge: SESSION_MAX_AGE_SECONDS * 1000,
    path: '/api',
  });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(SESSION_COOKIE, {
    httpOnly: true,
    secure: env.NODE_ENV === 'production',
    sameSite: env.NODE_ENV === 'production' ? 'none' : 'lax',
    path: '/api',
  });
}

export interface SessionTokenUser {
  _id: unknown;
  email: string;
  role: 'owner' | 'accountant';
  businessId: unknown;
}

export function signSessionToken(user: SessionTokenUser): string {
  return jwt.sign(
    { email: user.email, role: user.role, businessId: String(user.businessId) },
    env.JWT_SECRET,
    { subject: String(user._id) },
  );
}

export function verifySessionToken(token: string): { sub: string } {
  return jwt.verify(token, env.JWT_SECRET) as { sub: string };
}
