import { cookies } from 'next/headers';
/** Reads the JWT that the browser stored in the "sv_token" cookie (used by SSR pages). */
export function getServerToken(): string | null {
  return cookies().get('sv_token')?.value || null;
}
