import { createHmac, timingSafeEqual } from 'node:crypto';

export function sessionFingerprint(passwordHash: string): string {
  const secret = process.env.JWT_SECRET;
  if (!secret) throw new Error('JWT_SECRET is required');
  return createHmac('sha256', secret).update(passwordHash).digest('hex');
}

export function matchesSessionFingerprint(
  actual: unknown,
  passwordHash: string,
): boolean {
  if (typeof actual !== 'string' || !/^[0-9a-f]{64}$/.test(actual))
    return false;
  const expected = sessionFingerprint(passwordHash);
  return timingSafeEqual(
    Buffer.from(actual, 'hex'),
    Buffer.from(expected, 'hex'),
  );
}
