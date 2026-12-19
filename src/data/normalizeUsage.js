const REQUIRED_FIELDS = ['date', 'service', 'region', 'requests', 'errors', 'cost_usd'];

function isValidIsoDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return date.getUTCFullYear() === year
    && date.getUTCMonth() === month - 1
    && date.getUTCDate() === day;
}

function isFiniteNonNegative(value) {
  return typeof value === 'number' && Number.isFinite(value) && value >= 0;
}

function normalizeRecord(record) {
  if (!record || typeof record !== 'object') return { error: 'record is not an object' };

  const missing = REQUIRED_FIELDS.filter((field) => record[field] === undefined);
  if (missing.length) return { error: `missing fields: ${missing.join(', ')}` };
  if (!isValidIsoDate(record.date)) return { error: 'date must be a valid ISO date' };
  if (typeof record.service !== 'string' || !record.service.trim()) {
    return { error: 'service must be a non-empty string' };
  }
  if (typeof record.region !== 'string' || !record.region.trim()) {
    return { error: 'region must be a non-empty string' };
  }
  if (!isFiniteNonNegative(record.requests) || !isFiniteNonNegative(record.errors)) {
    return { error: 'requests and errors must be non-negative numbers' };
  }
  if (record.p95_ms !== null && !isFiniteNonNegative(record.p95_ms)) {
    return { error: 'p95_ms must be null or a non-negative number' };
  }
  if (typeof record.cost_usd !== 'number' || !Number.isFinite(record.cost_usd)) {
    return { error: 'cost_usd must be a finite number' };
  }

  const service = record.service.trim().toLowerCase();
  return {
    value: {
      date: record.date,
      service,
      region: record.region.trim(),
      requests: record.requests,
      errors: record.errors,
      p95_ms: record.p95_ms ?? null,
      cost_usd: record.cost_usd,
      costAccepted: record.cost_usd >= 0,
    },
    serviceNormalized: service !== record.service,
  };
}

function normalizeUsage(records) {
  const seen = new Set();
  const data = [];
  const quality = {
    normalized: 0,
    deduplicated: 0,
    rejected: 0,
    missingLatency: 0,
    invalid: 0,
  };

  for (const record of records) {
    const normalized = normalizeRecord(record);
    if (normalized.error) {
      quality.invalid += 1;
      continue;
    }

    const key = JSON.stringify(normalized.value);
    if (seen.has(key)) {
      quality.deduplicated += 1;
      continue;
    }
    seen.add(key);

    if (normalized.serviceNormalized) quality.normalized += 1;
    if (normalized.value.p95_ms === null) quality.missingLatency += 1;
    if (!normalized.value.costAccepted) quality.rejected += 1;
    data.push(normalized.value);
  }

  data.sort((a, b) => a.date.localeCompare(b.date) || a.service.localeCompare(b.service));
  return { data, quality };
}

function toPublicRecord(record) {
  const publicRecord = { ...record };
  delete publicRecord.costAccepted;
  return publicRecord;
}

module.exports = {
  isValidIsoDate,
  normalizeRecord,
  normalizeUsage,
  toPublicRecord,
};
