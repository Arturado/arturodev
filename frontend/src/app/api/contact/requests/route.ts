import { proxyContactRequest } from '@/lib/contact-request-proxy.mjs';
import { r4PreviewAllowed } from '@/lib/r4-preview-access.mjs';

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

export function POST(req: Request) {
  if (!r4PreviewAllowed(process.env)) return Response.json({ error: 'Not found' }, { status: 404, headers: { 'Cache-Control': 'no-store' } });
  return proxyContactRequest(req, async (body: unknown) => {
    const base = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:4000/api';
    return fetch(`${base.replace(/\/$/, '')}/contact/requests`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body),
      cache: 'no-store', redirect: 'error', signal: AbortSignal.timeout(10000),
    });
  });
}
