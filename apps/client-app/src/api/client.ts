const API_BASE = '/api'; // Vite proxy → http://localhost:3001

let accessToken: string | null = null;

export function setAccessToken(token: string | null) {
  accessToken = token;
}

async function refreshToken(): Promise<string | null> {
  const res = await fetch(`${API_BASE}/auth/refresh`, {
    method: 'POST',
    credentials: 'include',
  });
  if (!res.ok) return null;
  const data = await res.json() as { accessToken: string };
  accessToken = data.accessToken;
  return data.accessToken;
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const makeRequest = (token: string | null) =>
    fetch(`${API_BASE}${path}`, {
      ...options,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers ?? {}),
      },
    });

  let res = await makeRequest(accessToken);

  if (res.status === 401) {
    const newToken = await refreshToken();
    if (!newToken) throw new Error('UNAUTHORIZED');
    res = await makeRequest(newToken);
  }

  if (!res.ok) {
    const err = await res.json() as { error: string; code: string };
    throw Object.assign(new Error(err.error), { code: err.code });
  }

  const json = await res.json() as unknown;
  if (json !== null && typeof json === 'object' && !Array.isArray(json) && 'data' in (json as object)) {
    return (json as { data: T }).data;
  }
  return json as T;
}
