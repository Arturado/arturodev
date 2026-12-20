const MAX_BODY_BYTES = 16000;

function validContact(value) {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  if (Object.keys(value).sort().join(',') !== 'email,message,name,recaptchaToken') return false;
  const { name, email, message, recaptchaToken } = value;
  return (
    typeof name === 'string' && /\S/.test(name) && name.length <= 120 &&
    typeof email === 'string' && email.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) &&
    typeof message === 'string' && /\S/.test(message) && message.length <= 5000 &&
    typeof recaptchaToken === 'string' && /^\S+$/.test(recaptchaToken) && recaptchaToken.length <= 8192
  );
}

function json(value, status) {
  return Response.json(value, { status, headers: { 'Cache-Control': 'no-store' } });
}

export async function handleContact(req, persist, notify) {
  if (!req.headers.get('content-type')?.startsWith('application/json')) {
    return json({ error: 'Invalid request' }, 415);
  }
  const contentLength = req.headers.get('content-length');
  if (contentLength !== null && (!/^\d+$/.test(contentLength) || Number(contentLength) > MAX_BODY_BYTES)) {
    return json({ error: 'Request too large' }, 413);
  }

  let contact;
  try {
    if (!req.body) return json({ error: 'Invalid request' }, 400);
    const reader = req.body.getReader();
    const chunks = [];
    let total = 0;
    try {
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        total += value.byteLength;
        if (total > MAX_BODY_BYTES) {
          await reader.cancel().catch(() => {});
          return json({ error: 'Request too large' }, 413);
        }
        chunks.push(value);
      }
    } finally {
      reader.releaseLock();
    }
    contact = JSON.parse(Buffer.concat(chunks, total).toString('utf8'));
  } catch {
    return json({ error: 'Invalid request' }, 400);
  }
  if (!validContact(contact)) return json({ error: 'Invalid request' }, 400);

  let result;
  try {
    result = await persist(contact);
  } catch {
    console.error('[Contact] Persistence unavailable');
    return json({ error: 'Service unavailable' }, 503);
  }
  if (!result.ok) {
    return json({ error: 'Contact rejected' }, result.status >= 500 ? 503 : 400);
  }

  let id;
  try {
    const data = await result.json();
    if (data?.ok === true && typeof data.id === 'string' && data.id.length > 0) id = data.id;
  } catch {
    // The write succeeded, but no stable notification key was returned.
  }
  if (!id) {
    console.error('[Contact] Persisted without notification key');
    return json({ ok: true, notified: false }, 200);
  }

  try {
    const notified = await notify(id, contact);
    if (!notified) console.error('[Contact] Notification unavailable');
    return json({ ok: true, notified: Boolean(notified) }, 200);
  } catch {
    console.error('[Contact] Notification failed');
    return json({ ok: true, notified: false }, 200);
  }
}
