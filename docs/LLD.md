# Low-Level Design

## 1. Planned project structure

```text
service-usage-dashboard/
├── data/
│   └── service-usage.json
├── docs/
│   ├── HLD.md
│   ├── LLD.md
│   └── PRD.md
├── src/
│   ├── app.js
│   ├── server.js
│   ├── data/
│   │   ├── loadUsage.js
│   │   └── normalizeUsage.js
│   ├── domain/
│   │   ├── aggregateUsage.js
│   │   └── attentionCallout.js
│   ├── public/
│   │   ├── index.html
│   │   ├── styles.css
│   │   └── app.js
│   └── routes/
│       ├── health.js
│       └── usage.js
└── tests/
    ├── normalizeUsage.test.js
    └── aggregateUsage.test.js
```

## 2. Data model

### Source record

```js
{
  date: "2026-10-01",
  service: "auth-api",
  region: "ap-south-1",
  requests: 179502,
  errors: 263,
  p95_ms: 89,
  cost_usd: 39.13
}
```

### Normalized record

The normalized record keeps the source shape, with:

- `service` lowercased and trimmed.
- Numeric fields validated as finite numbers.
- `p95_ms` allowed to be `null`.
- `date` validated as an ISO calendar date.

### Quality metadata

```js
{
  normalized: 1,
  deduplicated: 1,
  rejected: 1,
  missingLatency: 2
}
```

Rejected negative-cost records remain represented in quality metadata but are
not included in cost aggregates. Their valid requests and errors remain usable
for those respective aggregates.

## 3. Filtering

`parseFilters(query)` returns:

```js
{
  service: "payments-api" | null,
  from: "YYYY-MM-DD" | null,
  to: "YYYY-MM-DD" | null,
  search: string | null
}
```

Rules:

- Service comparison is normalized and exact.
- Search is case-insensitive substring matching on normalized service names.
- Dates are inclusive.
- `from > to` returns `400`.
- Unknown services produce an empty result, not an API error.

## 4. Aggregation algorithms

### Overall metrics

For the filtered records:

```text
totalRequests = sum(requests)
totalErrors = sum(errors)
errorRate = totalErrors / totalRequests * 100
totalCost = sum(cost_usd for accepted cost records)
averageP95Ms = average(non-null p95_ms values)
```

Zero denominators return `0`, never `NaN` or infinity.

### Per-service summary

Group records by normalized service name and calculate the same values for
each group. Include:

```js
{
  service,
  requests,
  errors,
  errorRate,
  averageP95Ms,
  latencySamples,
  costUsd,
  days
}
```

`latencySamples` makes missing latency explicit to the UI.

### Attention callout

For every service with a current day and at least seven previous days:

1. Treat the latest date in the filtered dataset as the current day.
2. Calculate the current error rate, average p95 latency, and cost.
3. Calculate each metric's seven-day average before the current day.
4. Calculate relative or percentage-point deterioration.
5. Select the largest meaningful deterioration using fixed thresholds.

Initial thresholds:

- Error rate: at least `0.5` percentage points worse.
- Latency: at least `10%` worse.
- Cost: at least `15%` worse.

The result is:

```js
{
  service: "search" | null,
  severity: "info" | "warning",
  metric: "errorRate" | "latency" | "cost" | null,
  message: string
}
```

If there is no qualifying deterioration, return an informational no-material-
deterioration message.

## 5. API contracts

### `GET /health`

```json
{
  "status": "ok"
}
```

### `GET /api/usage`

```json
{
  "data": [],
  "meta": {
    "count": 0,
    "dateRange": { "from": "2026-10-01", "to": "2026-10-30" },
    "services": [],
    "quality": {}
  }
}
```

### `GET /api/summary`

```json
{
  "filters": {},
  "metrics": {
    "totalRequests": 0,
    "errorRate": 0,
    "averageP95Ms": 0,
    "totalCostUsd": 0
  },
  "attention": {},
  "services": [],
  "quality": {}
}
```

Errors use:

```json
{
  "error": {
    "code": "INVALID_FILTER",
    "message": "..."
  }
}
```

## 6. Browser implementation

The client has one state object:

```js
{
  filters: { service, from, to, search },
  loading: false,
  error: null,
  summary: null
}
```

Rendering is split into small functions:

- `renderMetrics(summary.metrics)`
- `renderAttention(summary.attention)`
- `renderQuality(summary.quality)`
- `renderServices(summary.services)`
- `renderState(state)`

Filter controls debounce search input, update the URL query string, and call
`loadSummary()`. The dashboard uses semantic HTML, keyboard-accessible
controls, text labels in addition to color, and responsive CSS.

Service names are buttons. Selecting one opens a native accessible dialog and
fetches `/api/usage?service=<name>` for the daily detail table. The dialog
shows region, summary metrics, and daily requests, error rate, p95 latency, and
cost; excluded negative costs are labeled rather than presented as spend.
Table headers are buttons that sort the current service summaries by service,
requests, error rate, latency, cost, or days.

## 7. Test plan

### Data tests

- Casing variants become one service.
- Exact duplicate records are removed.
- Negative cost is excluded from cost totals.
- Missing latency is excluded from latency averages.
- Invalid required fields are rejected.

### Aggregation tests

- Totals and error rate are correct.
- Service filters affect only the selected service.
- Date boundaries are inclusive.
- Empty results return zero-safe metrics.
- The attention callout selects a deteriorating service.

### Manual smoke checks

- `npm test`
- `npm start`
- `GET /health`
- Default dashboard load.
- Service filtering.
- Invalid date range.
- Empty search result.
