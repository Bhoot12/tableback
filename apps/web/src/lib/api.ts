const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '');

export function getToken(scope: 'owner' | 'cashier' | 'admin' = 'owner'): string | null {
  return localStorage.getItem(`tb_token_${scope}`);
}

export function getSessionSlug(scope: 'owner' | 'cashier'): string | null {
  return localStorage.getItem(`tb_slug_${scope}`);
}

export function getSessionName(scope: 'owner' | 'cashier' | 'admin'): string | null {
  return localStorage.getItem(`tb_name_${scope}`);
}

export function setToken(
  scope: 'owner' | 'cashier' | 'admin',
  token: string | null,
  slug?: string,
  name?: string
) {
  if (token) {
    localStorage.setItem(`tb_token_${scope}`, token);
    if (slug && (scope === 'owner' || scope === 'cashier')) {
      localStorage.setItem(`tb_slug_${scope}`, slug.toLowerCase());
    }
    if (name) {
      localStorage.setItem(`tb_name_${scope}`, name);
    }
  } else {
    localStorage.removeItem(`tb_token_${scope}`);
    localStorage.removeItem(`tb_slug_${scope}`);
    localStorage.removeItem(`tb_name_${scope}`);
  }
}

export class ApiError extends Error {
  code: string;
  status: number;
  details?: unknown;
  constructor(message: string, code: string, status: number, details?: unknown) {
    super(message);
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { scope?: 'owner' | 'cashier' | 'admin' } = {}
): Promise<T> {
  const { scope, headers, ...rest } = options;
  const token = scope ? getToken(scope) : null;
  let res: Response | null = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      res = await fetch(`${API_BASE}${path}`, {
        ...rest,
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
          ...(headers || {}),
        },
      });
      if ((res.status === 502 || res.status === 503 || res.status === 504) && attempt === 0 && API_BASE) {
        await new Promise((r) => setTimeout(r, 2500));
        continue;
      }
      break;
    } catch {
      if (attempt === 0 && API_BASE) {
        await new Promise((r) => setTimeout(r, 2500));
        continue;
      }
      throw new ApiError(
        'Could not reach the TableBack server. Check your connection and try again.',
        'NETWORK_ERROR',
        503
      );
    }
  }

  if (!res) {
    throw new ApiError('Unable to reach server. Please try again.', 'NETWORK_ERROR', 503);
  }

  const text = await res.text();
  let data: unknown = null;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    data = text;
  }

  if (!res.ok) {
    const errObj = (data as { error?: { code?: string; message?: string; details?: unknown } })?.error;
    throw new ApiError(
      errObj?.message || `Request failed (${res.status})`,
      errObj?.code || 'REQUEST_FAILED',
      res.status,
      errObj?.details
    );
  }
  return data as T;
}

export function formatInr(amount: number): string {
  return `₹${Math.round(amount).toLocaleString('en-IN')}`;
}

export function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '—';
  return d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function csvUrl(path: string): string {
  return `${API_BASE}${path}`;
}
