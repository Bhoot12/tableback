import { handleStaticFallback } from './staticSandbox';

const API_BASE = import.meta.env.VITE_API_URL || '';

export function getToken(scope: 'owner' | 'cashier' | 'admin' = 'owner'): string | null {
  return localStorage.getItem(`tb_token_${scope}`);
}

export function getSessionSlug(scope: 'owner' | 'cashier'): string | null {
  return localStorage.getItem(`tb_slug_${scope}`);
}

export function setToken(scope: 'owner' | 'cashier' | 'admin', token: string | null, slug?: string) {
  if (token) {
    localStorage.setItem(`tb_token_${scope}`, token);
    if (slug && (scope === 'owner' || scope === 'cashier')) {
      localStorage.setItem(`tb_slug_${scope}`, slug.toLowerCase());
    }
  } else {
    localStorage.removeItem(`tb_token_${scope}`);
    localStorage.removeItem(`tb_slug_${scope}`);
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
        await new Promise((r) => setTimeout(r, 3500));
        continue;
      }
      break;
    } catch {
      if (!API_BASE && path.startsWith('/api/')) {
        const parsedBody = typeof rest.body === 'string' ? JSON.parse(rest.body) : undefined;
        return handleStaticFallback<T>(path, rest.method || 'GET', parsedBody, scope);
      }
      if (attempt === 0 && API_BASE) {
        await new Promise((r) => setTimeout(r, 3500));
        continue;
      }
      throw new ApiError(
        'Server is waking up or internet is slow. Please wait 10 seconds and tap again.',
        'NETWORK_ERROR',
        503
      );
    }
  }
  if (!res) {
    throw new ApiError('Unable to reach server. Check your internet connection.', 'NETWORK_ERROR', 503);
  }

  const contentType = res.headers.get('content-type') || '';
  if (!API_BASE && path.startsWith('/api/') && (res.status === 404 || contentType.includes('text/html'))) {
    const parsedBody = typeof rest.body === 'string' ? JSON.parse(rest.body) : undefined;
    return handleStaticFallback<T>(path, rest.method || 'GET', parsedBody, scope);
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
