const test = require('node:test');
const assert = require('node:assert/strict');
const { createAttentionCallout } = require('../src/domain/attentionCallout');
const { normalizeUsage } = require('../src/data/normalizeUsage');

test('flags a service whose current latency materially worsened', () => {
  const source = Array.from({ length: 8 }, (_, index) => ({
    date: `2026-10-${String(index + 1).padStart(2, '0')}`,
    service: 'search',
    region: 'x',
    requests: 100,
    errors: 1,
    p95_ms: index === 7 ? 200 : 100,
    cost_usd: 10,
  }));
  const callout = createAttentionCallout(normalizeUsage(source).data);
  assert.equal(callout.service, 'search');
  assert.equal(callout.metric, 'latency');
  assert.equal(callout.severity, 'warning');
});

test('returns an informational callout when there is no material deterioration', () => {
  const source = Array.from({ length: 8 }, (_, index) => ({
    date: `2026-10-${String(index + 1).padStart(2, '0')}`,
    service: 'search',
    region: 'x',
    requests: 100,
    errors: 1,
    p95_ms: 100,
    cost_usd: 10,
  }));
  const callout = createAttentionCallout(normalizeUsage(source).data);
  assert.equal(callout.severity, 'info');
  assert.equal(callout.service, null);
});
