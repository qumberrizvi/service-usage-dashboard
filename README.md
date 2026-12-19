# Service Usage Dashboard

An actionable operations dashboard for thirty days of service usage data. It
helps an operations lead decide what to investigate during a ten-minute
morning review.

## What it does

- Serves the supplied JSON data through a small Express API.
- Normalizes service names and handles duplicate, invalid, missing, and
  negative-cost records.
- Shows error rate, average p95 latency, cost, and request volume.
- Filters by service, search term, and inclusive date range.
- Points out the service with the largest material deterioration.
- Opens a clickable service-row detail view with daily activity.
- Sorts the service summary by any displayed metric.

## Quick start

Requirements: Node.js 20 or newer.

```bash
npm install
npm start
```

Open [http://localhost:3000](http://localhost:3000).

After dependencies are installed, `npm start` runs both the API and dashboard
from one process. Set `PORT` to use a different port:

```bash
PORT=8080 npm start
```

## Commands

| Command | Purpose |
| --- | --- |
| `npm start` | Start the application |
| `npm test` | Run the test suite |
| `npm run lint` | Run ESLint |
| `npm run check` | Run lint and tests |
| `npm run coverage` | Run tests with Node coverage |

## API

| Endpoint | Description |
| --- | --- |
| `GET /health` | Process health check |
| `GET /api/usage` | Normalized records and data-quality metadata |
| `GET /api/summary` | Filtered metrics, service summaries, and attention callout |

`/api/usage` and `/api/summary` accept:

- `service`: exact normalized service name
- `search`: case-insensitive service-name search
- `from`: inclusive `YYYY-MM-DD` date
- `to`: inclusive `YYYY-MM-DD` date

Example:

```bash
curl 'http://localhost:3000/api/summary?service=search&from=2026-10-20&to=2026-10-30'
```

## Data-quality handling

The source fixture is treated as untrusted input. At startup, the application:

- lowercases and trims service names
- removes exact duplicate records
- excludes negative costs from cost totals without losing valid requests/errors
- excludes missing latency values from latency averages
- drops records with invalid required fields
- reports the changes in the dashboard and API metadata

The fixture contains one service-name casing variant, one duplicate, one
negative cost, and two missing latency values.

## Project structure

```text
src/
├── data/       loading and normalization
├── domain/     filtering, aggregation, and attention logic
├── routes/     Express API routes
└── public/     static HTML, CSS, and browser JavaScript
tests/          data, domain, and API tests
docs/           product and engineering documentation
data/           supplied usage fixture
```

## Documentation

- [`docs/PRD.md`](docs/PRD.md) — product requirements and acceptance criteria
- [`docs/HLD.md`](docs/HLD.md) — system architecture and trade-offs
- [`docs/LLD.md`](docs/LLD.md) — modules, contracts, algorithms, and test plan
- [`docs/TESTING.md`](docs/TESTING.md) — test strategy and latest verification
- [`docs/DECISIONS.md`](docs/DECISIONS.md) — important implementation decisions

## Known limitation

The fixture contains daily p95 values, not request-level latency samples.
Therefore, the dashboard displays an average of available daily p95 values;
a statistically correct aggregate p95 cannot be reconstructed. With more time,
I would use request-level latency samples or a pre-aggregated percentile
histogram.

The supplied source data is kept at
[`data/service-usage.json`](data/service-usage.json).
