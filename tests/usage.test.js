const test = require('node:test');
const assert = require('node:assert/strict');
const { createApp } = require('../src/app');
const { loadUsage } = require('../src/data/loadUsage');
const { parseFilters } = require('../src/routes/usage');

test('trims optional filters and accepts an inclusive date range', () => {
  assert.deepEqual(parseFilters({
    service: ' search ',
    from: '2026-10-01',
    to: '2026-10-30',
  }), {
    service: 'search',
    from: '2026-10-01',
    to: '2026-10-30',
    search: null,
  });
});

test('rejects repeated query parameters instead of failing during filtering', () => {
  assert.throws(
    () => parseFilters({ service: ['search', 'reports'] }),
    { code: 'INVALID_FILTER', status: 400 },
  );
});

test('serves health, usage, summary, and JSON filter errors through Express', async () => {
  const server = createApp(loadUsage()).listen(0);
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const request = async (path) => {
    const response = await fetch(`${baseUrl}${path}`);
    return { status: response.status, body: await response.json() };
  };

  try {
    const health = await request('/health');
    assert.deepEqual(health, { status: 200, body: { status: 'ok' } });

    const usage = await request('/api/usage?service=search');
    assert.equal(usage.status, 200);
    assert.equal(usage.body.meta.services[0], 'search');
    assert.ok(usage.body.data.length > 0);

    const summary = await request('/api/summary?from=2026-10-01&to=2026-10-07');
    assert.equal(summary.status, 200);
    assert.equal(summary.body.dateRange.to, '2026-10-07');
    assert.ok(summary.body.metrics.totalRequests > 0);

    const invalid = await request('/api/summary?from=not-a-date');
    assert.equal(invalid.status, 400);
    assert.equal(invalid.body.error.code, 'INVALID_FILTER');

    const inverted = await request('/api/summary?from=2026-10-30&to=2026-10-01');
    assert.equal(inverted.status, 400);
    assert.equal(inverted.body.error.code, 'INVALID_FILTER');

    const repeated = await request('/api/usage?service=search&service=reports');
    assert.equal(repeated.status, 400);
    assert.equal(repeated.body.error.code, 'INVALID_FILTER');
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
