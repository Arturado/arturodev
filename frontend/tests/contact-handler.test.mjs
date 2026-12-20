import assert from 'node:assert/strict';
import { test } from 'node:test';
import { handleContact } from '../src/lib/contact-handler.mjs';

const input = {
  name: 'Fixture Visitor',
  email: 'visitor@example.invalid',
  message: 'Hello from an isolated test',
  recaptchaToken: 'fixture-token',
};

function request(value = input) {
  return new Request('http://localhost/api/contact', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(value),
  });
}

function doubles(status = 201, body = { ok: true, id: 'fixture-id' }) {
  const persisted = [];
  const notified = [];
  return {
    persisted, notified,
    persist: async (data) => {
      persisted.push(data);
      return Response.json(body, { status });
    },
    notify: async (id, data) => {
      notified.push({ id, data });
      return true;
    },
  };
}

test('valid request persists once then notifies once, without returning personal data', async () => {
  const d = doubles();
  const response = await handleContact(request(), d.persist, d.notify);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, notified: true });
  assert.deepEqual(d.persisted, [input]);
  assert.deepEqual(d.notified, [{ id: 'fixture-id', data: input }]);
});

test('unknown, administrative, missing and oversized fields never reach persistence', async () => {
  for (const value of [
    { ...input, read: true }, { ...input, id: 'fixture' }, { ...input, createdAt: 'fixture' },
    { ...input, name: ' ' }, { ...input, email: 'invalid' }, { ...input, message: '' },
    { ...input, recaptchaToken: '' }, { ...input, message: 'x'.repeat(5001) },
  ]) {
    const d = doubles();
    const response = await handleContact(request(value), d.persist, d.notify);
    assert.equal(response.status, 400);
    assert.equal(d.persisted.length, 0);
    assert.equal(d.notified.length, 0);
  }
});

test('invalid content type, JSON and body length fail before persistence', async () => {
  const cases = [
    new Request('http://localhost/api/contact', { method: 'POST', body: '{}' }),
    new Request('http://localhost/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{' }),
    new Request('http://localhost/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Content-Length': '16001' }, body: '{}' }),
    new Request('http://localhost/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: 'x'.repeat(16001) }),
  ];
  for (const [index, req] of cases.entries()) {
    const d = doubles();
    const response = await handleContact(req, d.persist, d.notify);
    assert.equal(response.status, [415, 400, 413, 413][index]);
    assert.equal(d.persisted.length, 0);
  }
});

test('backend rejection or outage never sends notification', async () => {
  for (const status of [400, 500]) {
    const d = doubles(status, { error: 'fixture' });
    const response = await handleContact(request(), d.persist, d.notify);
    assert.equal(response.status, status === 400 ? 400 : 503);
    assert.equal(d.notified.length, 0);
  }
});

test('notification failure after persisted write returns success without retry prompt', async () => {
  const d = doubles();
  const response = await handleContact(request(), d.persist, async () => { throw new Error('fixture'); });
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { ok: true, notified: false });
  assert.equal(d.persisted.length, 1);
});
