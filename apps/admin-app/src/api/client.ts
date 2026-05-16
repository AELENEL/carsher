const API_BASE = '/api';

export async function apiFetch<T>(path: string, options: RequestInit = {}): Promise<T> {
  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers ?? {}),
    },
  });

  if (!res.ok) {
    let message = 'Request failed';
    try {
      const err = await res.json() as { error: string };
      message = err.error ?? message;
    } catch {
      // non-JSON error response
    }
    throw new Error(message);
  }

  const json = await res.json() as unknown;
  if (json !== null && typeof json === 'object' && !Array.isArray(json) && 'data' in (json as object)) {
    return (json as { data: T }).data;
  }
  return json as T;
}
