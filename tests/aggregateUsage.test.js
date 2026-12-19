const test = require('node:test');
const assert = require('node:assert/strict');
const { aggregateUsage } = require('../src/domain/aggregateUsage');
const { normalizeUsage } = require('../src/data/normalizeUsage');

function fixture() {
  return normalizeUsage([
    { date: '2026-10-01', service: 'auth-api', region: 'x', requests: 100, errors: 5, p95_ms: 100, cost_usd: 10 },
    { date: '2026-10-02', service: 'auth-api', region: 'x', requests: 100, errors: 10, p95_ms: 200, cost_usd: 10 },
    { date: '2026-10-01', service: 'search', region: 'x', requests: 50, errors: 1, p95_ms: 50, cost_usd: 5 },
  ]).data;
}

test('calculates safe aggregates and applies service filters', () => {
  const result = aggregateUsage(fixture(), { service: 'auth-api' });
  assert.equal(result.metrics.totalRequests, 200);
  assert.equal(result.metrics.totalCostUsd, 20);
  assert.equal(result.metrics.errorRate, 7.5);
  assert.equal(result.services.length, 1);
  assert.equal(result.services[0].service, 'auth-api');
});

test('returns zero-safe metrics for an empty selection', () => {
  const result = aggregateUsage(fixture(), { from: '2026-11-01' });
  assert.equal(result.metrics.totalRequests, 0);
  assert.equal(result.metrics.errorRate, 0);
  assert.equal(result.metrics.averageP95Ms, null);
  assert.deepEqual(result.dateRange, { from: null, to: null });
});

test('excludes negative costs without losing valid request and error totals', () => {
  const records = normalizeUsage([
    { date: '2026-10-01', service: 'search', region: 'x', requests: 100, errors: 5, p95_ms: 50, cost_usd: -10 },
    { date: '2026-10-02', service: 'search', region: 'x', requests: 100, errors: 5, p95_ms: 60, cost_usd: 12 },
  ]).data;
  const result = aggregateUsage(records);
  assert.equal(result.metrics.totalRequests, 200);
  assert.equal(result.metrics.totalErrors, 10);
  assert.equal(result.metrics.totalCostUsd, 12);
});
