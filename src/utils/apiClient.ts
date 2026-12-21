const API_BASE = (
  (import.meta.env.VITE_API_BASE_URL as string | undefined) || ''
)
  .trim()
  .replace(/\/+$/, '');

export function apiUrl(path: string): string {
  return API_BASE ? `${API_BASE}${path}` : path;
}

export function timestampToSeconds(val: unknown): number {
  if (!val) return 0;
  if (typeof val === 'string') {
    const ms = Date.parse(val);
    return Number.isFinite(ms) ? Math.floor(ms / 1000) : 0;
  }
  if (typeof val === 'number') {
    return val > 1e12 ? Math.floor(val / 1000) : Math.floor(val);
  }
  if (typeof val === 'object' && val !== null) {
    const maybeSeconds = (val as { seconds?: number }).seconds;
    if (typeof maybeSeconds === 'number') return maybeSeconds;
  }
  return 0;
}

export async function apiJson<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<{ ok: boolean; status: number; data: T | null; error: string }> {
  const headers = new Headers(options.headers || {});
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  try {
    const res = await fetch(apiUrl(path), { ...options, headers });
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      return {
        ok: false,
        status: res.status,
        data: null,
        error: 'Could not reach the server API.',
      };
    }
    const json = (await res.json()) as T & { error?: string };
    if (!res.ok) {
      return {
        ok: false,
        status: res.status,
        data: null,
        error: json?.error || `Request failed (${res.status}).`,
      };
    }
    return { ok: true, status: res.status, data: json, error: '' };
  } catch {
    return {
      ok: false,
      status: 0,
      data: null,
      error: 'Network error. Please check your connection and try again.',
    };
  }
}
