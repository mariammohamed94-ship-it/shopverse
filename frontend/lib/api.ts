export const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000/api';
/** Server components run inside the frontend container, where "localhost" is NOT the gateway. SERVER_API_URL (e.g. http://api-gateway:3000/api) is used for server-side fetches when set. */
const SERVER_API = process.env.SERVER_API_URL || API;
export const WS_URL = process.env.NEXT_PUBLIC_WS_URL || 'http://localhost:3000';

type Opts = { method?: string; body?: any; token?: string | null; revalidate?: number | false; noStore?: boolean };

/** Fetch helper used by SERVER components (SSR / SSG / ISR). Never throws - returns fallback on failure so builds never break. */
export async function serverFetch<T = any>(path: string, opts: Opts = {}, fallback: T | null = null): Promise<T | null> {
  try {
    const init: any = { method: opts.method || 'GET', headers: { 'Content-Type': 'application/json' } };
    if (opts.token) init.headers.Authorization = `Bearer ${opts.token}`;
    if (opts.body) init.body = JSON.stringify(opts.body);
    if (opts.noStore) init.cache = 'no-store';
    else if (opts.revalidate === false) init.cache = 'force-cache';
    else if (typeof opts.revalidate === 'number') init.next = { revalidate: opts.revalidate };
    const res = await fetch(`${SERVER_API}${path}`, init);
    if (!res.ok) return fallback;
    return (await res.json()) as T;
  } catch {
    return fallback;
  }
}

/** Fetch helper used by CLIENT components - reads the JWT from localStorage and throws readable errors. */
export async function clientFetch<T = any>(path: string, opts: Opts = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  const token = opts.token ?? (typeof window !== 'undefined' ? localStorage.getItem('sv_token') : null);
  if (token) headers.Authorization = `Bearer ${token}`;
  const res = await fetch(`${API}${path}`, { method: opts.method || 'GET', headers, body: opts.body ? JSON.stringify(opts.body) : undefined, cache: 'no-store' });
  const text = await res.text();
  const data = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(Array.isArray(data?.message) ? data.message.join(', ') : data?.message || `Request failed (${res.status})`);
  return data as T;
}

export const money = (n: number) => `$${Number(n || 0).toFixed(2)}`;
