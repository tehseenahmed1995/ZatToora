/** Maps API machine error codes and field paths to message-catalog keys,
 * so the UI renders Arabic or English without the API shipping strings. */
export function errorKey(code: string): string {
  return `errors.${code in ERROR_KEYS ? ERROR_KEYS[code] : 'INTERNAL_ERROR'}`;
}

const ERROR_KEYS: Record<string, string> = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHENTICATED: 'UNAUTHENTICATED',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  INVALID_STATE: 'INVALID_STATE',
  RATE_LIMITED: 'RATE_LIMITED',
  NOT_IMPLEMENTED: 'NOT_IMPLEMENTED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  network: 'network',
};

/** API field paths look like 'body.email' or 'query.search'; the leaf name
 * maps onto the shared fields.* catalog section. */
export function fieldKey(path: string): string | null {
  const leaf = path.split('.').pop();
  return leaf ? `fields.${leaf}` : null;
}
