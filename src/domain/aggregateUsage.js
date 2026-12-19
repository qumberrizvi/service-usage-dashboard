function sum(records, key) {
  return records.reduce((total, record) => total + record[key], 0);
}

function round(value, digits = 2) {
  const factor = 10 ** digits;
  return Math.round((value + Number.EPSILON) * factor) / factor;
}

function summarize(records) {
  const requests = sum(records, 'requests');
  const errors = sum(records, 'errors');
  const latencies = records
    .map((record) => record.p95_ms)
    .filter((value) => value !== null);

  return {
    requests,
    errors,
    errorRate: requests ? round((errors / requests) * 100, 3) : 0,
    averageP95Ms: latencies.length
      ? round(latencies.reduce((total, value) => total + value, 0) / latencies.length, 1)
      : null,
    latencySamples: latencies.length,
    costUsd: round(records
      .filter((record) => record.costAccepted)
      .reduce((total, record) => total + record.cost_usd, 0), 2),
    days: new Set(records.map((record) => record.date)).size,
  };
}

function filterRecords(records, filters = {}) {
  const service = filters.service?.trim().toLowerCase();
  const search = filters.search?.trim().toLowerCase();

  return records.filter((record) => {
    if (service && record.service !== service) return false;
    if (search && !record.service.includes(search)) return false;
    if (filters.from && record.date < filters.from) return false;
    if (filters.to && record.date > filters.to) return false;
    return true;
  });
}

function groupByService(records) {
  const groups = new Map();
  for (const record of records) {
    if (!groups.has(record.service)) groups.set(record.service, []);
    groups.get(record.service).push(record);
  }
  return groups;
}

function getDateRange(records) {
  if (!records.length) return { from: null, to: null };
  const dates = records.map((record) => record.date).sort();
  return { from: dates[0], to: dates[dates.length - 1] };
}

function aggregateUsage(records, filters = {}, quality = {}) {
  const filtered = filterRecords(records, filters);
  const metrics = summarize(filtered);
  const serviceSummaries = [...groupByService(filtered).entries()]
    .map(([service, serviceRecords]) => ({
      service,
      ...summarize(serviceRecords),
    }))
    .sort((a, b) => b.errorRate - a.errorRate || b.requests - a.requests);

  return {
    filters: {
      service: filters.service || null,
      from: filters.from || null,
      to: filters.to || null,
      search: filters.search || null,
    },
    metrics: {
      totalRequests: metrics.requests,
      totalErrors: metrics.errors,
      errorRate: metrics.errorRate,
      averageP95Ms: metrics.averageP95Ms,
      latencySamples: metrics.latencySamples,
      totalCostUsd: metrics.costUsd,
      days: metrics.days,
    },
    services: serviceSummaries,
    dateRange: getDateRange(filtered),
    quality,
    records: filtered,
  };
}

module.exports = {
  aggregateUsage,
  filterRecords,
  groupByService,
  getDateRange,
  round,
  summarize,
};
