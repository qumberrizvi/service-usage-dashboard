const { round, summarize, filterRecords, groupByService } = require('./aggregateUsage');

function metricChange(current, baseline, type) {
  if (current === null || baseline === null || baseline === 0) return null;
  if (type === 'errorRate') return { amount: current - baseline, score: (current - baseline) / 0.5 };
  return { amount: ((current - baseline) / baseline) * 100, score: ((current - baseline) / baseline) * 100 };
}

function createAttentionCallout(records, filters = {}) {
  const filtered = filterRecords(records, filters);
  const candidates = [];

  for (const [service, serviceRecords] of groupByService(filtered)) {
    const dates = [...new Set(serviceRecords.map((record) => record.date))].sort();
    const currentDate = dates.at(-1);
    const previousDates = dates.filter((date) => date < currentDate).slice(-7);
    if (previousDates.length < 7) continue;

    const current = summarize(serviceRecords.filter((record) => record.date === currentDate));
    const previous = summarize(serviceRecords.filter((record) => previousDates.includes(record.date)));
    const changes = [
      { key: 'errorRate', label: 'error rate', change: metricChange(current.errorRate, previous.errorRate, 'errorRate'), suffix: ' percentage points', threshold: 0.5 },
      { key: 'averageP95Ms', label: 'latency', change: metricChange(current.averageP95Ms, previous.averageP95Ms, 'latency'), suffix: '%', threshold: 10 },
      { key: 'costUsd', label: 'cost', change: metricChange(current.costUsd, previous.costUsd, 'cost'), suffix: '%', threshold: 15 },
    ].filter((item) => item.change && item.change.amount >= item.threshold);

    if (changes.length) {
      const worst = changes.sort((a, b) => b.change.score - a.change.score)[0];
      candidates.push({
        service,
        severity: 'warning',
        metric: worst.key === 'averageP95Ms' ? 'latency' : worst.key,
        message: `${service} ${worst.label} is ${round(worst.change.amount, 1)}${worst.suffix} above its 7-day average.`,
        score: worst.change.score,
      });
    }
  }

  const winner = candidates.sort((a, b) => b.score - a.score)[0];
  if (winner) {
    const callout = { ...winner };
    delete callout.score;
    return callout;
  }
  return {
    service: null,
    severity: 'info',
    metric: null,
    message: 'No material deterioration detected in the available data.',
  };
}

module.exports = { createAttentionCallout };
