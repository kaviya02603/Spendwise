export class ApiError extends Error {
  constructor(readonly status: number, message: string, readonly fields?: Record<string, string>) {
    super(message);
  }
}

export const sessionExpired = 'spendwise:session-expired';

export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.method && init.method !== 'GET') headers.set('X-SpendWise-Request', '1');
  if (init.body) headers.set('Content-Type', 'application/json');
  let response: Response;
  try {
    response = await fetch(`/api/v1${path}`, { ...init, headers, credentials: 'same-origin' });
  } catch (error) {
    if (init.signal?.aborted) throw error;
    throw new ApiError(0, 'Could not reach SpendWise. Check your connection and try again.');
  }
  if (response.status === 204) return undefined as T;
  const result = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && !['/auth/login', '/auth/register', '/auth/me'].includes(path)) {
      window.dispatchEvent(new Event(sessionExpired));
    }
    const unavailable = [502, 503, 504].includes(response.status)
      || (response.status >= 500 && result === null);
    const message = result?.error?.code === 'CSRF_REJECTED'
      ? 'This request could not be verified. Open SpendWise at its configured address and try again.'
      : unavailable
        ? 'The SpendWise API is unavailable. Make sure the backend is running, then try again.'
        : result?.error?.message ?? 'SpendWise could not complete this request.';
    throw new ApiError(response.status, message, result?.error?.fields);
  }
  if (result === null) throw new ApiError(response.status, 'The server returned an invalid response. Please retry.');
  return result;
}

export type User = { id: string; fullName: string; email: string };
export type Data<T> = { data: T };
