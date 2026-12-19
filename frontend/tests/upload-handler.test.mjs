import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { handleImageUpload } from '../src/lib/upload-handler.mjs';
import { MAX_MULTIPART_BYTES, MAX_UPLOAD_BYTES, matchesImageType } from '../src/lib/upload-policy.mjs';

const token = 'fixture-admin-token';
const authorization = `Bearer ${token}`;
const fakeUrl = 'https://example.invalid/fixture.png';
const api = 'http://127.0.0.1:65534/api';
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/l8sAAAAASUVORK5CYII=', 'base64');
const originalApi = process.env.API_URL;
before(() => { process.env.API_URL = `${api}/`; });
after(() => {
  if (originalApi === undefined) delete process.env.API_URL;
  else process.env.API_URL = originalApi;
});

function formWith(type = 'image/png', bytes = png) {
  const form = new FormData();
  form.append('file', new File([bytes], 'fixture.png', { type }));
  return form;
}

function uploadRequest(body = formWith(), headers = { Authorization: authorization }) {
  return new Request('http://localhost/api/upload', { method: 'POST', body, headers });
}

function doubles(status = 204) {
  const authCalls = [];
  const uploadCalls = [];
  return {
    authCalls, uploadCalls,
    verify: async (url, options) => {
      authCalls.push({ url, options });
      return new Response(null, { status });
    },
    upload: async (uri) => { uploadCalls.push(uri); return fakeUrl; },
  };
}

function assertNoUpload(d) { assert.equal(d.uploadCalls.length, 0); }

test('authentication runs first; missing credentials do not consult backend or Cloudinary', async () => {
  const d = doubles();
  const response = await handleImageUpload(uploadRequest(formWith(), {}), d.upload, d.verify);
  assert.equal(response.status, 401);
  assert.equal(d.authCalls.length, 0);
  assertNoUpload(d);
});

test('invalid token, verification error, and unexpected success status fail closed', async () => {
  for (const [backendStatus, expected] of [[401, 401], [403, 401], [200, 503], [302, 503], [500, 503]]) {
    const d = doubles(backendStatus);
    const response = await handleImageUpload(uploadRequest(), d.upload, d.verify);
    assert.equal(response.status, expected);
    assertNoUpload(d);
  }
  const d = doubles();
  const response = await handleImageUpload(uploadRequest(), d.upload, async () => { throw new Error('fixture outage'); });
  assert.equal(response.status, 503);
  assertNoUpload(d);
});

test('valid JWT and raster fixture return URL using isolated upload double', async () => {
  const d = doubles();
  const response = await handleImageUpload(uploadRequest(), d.upload, d.verify);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { url: fakeUrl });
  assert.equal(d.authCalls.length, 1);
  assert.equal(String(d.authCalls[0].url), `${api}/auth/verify`);
  assert.deepEqual(d.authCalls[0].options.headers, { Authorization: authorization });
  assert.equal(d.authCalls[0].options.cache, 'no-store');
  assert.equal(d.authCalls[0].options.redirect, 'error');
  assert(d.authCalls[0].options.signal instanceof AbortSignal);
  assert.deepEqual(d.uploadCalls, [`data:image/png;base64,${png.toString('base64')}`]);
});

test('rejects non-multipart, extra fields, non-file and multiple files', async () => {
  const extra = formWith(); extra.set('extra', 'fixture');
  const multiple = formWith(); multiple.append('file', new File([png], 'other.png', { type: 'image/png' }));
  const missing = new FormData(); missing.set('file', 'not-a-file');
  for (const body of [extra, multiple, missing, new FormData(), 'plain text']) {
    const d = doubles();
    const response = await handleImageUpload(uploadRequest(body), d.upload, d.verify);
    assert.equal(response.status, 400);
    assertNoUpload(d);
  }
});

test('rejects unsupported types, empty files and mismatched binary signatures', async () => {
  for (const [form, status] of [[formWith('image/svg+xml', '<svg/>'), 415], [formWith('image/png', Buffer.from('fixture text')), 415], [formWith('image/png', Buffer.alloc(0)), 400], [formWith('image/jpeg', png), 415]]) {
    const d = doubles();
    const response = await handleImageUpload(uploadRequest(form), d.upload, d.verify);
    assert.equal(response.status, status);
    assertNoUpload(d);
  }
});

test('rejects large files, declared oversized bodies and large streamed bodies with misleading lengths', async () => {
  const requests = [
    uploadRequest(formWith('image/png', Buffer.alloc(MAX_UPLOAD_BYTES + 1))),
    uploadRequest(formWith(), { Authorization: authorization, 'Content-Length': String(MAX_MULTIPART_BYTES + 1) }),
    uploadRequest(new Uint8Array(MAX_MULTIPART_BYTES + 1), { Authorization: authorization, 'Content-Type': 'multipart/form-data; boundary=fixture', 'Content-Length': '1' }),
    uploadRequest(new Uint8Array(MAX_MULTIPART_BYTES + 1), { Authorization: authorization, 'Content-Type': 'multipart/form-data; boundary=fixture' }),
  ];
  for (const req of requests) {
    const d = doubles();
    const response = await handleImageUpload(req, d.upload, d.verify);
    assert.equal(response.status, 413);
    assertNoUpload(d);
  }
});

test('recognizes supported raster signatures and refuses other formats', () => {
  assert(matchesImageType(png, 'image/png'));
  assert(matchesImageType(Buffer.from([0xff, 0xd8, 0xff, 0xd9]), 'image/jpeg'));
  assert(matchesImageType(Buffer.from('GIF89a'), 'image/gif'));
  assert(matchesImageType(Buffer.from('RIFF0000WEBP'), 'image/webp'));
  assert(!matchesImageType(Buffer.from('GIF89a'), 'image/webp'));
  assert(!matchesImageType(Buffer.from('<svg/>'), 'image/svg+xml'));
});

test('a failed upload does not expose provider error details', async () => {
  const d = doubles();
  const response = await handleImageUpload(uploadRequest(), async () => { throw new Error('sensitive fixture'); }, d.verify);
  assert.equal(response.status, 500);
  assert.deepEqual(await response.json(), { error: 'Upload failed' });
});
