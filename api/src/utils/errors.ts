/** Consistent machine-readable error codes. The frontend maps these to
 * localized Arabic/English messages; the API never ships localized strings. */
export type ErrorCode =
  | 'VALIDATION_ERROR'
  | 'UNAUTHENTICATED'
  | 'FORBIDDEN'
  | 'NOT_FOUND'
  | 'CONFLICT'
  | 'INVALID_STATE'
  | 'RATE_LIMITED'
  | 'INTERNAL_ERROR'
  | 'NOT_IMPLEMENTED';

export class AppError extends Error {
  constructor(
    public readonly code: ErrorCode,
    public readonly status: number,
    message: string,
    public readonly fields: Record<string, string> = {},
  ) {
    super(message);
    this.name = 'AppError';
  }
}

export const badRequest = (message: string, fields: Record<string, string> = {}) =>
  new AppError('VALIDATION_ERROR', 400, message, fields);

export const unauthenticated = (message = 'Authentication required') =>
  new AppError('UNAUTHENTICATED', 401, message);

export const forbidden = (message = 'You do not have permission to do this') =>
  new AppError('FORBIDDEN', 403, message);

export const notFound = (message = 'Resource not found') =>
  new AppError('NOT_FOUND', 404, message);

export const invalidState = (message: string) =>
  new AppError('INVALID_STATE', 422, message);

export const conflict = (message: string) => new AppError('CONFLICT', 409, message);

export const notImplemented = (message: string) =>
  new AppError('NOT_IMPLEMENTED', 501, message);
