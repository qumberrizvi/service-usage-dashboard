# High-Level Design

## 1. Overview

The application is a single Node.js process that serves:

- A REST API for validated and aggregated service-usage data.
- A static browser dashboard that calls the API.

The application has no database. The supplied JSON file is loaded from disk
when the server starts, normalized once, and kept in memory for the lifetime
of the process.

```text
service-usage.json
        |
        v
  Data loader + validator
        |
        v
 Normalized in-memory dataset
        |
   +----+------------------+
   |                       |
   v                       v
Express API          Static dashboard
(/api/*, /health)    (HTML/CSS/JS)
   |                       |
   +------ HTTP JSON ------+
```

## 2. Components

### API server

Express owns HTTP routing, query parsing, response formatting, static-file
serving, and error handling.

### Data layer

The data layer reads the JSON fixture, validates records, applies normalization
and deduplication, and exposes immutable normalized records plus quality
metadata.

### Aggregation layer

Pure functions filter records and calculate:

- Overall totals.
- Per-service summaries.
- Error rates.
- Available-data latency averages.
- Cost totals.
- The “needs attention” callout.

Keeping these functions independent of Express makes them easy to test.

### Browser client

The browser client owns filter state, fetches summary data, renders metric
cards, the callout, quality notice, and service table, and handles loading,
empty, and error states.

## 3. Request flow

1. The server loads and normalizes the fixture during startup.
2. The browser requests `/api/summary` for the default view.
3. The API parses optional filters and passes them to the aggregation layer.
4. The aggregation layer returns a stable JSON response.
5. The browser renders the response.
6. A filter change updates the URL query string and requests a new summary.

`GET /api/usage` is provided for transparency and debugging; the dashboard
primarily uses `/api/summary` to avoid duplicating aggregation logic in the
browser.

## 4. Deployment shape

The project runs locally and in a simple Node-compatible hosting environment:

```bash
npm install
npm start
```

The server listens on `PORT` when provided and otherwise uses port `3000`.
There are no secrets or external services.

## 5. Design trade-offs

- **In-memory data instead of a database:** appropriate for a fixed take-home
  fixture and keeps runtime setup lightweight.
- **Vanilla browser client instead of a framework:** reduces build and
  dependency overhead while keeping the UI behavior explicit.
- **Express instead of a custom HTTP router:** provides readable routing and
  static-file behavior with minimal code.
- **Average daily p95 instead of aggregate p95:** the source data does not
  contain request-level latency samples, so a true aggregate percentile cannot
  be calculated.

## 6. Failure boundaries

- Invalid or unreadable source data fails startup with a clear error.
- Invalid filter values return a `400` response with a useful message.
- Unexpected API failures return a `500` response without exposing internals.
- Browser fetch failures render an actionable error and retry control.
