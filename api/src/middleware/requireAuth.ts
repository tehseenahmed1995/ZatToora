import type { RequestHandler } from 'express';
import { User } from '../models/User';
import { verifySessionToken } from '../utils/auth';
import { unauthenticated, forbidden } from '../utils/errors';

/** Loads the authenticated user from the httpOnly session cookie and scopes
 * every downstream query to that user's businessId (tenant isolation).
 * Laravel analogue: auth:sanctum middleware + global scope. */
export const requireAuth: RequestHandler = (req, _res, next) => {
  const token = req.cookies?.pti_session as string | undefined;
  if (!token) return next(unauthenticated());
  try {
    const claims = verifySessionToken(token);
    User.findById(claims.sub)
      .then((user) => {
        if (!user) return next(unauthenticated());
        req.user = {
          id: String(user.id),
          email: user.email,
          role: user.role,
          businessId: String(user.businessId),
        };
        next();
      })
      .catch(() => next(unauthenticated()));
  } catch {
    return next(unauthenticated());
  }
};

/** Role gate for sensitive actions (e.g. cancelling an issued invoice).
 * Services re-check the same rule; defense in depth. */
export function requireRole(role: 'owner' | 'accountant'): RequestHandler {
  return (req, _res, next) => {
    if (!req.user) return next(unauthenticated());
    if (req.user.role !== role) return next(forbidden('This action requires the owner role'));
    return next();
  };
}
