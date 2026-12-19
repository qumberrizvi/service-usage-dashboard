# Service Usage Dashboard

Take-home project: a small API and dashboard that helps an operations lead
decide what to investigate during a ten-minute morning review.

## Status

The project is currently scaffolded. Product, high-level, and low-level designs
are documented in:

- [`docs/PRD.md`](docs/PRD.md)
- [`docs/HLD.md`](docs/HLD.md)
- [`docs/LLD.md`](docs/LLD.md)

Implementation will follow after review of these documents.

## Run

```bash
npm install
npm start
```

After dependencies are installed, `npm start` is the only command needed to
run the API and dashboard together at `http://localhost:3000`.

Run the tests with:

```bash
npm test
```

## Data

The supplied source data is kept at
[`data/service-usage.json`](data/service-usage.json).
