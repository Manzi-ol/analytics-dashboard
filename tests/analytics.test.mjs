import test from "node:test";
import assert from "node:assert/strict";
import {
  DATASET,
  aggregate,
  buildCohorts,
  dailySeries,
  filterRows,
  formatChange,
  formatCurrency,
  formatPercent,
  kpis,
  lastNDays,
  percentChange,
  revenueByChannel
} from "../lib/analytics.mjs";

const rows = [
  { date: "2026-01-01", channel: "organic", visitors: 100, signups: 10, revenue: 200 },
  { date: "2026-01-01", channel: "paid", visitors: 50, signups: 5, revenue: 100 },
  { date: "2026-01-02", channel: "organic", visitors: 120, signups: 12, revenue: 240 },
  { date: "2026-01-02", channel: "social", visitors: 30, signups: 1, revenue: 20 }
];

test("dataset is deterministic and covers 90 days", () => {
  assert.equal(DATASET.length, 360);
  assert.equal(new Set(DATASET.map((r) => r.date)).size, 90);
  assert.deepEqual(DATASET.slice(0, 4).map((r) => r.channel), ["organic", "paid", "referral", "social"]);
});

test("date range and channel filters", () => {
  assert.equal(filterRows(rows, { from: "2026-01-02", to: "2026-01-02" }).length, 2);
  assert.equal(filterRows(rows, { channel: "organic" }).length, 2);
  assert.equal(filterRows(rows, { channel: "organic", from: "2026-01-02" }).length, 1);
  assert.equal(filterRows(rows, {}).length, 4);
});

test("aggregate sums and computes conversion", () => {
  const totals = aggregate(rows);
  assert.deepEqual({ visitors: totals.visitors, signups: totals.signups, revenue: totals.revenue }, { visitors: 300, signups: 28, revenue: 560 });
  assert.ok(Math.abs(totals.conversion - 9.3333) < 0.01);
  assert.deepEqual(aggregate([]), { visitors: 0, signups: 0, revenue: 0, conversion: 0 });
});

test("percent change and kpi cards", () => {
  assert.equal(percentChange(120, 100), 20);
  assert.equal(percentChange(0, 0), 0);
  assert.equal(percentChange(10, 0), 100);
  const cards = kpis({ visitors: 120, signups: 12, revenue: 240, conversion: 10 }, { visitors: 100, signups: 10, revenue: 120, conversion: 10 });
  assert.equal(cards.length, 4);
  assert.equal(cards[0].change, 20);
  assert.equal(cards[2].change, 100);
  assert.equal(cards[3].change, 0);
});

test("daily series groups channels by date", () => {
  const series = dailySeries(rows);
  assert.equal(series.length, 2);
  assert.equal(series[0].visitors, 150);
  assert.equal(series[1].visitors, 150);
  assert.ok(series[0].date < series[1].date);
});

test("revenue by channel keeps all channels", () => {
  const byChannel = revenueByChannel(rows);
  assert.equal(byChannel.length, 4);
  const organic = byChannel.find((c) => c.channel === "organic");
  assert.equal(organic.revenue, 440);
  assert.equal(byChannel.find((c) => c.channel === "referral").revenue, 0);
});

test("cohorts build descending retention and skip future weeks", () => {
  const cohorts = buildCohorts(DATASET, 8);
  assert.equal(cohorts.length, 8);
  const first = cohorts[0];
  assert.equal(first.values[0], 1);
  assert.ok(first.values[1] < 1);
  assert.ok(first.values[1] > 0);
  assert.equal(cohorts[cohorts.length - 1].values[1], null);
});

test("lastNDays returns an inclusive window", () => {
  const window = lastNDays(DATASET, 7);
  assert.equal(window.from, "2026-11-28");
  assert.equal(window.to, "2026-12-04");
});

test("formatting helpers", () => {
  assert.equal(formatChange(12.34), "+12.3%");
  assert.equal(formatChange(-4), "-4.0%");
  assert.equal(formatPercent(9.333, 2), "9.33%");
  assert.equal(formatCurrency(1234.4), "$1,234");
});