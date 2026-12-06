// Deterministic product analytics data and aggregation. Project #94.

export const CHANNELS = ["organic", "paid", "referral", "social"];

export const CHANNEL_LABELS = {
  organic: "Organic search",
  paid: "Paid ads",
  referral: "Referral",
  social: "Social"
};

const CHANNEL_WEIGHT = { organic: 0.4, paid: 0.3, referral: 0.18, social: 0.12 };

function hash(text) {
  let value = 2166136261;
  for (let i = 0; i < text.length; i += 1) {
    value ^= text.charCodeAt(i);
    value = Math.imul(value, 16777619);
  }
  return (value >>> 0) / 4294967295;
}

function isoDate(date) {
  return date.toISOString().slice(0, 10);
}

export function addDays(dateString, days) {
  const date = new Date(dateString + "T00:00:00Z");
  date.setUTCDate(date.getUTCDate() + days);
  return isoDate(date);
}

export function buildDataset({ endDate = "2026-12-04", days = 90 } = {}) {
  const rows = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const date = addDays(endDate, -offset);
    const dayIndex = days - 1 - offset;
    const weekday = new Date(date + "T00:00:00Z").getUTCDay();
    const weekendFactor = weekday === 0 || weekday === 6 ? 0.72 : 1;
    const trend = 1 + dayIndex * 0.006;
    const base = 780 + hash(date + ":base") * 240;
    for (const channel of CHANNELS) {
      const noise = 0.82 + hash(date + ":" + channel) * 0.38;
      const visitors = Math.round(base * CHANNEL_WEIGHT[channel] * weekendFactor * trend * noise);
      const signupRate = 0.028 + hash(channel + ":" + date + ":s") * 0.022;
      const signups = Math.max(1, Math.round(visitors * signupRate));
      const arpu = 21 + hash(channel + ":revenue") * 16;
      const revenue = Math.round(signups * arpu * (0.85 + hash(date + channel + "rev") * 0.35));
      rows.push({ date, channel, visitors, signups, revenue });
    }
  }
  return rows;
}

export const DATASET = buildDataset();

export function filterRows(rows, { from, to, channel = "all" } = {}) {
  return rows.filter((row) => {
    if (from && row.date < from) return false;
    if (to && row.date > to) return false;
    if (channel && channel !== "all" && row.channel !== channel) return false;
    return true;
  });
}

export function aggregate(rows) {
  const totals = rows.reduce(
    (acc, row) => {
      acc.visitors += row.visitors;
      acc.signups += row.signups;
      acc.revenue += row.revenue;
      return acc;
    },
    { visitors: 0, signups: 0, revenue: 0 }
  );
  return {
    ...totals,
    conversion: totals.visitors ? (totals.signups / totals.visitors) * 100 : 0
  };
}

export function percentChange(current, previous) {
  if (!previous) return current > 0 ? 100 : 0;
  return ((current - previous) / previous) * 100;
}

export function kpis(current, previous) {
  return [
    { key: "visitors", label: "Visitors", value: current.visitors, format: "number", change: percentChange(current.visitors, previous.visitors) },
    { key: "signups", label: "Signups", value: current.signups, format: "number", change: percentChange(current.signups, previous.signups) },
    { key: "revenue", label: "Revenue", value: current.revenue, format: "currency", change: percentChange(current.revenue, previous.revenue) },
    { key: "conversion", label: "Conversion", value: current.conversion, format: "percent", change: percentChange(current.conversion, previous.conversion) }
  ];
}

export function dailySeries(rows) {
  const byDate = new Map();
  for (const row of rows) {
    if (!byDate.has(row.date)) byDate.set(row.date, { date: row.date, visitors: 0, signups: 0, revenue: 0 });
    const day = byDate.get(row.date);
    day.visitors += row.visitors;
    day.signups += row.signups;
    day.revenue += row.revenue;
  }
  return [...byDate.values()].sort((a, b) => a.date.localeCompare(b.date));
}

export function revenueByChannel(rows) {
  const totals = new Map(CHANNELS.map((channel) => [channel, 0]));
  for (const row of rows) totals.set(row.channel, (totals.get(row.channel) || 0) + row.revenue);
  return CHANNELS.map((channel) => ({
    channel,
    label: CHANNEL_LABELS[channel],
    revenue: totals.get(channel) || 0
  }));
}

const RETENTION_CURVE = [1, 0.44, 0.32, 0.25, 0.2, 0.16];

export function buildCohorts(rows, weeks = 8) {
  const byWeek = new Map();
  for (const row of rows) {
    const date = new Date(row.date + "T00:00:00Z");
    const monday = new Date(date);
    monday.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
    const key = isoDate(monday);
    byWeek.set(key, (byWeek.get(key) || 0) + row.signups);
  }
  const keys = [...byWeek.keys()].sort().slice(-weeks);
  return keys.map((week, index) => {
    const size = byWeek.get(week);
    const values = RETENTION_CURVE.map((rate, w) => {
      if (index + w >= keys.length) return null;
      const jitter = 0.94 + hash(week + ":w" + w) * 0.12;
      return Math.min(1, rate * jitter);
    });
    return { week, size, values };
  });
}

export function formatNumber(value) {
  return new Intl.NumberFormat("en-US").format(Math.round(value));
}

export function formatCurrency(value) {
  return "$" + new Intl.NumberFormat("en-US", { maximumFractionDigits: 0 }).format(Math.round(value));
}

export function formatPercent(value, digits = 1) {
  return value.toFixed(digits) + "%";
}

export function formatChange(value) {
  const sign = value > 0 ? "+" : "";
  return sign + value.toFixed(1) + "%";
}

export function lastNDays(rows, n, endDate) {
  const end = endDate || (rows.length ? rows[rows.length - 1].date : "2026-12-04");
  return { from: addDays(end, -(n - 1)), to: end };
}