import { getCorsOrigins } from './cors-origins';

function isAllowedHostname(hostname: string): boolean {
  return getCorsOrigins().some((origin) => {
    try {
      const url = new URL(origin);
      return (
        (url.protocol === 'https:' || url.protocol === 'http:') &&
        url.hostname === hostname.toLowerCase()
      );
    } catch {
      return false;
    }
  });
}

export async function verifyRecaptcha(
  token: string,
  expectedAction: 'comment' | 'contact' | 'contact_project' | 'contact_call',
  minimumScore = 0.5,
): Promise<boolean> {
  const secret = process.env.RECAPTCHA_SECRET_KEY;
  if (!secret || !token) return false;

  try {
    const res = await fetch('https://www.google.com/recaptcha/api/siteverify', {
      method: 'POST',
      redirect: 'error',
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return false;
    const data: unknown = await res.json();
    if (!data || typeof data !== 'object') return false;
    const { success, score, action, hostname } = data as Record<
      string,
      unknown
    >;
    return (
      success === true &&
      typeof score === 'number' &&
      Number.isFinite(score) &&
      score >= minimumScore &&
      score <= 1 &&
      action === expectedAction &&
      typeof hostname === 'string' &&
      isAllowedHostname(hostname)
    );
  } catch {
    return false;
  }
}
