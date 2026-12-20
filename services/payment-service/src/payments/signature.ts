import { createHmac, timingSafeEqual } from 'crypto';

export const sign = (secret: string, payload: unknown): string =>
  createHmac('sha256', secret).update(JSON.stringify(payload)).digest('hex');

export const verifySignature = (secret: string, payload: unknown, signature?: string): boolean => {
  if (!signature) return false;
  const expected = Buffer.from(sign(secret, payload));
  const given = Buffer.from(signature);
  return expected.length === given.length && timingSafeEqual(expected, given);
};
