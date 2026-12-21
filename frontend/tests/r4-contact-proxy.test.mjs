import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { proxyContactRequest } from '../src/lib/contact-request-proxy.mjs';
import { r4PreviewAllowed, r4RequestAllowed } from '../src/lib/r4-preview-access.mjs';

const request = (value, headers = {}) => new Request('http://localhost/api/contact/requests', {
  method: 'POST', headers: { 'Content-Type': 'application/json', ...headers }, body: typeof value === 'string' ? value : JSON.stringify(value),
});

test('R4 proxy forwards one JSON request and returns only a receipt', async () => {
  const input = { kind: 'project', clientRequestId: 'fictional-id' };
  let calls = 0;
  const response = await proxyContactRequest(request(input), async body => {
    calls++;
    assert.deepEqual(body, input);
    return Response.json({ accepted: true, requestId: 'receipt-1', email: 'private@example.test' }, { status: 202 });
  });
  assert.equal(calls, 1);
  assert.equal(response.status, 202);
  assert.deepEqual(await response.json(), { accepted: true, requestId: 'receipt-1' });
});

test('R4 proxy rejects malformed and oversized bodies without forwarding', async () => {
  const forward = () => { throw new Error('must not forward'); };
  assert.equal((await proxyContactRequest(request('{'), forward)).status, 400);
  assert.equal((await proxyContactRequest(request('{}', { 'Content-Length': '16001' }), forward)).status, 413);
  assert.equal((await proxyContactRequest(request('x'.repeat(16001)), forward)).status, 413);
  assert.equal((await proxyContactRequest(request('{}', { 'Content-Type': 'text/plain' }), forward)).status, 415);
});

test('R4 proxy preserves safe error statuses and hides upstream details', async () => {
  for (const status of [400, 409, 422, 429, 503]) {
    const response = await proxyContactRequest(request({}), async () => Response.json({ email: 'private@example.test', debug: 'secret' }, { status }));
    assert.equal(response.status, status);
    assert.equal(JSON.stringify(await response.json()).includes('private@example.test'), false);
  }
  const outage = await proxyContactRequest(request({}), async () => { throw new Error('provider secret'); });
  assert.equal(outage.status, 503);
  assert.equal(JSON.stringify(await outage.json()).includes('secret'), false);
});

test('R4 preview is restricted to local development or its exact Preview branch', () => {
  const route = readFileSync(new URL('../src/app/api/contact/requests/route.ts', import.meta.url), 'utf8');
  assert.match(route, /r4RequestAllowed\(process\.env\)/);
  assert.match(route, /status: 404/);
  assert.equal(r4PreviewAllowed({ NODE_ENV: 'development' }), true);
  assert.equal(r4PreviewAllowed({ NODE_ENV: 'production', VERCEL_ENV: 'preview', VERCEL_GIT_COMMIT_REF: 'feat/r4-conversational-contact' }), true);
  assert.equal(r4PreviewAllowed({ NODE_ENV: 'production', VERCEL_ENV: 'production', VERCEL_GIT_COMMIT_REF: 'feat/r4-conversational-contact' }), false);
  assert.equal(r4PreviewAllowed({ NODE_ENV: 'production', VERCEL_ENV: 'preview', VERCEL_GIT_COMMIT_REF: 'other-branch' }), false);
  assert.equal(r4PreviewAllowed({ NODE_ENV: 'production', VERCEL_ENV: 'preview' }), false);
  assert.equal(r4RequestAllowed({ NODE_ENV: 'production', VERCEL_ENV: 'production' }), true);
  assert.equal(r4RequestAllowed({ NODE_ENV: 'production', VERCEL_ENV: 'preview', VERCEL_GIT_COMMIT_REF: 'other-branch' }), false);
});
