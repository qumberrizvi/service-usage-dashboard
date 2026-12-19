# Testing and Verification

## Automated checks

Run the complete local check with:

```bash
npm run check
```

This runs:

1. ESLint 10 with `eslint:recommended`.
2. The Node.js built-in test runner.

Coverage is available with:

```bash
npm run coverage
```

## Test coverage

The test suite covers:

- service-name normalization
- exact duplicate removal
- invalid record rejection
- missing latency handling
- negative-cost exclusion
- aggregate metrics and service filters
- empty and zero-safe results
- deterioration and no-deterioration callouts
- date validation and inclusive ranges
- repeated query-parameter rejection
- health, usage, summary, and API error responses

The current server-side coverage target is 100% line coverage. Browser
JavaScript is verified through browser smoke checks rather than Node coverage.

## Manual smoke checks

With the server running:

```bash
curl http://localhost:3000/health
curl http://localhost:3000/api/summary
```

Then verify in a browser:

- the default dashboard loads
- the service filter updates metrics
- search and date filters update the table
- clicking or keyboard-activating a service row opens daily detail
- sorting changes the service order
- invalid date ranges show an API error
- the data-quality notice is visible

## Verification evidence

The final local check should report:

- ESLint passes
- all tests pass
- no `npm audit` vulnerabilities
- `/health` returns `{"status":"ok"}`
