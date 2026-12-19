# Engineering Decisions

## Single Node process

Express serves the API and static browser assets from one process. This keeps
the application easy to run and makes the documented `npm start` workflow
reliable for a take-home reviewer.

## No frontend build step

The dashboard uses HTML, CSS, and browser JavaScript directly. There is no
generated `dist` bundle or bundler configuration. The source is small enough
that a build pipeline would add setup cost without improving the review
experience.

## In-memory normalized data

The JSON fixture is loaded and normalized once at startup. A database would not
add value for a fixed thirty-day fixture and would make the project harder to
run locally.

## Transparent attention logic

The dashboard compares the latest available day with the preceding seven
available days. It uses explicit thresholds for error rate, latency, and cost
instead of hiding the decision in an opaque score.

## Latency interpretation

Daily p95 values cannot be combined into a mathematically correct aggregate
p95. The dashboard labels its average-of-daily-p95 value clearly rather than
presenting it as a true percentile.

## Dependency choices

- Express provides conventional routing and static-file serving.
- Node's built-in test runner avoids a separate test framework.
- ESLint's recommended rules provide lightweight JavaScript quality checks.
- The browser uses system fonts and no remote assets, so the UI remains
  self-contained and usable offline.
