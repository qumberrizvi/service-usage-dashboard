const test = require('node:test');
const assert = require('node:assert/strict');
const { normalizeUsage } = require('../src/data/normalizeUsage');

test('normalizes service names, removes duplicates, and tracks rough edges', () => {
  const result = normalizeUsage([
    { date: '2026-10-01', service: 'Payments-API', region: 'ap-south-1', requests: 10, errors: 1, p95_ms: 20, cost_usd: 4 },
    { date: '2026-10-01', service: 'payments-api', region: 'ap-south-1', requests: 10, errors: 1, p95_ms: 20, cost_usd: 4 },
    { date: '2026-10-02', service: 'search', region: 'ap-south-1', requests: 20, errors: 2, p95_ms: null, cost_usd: -8 },
  ]);

  assert.equal(result.data.length, 2);
  assert.equal(result.data[0].service, 'payments-api');
  assert.deepEqual(result.quality, {
    normalized: 1, deduplicated: 1, rejected: 1, missingLatency: 1, invalid: 0,
  });
});

test('drops invalid records without crashing the dataset load', () => {
  const result = normalizeUsage([
    { date: 'not-a-date', service: 'search', region: 'x', requests: 1, errors: 0, p95_ms: 2, cost_usd: 1 },
  ]);
  assert.equal(result.data.length, 0);
  assert.equal(result.quality.invalid, 1);
});

test('counts invalid field types and values without accepting partial records', () => {
  const valid = {
    date: '2026-10-01',
    service: 'search',
    region: 'ap-south-1',
    requests: 1,
    errors: 0,
    p95_ms: 10,
    cost_usd: 1,
  };
  const invalidRecords = [
    { ...valid, date: '2026-02-30' },
    { ...valid, service: ' ' },
    { ...valid, region: '' },
    { ...valid, requests: -1 },
    { ...valid, errors: Number.NaN },
    { ...valid, p95_ms: -1 },
    { ...valid, cost_usd: '1' },
  ];
  const result = normalizeUsage(invalidRecords);
  assert.equal(result.data.length, 0);
  assert.equal(result.quality.invalid, invalidRecords.length);
});
