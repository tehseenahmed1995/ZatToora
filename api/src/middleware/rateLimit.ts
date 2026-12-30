import rateLimit from 'express-rate-limit';
import { AppError } from '../utils/errors';

const limiter = (windowMs: number, limit: number) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: true,
    legacyHeaders: false,
    handler: (_req, _res, next) => {
      next(new AppError('RATE_LIMITED', 429, 'Too many attempts. Try again later.'));
    },
  });

/** Login: 10 attempts per 15 minutes. */
export const loginLimiter = limiter(15 * 60 * 1000, 10);

/** AI stub route: 20 requests per 15 minutes (abuse control from day one). */
export const aiLimiter = limiter(15 * 60 * 1000, 20);
