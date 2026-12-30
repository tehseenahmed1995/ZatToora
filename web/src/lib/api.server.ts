import { cookies } from 'next/headers';
import { API_BASE, ApiError, type ApiErrorBody } from './api';

/** Server-component fetch that forwards the session cookie. Used by guarded
 * layouts and server-rendered list pages. Kept in its own module so client
 * bundles never pull next/headers. */
export async function serverFetch<T>(path: string): Promise<T> {
  const jar = cookies();
  const session = jar.get('pti_session');
  const response = await fetch(`${API_BASE}/api${path}`, {
    headers: session ? { cookie: `pti_session=${session.value}` } : {},
    cache: 'no-store',
  });
  const text = await response.text();
  const body = text ? JSON.parse(text) : {};
  if (!response.ok) {
    const err = (body as ApiErrorBody).error;
    throw new ApiError(err?.code ?? 'INTERNAL_ERROR', err?.message ?? '', err?.fields ?? {});
  }
  return body as T;
}

export { ApiError };
