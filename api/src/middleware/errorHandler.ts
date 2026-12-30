import type { Request, Response, NextFunction } from 'express';
import type { ErrorCode } from '../utils/errors';
import { AppError, notFound } from '../utils/errors';

interface ErrorBody {
  error: { code: ErrorCode | string; message: string; fields?: Record<string, string> };
}

function write(res: Response, status: number, body: ErrorBody): void {
  res.status(status).json(body);
}

/** Terminal middleware: consistent JSON error shape with machine codes and
 * no stack traces in production. Mongoose errors are normalized too. */
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    const body: ErrorBody = { error: { code: err.code, message: err.message } };
    if (Object.keys(err.fields).length > 0) body.error.fields = err.fields;
    return write(res, err.status, body);
  }

  const anyErr = err as { name?: string; code?: number; message?: string } | null;
  if (anyErr?.name === 'CastError') {
    return write(res, 400, { error: { code: 'VALIDATION_ERROR', message: 'Invalid identifier' } });
  }
  if (anyErr?.name === 'ValidationError') {
    return write(res, 400, {
      error: { code: 'VALIDATION_ERROR', message: 'Document validation failed' },
    });
  }
  if (anyErr?.name === 'MongoServerError' && anyErr.code === 11000) {
    return write(res, 409, {
      error: { code: 'CONFLICT', message: 'A record with the same unique value already exists' },
    });
  }

  const message =
    process.env.NODE_ENV === 'production' ? 'Unexpected server error' : anyErr?.message ?? 'Unexpected server error';
  if (process.env.NODE_ENV !== 'production') {
    console.error(err);
  }
  return write(res, 500, { error: { code: 'INTERNAL_ERROR', message } });
}

/** Unknown API routes answer with the same error shape (404). */
export function apiNotFound(): void {
  throw notFound('API route not found');
}
