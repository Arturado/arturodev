const MAX_BYTES = 16000;
const json = (body, status) => Response.json(body, { status, headers: { 'Cache-Control': 'no-store' } });

export async function proxyContactRequest(req, forward) {
  if (!req.headers.get('content-type')?.startsWith('application/json')) return json({ error: 'Invalid request' }, 415);
  const length = req.headers.get('content-length');
  if (length && (!/^\d+$/.test(length) || Number(length) > MAX_BYTES)) return json({ error: 'Request too large' }, 413);
  if (!req.body) return json({ error: 'Invalid request' }, 400);
  let body;
  try {
    const reader = req.body.getReader();
    const chunks = [];
    let size = 0;
    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;
        size += value.byteLength;
        if (size > MAX_BYTES) { await reader.cancel().catch(() => {}); return json({ error: 'Request too large' }, 413); }
        chunks.push(value);
      }
    } finally { reader.releaseLock(); }
    body = JSON.parse(Buffer.concat(chunks, size).toString('utf8'));
    if (!body || typeof body !== 'object' || Array.isArray(body)) return json({ error: 'Invalid request' }, 400);
  } catch { return json({ error: 'Invalid request' }, 400); }
  try {
    const response = await forward(body);
    if (response.status === 202) {
      const receipt = await response.json().catch(() => null);
      if (receipt?.accepted === true && typeof receipt.requestId === 'string') return json({ accepted: true, requestId: receipt.requestId }, 202);
      return json({ error: 'Service unavailable' }, 503);
    }
    const status = [400, 409, 413, 415, 422, 429, 503].includes(response.status) ? response.status : 503;
    return json({ error: status === 409 ? 'Request conflict' : status === 429 ? 'Too many requests' : status >= 500 ? 'Service unavailable' : 'Invalid request' }, status);
  } catch { return json({ error: 'Service unavailable' }, 503); }
}
