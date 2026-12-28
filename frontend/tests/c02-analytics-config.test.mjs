import assert from 'node:assert/strict';
import test from 'node:test';
import { encodeAnalyticsConfig, FALLBACK_GTM_ID, readAnalyticsConfig } from '../src/data/analyticsConfig.ts';

test('absent config preserves the existing GTM container', () => {
  assert.deepEqual(readAnalyticsConfig(), { enabled: true, gtmId: FALLBACK_GTM_ID });
  assert.deepEqual(readAnalyticsConfig(''), { enabled: true, gtmId: FALLBACK_GTM_ID });
});

test('versioned config round trips and invalid config fails closed', () => {
  for (const enabled of [true, false]) {
    const config = { enabled, gtmId: 'GTM-ABC1234' };
    assert.deepEqual(readAnalyticsConfig(encodeAnalyticsConfig(config)), config);
  }
  for (const value of ['oops', '{"version":2,"enabled":true,"gtmId":"GTM-ABC1234"}', '{"version":1,"enabled":true,"gtmId":"G-123456"}']) {
    assert.deepEqual(readAnalyticsConfig(value), { enabled: false, gtmId: '' });
  }
});
