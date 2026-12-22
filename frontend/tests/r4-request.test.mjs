import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync, writeFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const folder = mkdtempSync(join(tmpdir(), 'arturo-r4-request-'));
const source = new URL('../src/components/contact-r4/', import.meta.url);
writeFileSync(join(folder, 'flow.ts'), readFileSync(new URL('flow.ts', source)));
writeFileSync(join(folder, 'request.ts'), readFileSync(new URL('request.ts', source), 'utf8').replace("from './flow'", "from './flow.ts'"));
const { projectRequest, callRequest, requestIdentity, whatsappUrl } = await import(`file://${join(folder, 'request.ts')}`);
const { initialState, reduceFlow } = await import(`file://${join(folder, 'flow.ts')}`);
test.after(() => rmSync(folder, { recursive: true, force: true }));

test('project request follows the approved contract and omits hidden platform answers', () => {
  let state = reduceFlow(initialState, { type: 'chooseCategory', id: 'online_store' });
  const values = { store_goal: 'create', store_current_sales: 'social', store_features: ['payments'], store_platform: 'magento', description: 'A complete store project description.', timeframe: 'month', contact: { name: ' Visitor ', email: 'visitor@example.test', country: '', phone: '' } };
  for (const [id, value] of Object.entries(values)) state = reduceFlow(state, { type: 'setAnswer', id, value });
  state = reduceFlow(state, { type: 'setConsent', value: true });
  const body = projectRequest(state, 'es', '00000000-0000-4000-8000-000000000001', 'token');
  assert.equal(body.kind, 'project');
  assert.equal(body.consent.version, 'r4-v1');
  assert.equal(body.payload.answers.store_platform, undefined);
  assert.equal(body.payload.timeframeId, 'month');
  assert.equal(body.payload.budget, undefined);
  assert.deepEqual(body.contact, { name: 'Visitor', email: 'visitor@example.test' });
});

test('fast incident path omits later questions and call request has separate payload', () => {
  let state = reduceFlow(initialState, { type: 'chooseCategory', id: 'audit_modernization' });
  for (const [id, value] of Object.entries({ audit_concerns: ['errors'], audit_technology: 'magento', audit_urgency: 'down', audit_outcomes: ['fixes'], description: 'The existing system is currently unavailable.', contact: { name: 'Visitor', email: 'visitor@example.test', country: '', phone: '' } })) state = reduceFlow(state, { type: 'setAnswer', id, value });
  state = reduceFlow(state, { type: 'chooseUrgency', mode: 'fast' });
  state = reduceFlow(state, { type: 'setConsent', value: true });
  const body = projectRequest(state, 'en', '00000000-0000-4000-8000-000000000002', 'token');
  assert.equal(body.payload.path, 'fast');
  assert.equal(body.payload.answers.audit_outcomes, undefined);
  assert.equal(body.payload.timeframeId, undefined);
  const call = callRequest({ name: 'Visitor', email: 'visitor@example.test', reason: 'Discuss a project', availability: 'Weekday afternoons', timezone: 'America/Santiago', message: '' }, 'en', '00000000-0000-4000-8000-000000000003', 'token');
  assert.equal(call.kind, 'call');
  assert.equal(call.payload.message, undefined);
  assert.equal(call.payload.timezone, 'America/Santiago');
});

test('retry keeps the same UUID for unchanged content; WhatsApp only has a short message', () => {
  const first = requestIdentity(null, 'same content', () => 'first-id');
  assert.equal(requestIdentity(first, 'same content', () => 'second-id').id, 'first-id');
  assert.equal(requestIdentity(first, 'changed', () => 'second-id').id, 'second-id');
  assert.match(whatsappUrl(undefined, 'es'), /^https:\/\/wa\.me\/56920145138\?text=/);
  assert.equal(whatsappUrl('invalid', 'es'), null);
  const url = whatsappUrl('+56912345678', 'en');
  assert.match(url, /^https:\/\/wa\.me\/56912345678\?text=/);
  assert.equal(url.includes('visitor@example.test'), false);
});

test('undefined budget is optional and the explicit no-budget choice survives submission', () => {
  let state = reduceFlow(initialState, { type: 'chooseCategory', id: 'other_need' });
  for (const [id, value] of Object.entries({ other_topic: 'web', other_help: 'project', other_stage: 'exploring', description: 'A detailed and valid project description.', timeframe: 'month', contact: { name: 'Visitor', email: 'visitor@example.test', country: '', phone: '' } })) state = reduceFlow(state, { type: 'setAnswer', id, value });
  state = reduceFlow(state, { type: 'setConsent', value: true });
  assert.equal(projectRequest(state, 'es', '00000000-0000-4000-8000-000000000004', 'token').payload.budget, undefined);
  state = reduceFlow(state, { type: 'setAnswer', id: 'budget', value: { mode: 'skip' } });
  assert.deepEqual(projectRequest(state, 'es', '00000000-0000-4000-8000-000000000005', 'token').payload.budget, { mode: 'skip' });
  state = reduceFlow(state, { type: 'setAnswer', id: 'budget', value: { mode: 'range', currency: 'CLP', rangeId: 'tier_3' } });
  assert.deepEqual(projectRequest(state, 'es', '00000000-0000-4000-8000-000000000006', 'token').payload.budget, { mode: 'range', currency: 'CLP', rangeId: 'tier_3' });
});
