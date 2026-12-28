import assert from 'node:assert/strict';
import test from 'node:test';
import { ANALYTICS_CONSENT_KEY, getAnalyticsChoice, isServiceKind, recordAcceptedLead, trackEvent } from '../src/lib/analytics.ts';

test('analytics stays off without a stored grant and after a denial', () => {
  const values = new Map();
  globalThis.window = { localStorage: { getItem: key => values.get(key) ?? null }, dataLayer: [] };
  try {
    assert.equal(getAnalyticsChoice(), null);
    trackEvent({ event: 'contact_start', contact_type: 'project' });
    values.set(ANALYTICS_CONSENT_KEY, 'denied');
    trackEvent({ event: 'cv_download', language: 'es' });
    assert.deepEqual(window.dataLayer, []);
  } finally { delete globalThis.window; }
});

test('lead events require a 202 response with confirmed acceptance', async () => {
  globalThis.window = { localStorage: { getItem: () => 'granted' }, dataLayer: [] };
  try {
    assert.equal(await recordAcceptedLead({ status: 400, json: async () => ({ accepted: true }) }, 'project'), false);
    assert.equal(await recordAcceptedLead({ status: 202, json: async () => ({ accepted: false }) }, 'project'), false);
    assert.deepEqual(window.dataLayer, []);
    assert.equal(await recordAcceptedLead({ status: 202, json: async () => ({ accepted: true }) }, 'call'), true);
    assert.deepEqual(window.dataLayer, [{ event: 'generate_lead', contact_type: 'call' }]);
  } finally { delete globalThis.window; }
});

test('dataLayer receives only approved fields and controlled values', () => {
  globalThis.window = { localStorage: { getItem: () => 'granted' }, dataLayer: [] };
  try {
    trackEvent({ event: 'generate_lead', contact_type: 'call', email: 'private@example.com' });
    trackEvent({ event: 'service_select', service: 'custom_software', name: 'Private' });
    trackEvent({ event: 'external_profile_click', profile: 'linkedin' });
    trackEvent({ event: 'service_select', service: 'free text' });
    trackEvent({ event: 'project_view', project_id: 'known-project-1', email: 'private@example.com' });
    trackEvent({ event: 'project_view', project_id: 'private@example.com' });
    trackEvent({ event: 'cv_view', language: 'en', name: 'Private' });
    trackEvent({ event: 'outbound_click', destination: 'project_live', href: 'https://example.com?email=private@example.com' });
    trackEvent({ event: 'outbound_click', destination: 'unapproved' });
    assert.deepEqual(window.dataLayer, [
      { event: 'generate_lead', contact_type: 'call' },
      { event: 'service_select', service: 'custom_software' },
      { event: 'external_profile_click', profile: 'linkedin' },
      { event: 'project_view', project_id: 'known-project-1' },
      { event: 'cv_view', language: 'en' },
      { event: 'outbound_click', destination: 'project_live' },
    ]);
    assert.equal(isServiceKind('online_store'), true);
    assert.equal(isServiceKind('a visitor answer'), false);
  } finally { delete globalThis.window; }
});

test('events stop when analytics is disabled or outside the public site', () => {
  globalThis.window = { localStorage: { getItem: () => 'granted' }, dataLayer: [] };
  globalThis.document = { querySelector: () => ({ getAttribute: () => 'false' }) };
  try {
    trackEvent({ event: 'cv_view', language: 'es' });
    document.querySelector = () => null;
    trackEvent({ event: 'cv_view', language: 'es' });
    assert.deepEqual(window.dataLayer, []);
  } finally { delete globalThis.window; delete globalThis.document; }
});

test('events stop as soon as a client navigation enters admin', () => {
  globalThis.window = { localStorage: { getItem: () => 'granted' }, location: { pathname: '/admin/dashboard' }, dataLayer: [] };
  globalThis.document = { querySelector: () => ({ getAttribute: () => 'true' }) };
  try {
    trackEvent({ event: 'cv_view', language: 'es' });
    assert.deepEqual(window.dataLayer, []);
    window.location.pathname = '/en/curriculum';
    trackEvent({ event: 'cv_view', language: 'en' });
    assert.deepEqual(window.dataLayer, [{ event: 'cv_view', language: 'en' }]);
  } finally { delete globalThis.window; delete globalThis.document; }
});
