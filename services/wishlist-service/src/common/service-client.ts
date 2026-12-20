import { HttpException } from '@nestjs/common';

export interface CallOptions { method?: string; body?: any; token?: string; internal?: boolean }

/** Small helper for service-to-service HTTP calls (uses the global fetch of Node 18+). */
export async function callService<T = any>(url: string, opts: CallOptions = {}): Promise<T> {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (opts.token) headers['Authorization'] = opts.token.startsWith('Bearer ') ? opts.token : `Bearer ${opts.token}`;
  if (opts.internal) headers['x-internal-key'] = process.env.INTERNAL_KEY || '';
  let res: Response;
  try {
    res = await fetch(url, {
      method: opts.method || 'GET',
      headers,
      body: opts.body !== undefined ? JSON.stringify(opts.body) : undefined,
      signal: AbortSignal.timeout(Number(process.env.SERVICE_TIMEOUT_MS || 8000)),
    });
  } catch (e: any) {
    throw new HttpException({ message: `Service unreachable: ${url}`, error: e?.message }, 503);
  }
  const text = await res.text();
  let data: any = null;
  try { data = text ? JSON.parse(text) : null; } catch { data = text; }
  if (!res.ok) throw new HttpException(data && typeof data === 'object' ? data : { message: `Upstream error ${res.status}` }, res.status);
  return data as T;
}
