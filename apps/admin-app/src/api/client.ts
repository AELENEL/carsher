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

  return res.json() as Promise<T>;
}
