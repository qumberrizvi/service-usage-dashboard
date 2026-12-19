# Product Requirements Document

## 1. Product summary

**Working name:** Service Usage Dashboard

An operations lead has thirty days of usage data for several services and ten
minutes each morning. This page is the first screen they open to quickly answer:

1. Is the platform healthy today?
2. Which service needs attention?
3. Is the problem reliability, latency, volume, or cost?

The product is a small full-stack application: a JSON-backed API and a focused
dashboard with service filtering.

## 2. Goal

Turn imperfect service-usage records into a trustworthy, scannable morning
decision surface. A user should be able to identify the most concerning service
and understand why without opening a separate report.

## 3. User and primary use case

**User:** Operations lead or on-call engineer.

**Use case:** At the start of the day, the user opens the dashboard, reviews
the headline metrics and automatic callout, optionally filters to a service,
and decides what to investigate next.

## 4. Scope

### Must have

- A small API serving the supplied service-usage data.
- A dashboard page that consumes the API.
- A service filter, including an all-services option.
- Three decision-oriented headline metrics:
  - total requests
  - error rate
  - total cost
- A service-level table or cards showing:
  - service name
  - requests
  - error rate
  - p95 latency
  - cost
- Clear loading, empty, and error states.
- One command to run the application locally.
- At least one automated test for data handling.

### Stretch goals

- Date range filtering.
- Search by service name.
- An automatic callout for the service getting worse or requiring attention.
- A visible data-quality note when source records were normalized or excluded.

### Out of scope

- Authentication and multi-user accounts.
- Persistent storage or editing usage records.
- Alert delivery, scheduling, or incident management.
- Deployment infrastructure.
- Real-time streaming data.

## 5. Product decisions

### Decision metrics

The first view will prioritize:

- **Error rate:** `errors / requests * 100`, because it signals reliability.
- **p95 latency:** aggregated as the request-weighted p95 is not possible from
  daily p95 values, so the first version will show the average of available
  daily p95 values and label it clearly.
- **Total cost:** summed cost, to surface spend anomalies.

Total requests will remain visible as useful context, even though it is not
one of the three primary health signals.

### Automatic callout

The dashboard should identify one service to investigate using a transparent
rule rather than an opaque score. The initial rule is:

1. Compare each service's most recent available day with its preceding
   seven-day average.
2. Flag the service with the largest deterioration in error rate, latency, or
   cost, provided there is a meaningful change.
3. Explain the reason in plain language, for example:
   “Search error rate is 2.1 percentage points above its 7-day average.”

If no service crosses the threshold, show a positive “No material deterioration
detected” state instead.

## 6. Data quality and handling

The supplied file is treated as untrusted input. On load, the API will:

- Validate required fields and numeric types.
- Normalize service names case-insensitively, so `Payments-API` and
  `payments-api` are one service.
- Deduplicate identical records using the complete record as the identity.
- Exclude negative cost values from cost aggregates and report them as rejected
  data-quality records. They must not silently reduce total cost.
- Keep records with missing `p95_ms` for request, error, and cost metrics, but
  exclude those records from latency averages and show the available-data
  count.
- Return data-quality metadata (`normalized`, `deduplicated`, `rejected`, and
  `missingLatency` counts) so the UI can disclose what happened.

For this fixture, the expected notable cases are one casing normalization, one
duplicate, one rejected negative-cost record, and two missing latency values.

## 7. API requirements

### `GET /api/usage`

Returns normalized usage records and data-quality metadata.

Optional query parameters:

- `service`: normalized service name.
- `from`: inclusive ISO date (`YYYY-MM-DD`).
- `to`: inclusive ISO date (`YYYY-MM-DD`).
- `search`: case-insensitive service-name search.

The response should be stable and straightforward for the dashboard to consume.

### `GET /api/summary`

Returns the filtered aggregate metrics, per-service summaries, and the
automatic callout. It accepts the same query parameters as `/api/usage`.

### `GET /health`

Returns a small successful response so the app can be checked quickly.

## 8. Dashboard requirements

### First-view layout

1. Page title and date coverage.
2. Optional data-quality notice.
3. Filter controls: service, date range, and search if time permits.
4. Three prominent metric cards.
5. “Needs attention” callout.
6. Sortable service summary table.

### Interaction

- Changing a filter refreshes metrics and the table.
- The active filter is obvious and can be reset.
- The table makes the most concerning values easy to scan, with restrained
  visual emphasis rather than relying on color alone.
- Selecting a service opens a detail view with its region, summary metrics, and
  daily requests, error rate, p95 latency, and cost.
- Currency and percentages use consistent formatting.

### Responsive behavior

The page must remain usable on a laptop-sized viewport and collapse the table
or controls sensibly on narrow screens.

## 9. Acceptance criteria

- Running `npm start` serves both the API and dashboard from one process.
- The dashboard loads without a build step or secret.
- The default view shows the full date range and normalized eight-service list.
- Selecting a service updates all visible aggregates.
- The negative cost does not reduce the displayed total and is disclosed.
- Missing latency data does not produce `NaN`, misleading zeroes, or a broken
  page.
- At least one test covers normalization/deduplication or aggregate handling.
- README explains how to run and test the project.

## 10. Verification plan

- Run the automated test command.
- Start the app with the documented one-command workflow.
- Verify the health endpoint and API response manually.
- Check the default dashboard, service filter, empty state, and data-quality
  notice in a browser.

## 11. Submission checklist

- [ ] `npm start` is sufficient after the documented dependency setup.
- [ ] `npm test` passes.
- [ ] No secrets, credentials, or employer code are included.
- [ ] README explains setup, run, test, and the main data-quality decisions.
- [ ] The repository is suitable for making public.

## 12. Known limitation and next change

**One thing I would change:** with more time, I would replace the
average-of-daily-p95 display with a true percentile computed from request-level
latency samples. The fixture only contains daily p95 values, so a statistically
correct aggregate p95 cannot be reconstructed.

## 13. Design documents

The supporting design documents define:

- **HLD:** runtime, API/UI boundary, data flow, and deployment shape.
- **LLD:** modules, schemas, aggregation algorithms, test cases, and component
  behavior.
