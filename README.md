# Analytics Dashboard

> Project #94 - [Manzi's 100 GitHub Projects Roadmap](https://github.com/Manzi-ol)

A product analytics dashboard for a fictional SaaS. It ships with 90 days of
deterministic sample data, date-range and channel filters, KPI cards with
period-over-period deltas, a hand-built SVG line chart, an SVG bar chart, and a
retention cohort table.

## Features

- KPI cards: visitors, signups, revenue and conversion rate with deltas
- Date range presets (7, 30, 90 days) plus channel filter
- SVG line chart of daily visitors, no chart library
- SVG bar chart of revenue by acquisition channel
- Retention cohort table with heat shading
- Dark responsive layout with empty states
- Deterministic sample data generated in `lib/analytics.mjs`
- Pure aggregation helpers tested with `node --test`

## How it works

`lib/analytics.mjs` generates a fixed 90-day dataset from a seeded hash, so every
run and every test sees the same numbers. Rows are daily per channel. Filters
select a date window and optionally a channel; aggregation then sums visitors,
signups and revenue and computes conversion as signups divided by visitors.
KPIs compare the selected window with the immediately preceding window of the
same length. Charts are plain React components that compute SVG coordinates
from the filtered series. Cohort retention is derived from weekly signup counts
with a deterministic decay curve.

This is sample data for demonstration. Nothing is fetched from a real analytics
provider and no database is used.

## Install and run

```bash
npm install
npm run dev
```

Open http://localhost:3000.

## Test and build

```bash
npm test
npm run build
```

## Layout

| File | Purpose |
|------|---------|
| `app/page.js` | Dashboard UI and filters |
| `app/globals.css` | Dark responsive styles |
| `lib/analytics.mjs` | Dataset, filtering, aggregation, cohorts |
| `tests/analytics.test.mjs` | Logic tests |
| `next.config.mjs` | Next.js config |

## Roadmap

Project #94 of [Manzi's 100 Projects](https://github.com/Manzi-ol) - Phase 5: Flagship.