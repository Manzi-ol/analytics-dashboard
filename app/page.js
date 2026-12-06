"use client";

import { useMemo, useState } from "react";
import {
  CHANNELS,
  CHANNEL_LABELS,
  DATASET,
  aggregate,
  buildCohorts,
  dailySeries,
  filterRows,
  formatChange,
  formatCurrency,
  formatNumber,
  formatPercent,
  kpis,
  revenueByChannel
} from "../lib/analytics.mjs";

const RANGES = [
  { days: 7, label: "7 days" },
  { days: 30, label: "30 days" },
  { days: 90, label: "90 days" }
];

function LineChart({ series }) {
  const width = 720;
  const height = 230;
  const pad = { top: 16, right: 16, bottom: 26, left: 44 };
  if (!series.length) return <p className="empty">No data for this range.</p>;
  const max = Math.max(...series.map((d) => d.visitors)) * 1.1;
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;
  const x = (i) => pad.left + (i / Math.max(1, series.length - 1)) * innerW;
  const y = (v) => pad.top + innerH - (v / max) * innerH;
  const points = series.map((d, i) => x(i) + "," + y(d.visitors)).join(" ");
  const area = "M " + x(0) + " " + y(series[0].visitors) + " " +
    series.map((d, i) => "L " + x(i) + " " + y(d.visitors)).join(" ") +
    " L " + x(series.length - 1) + " " + (pad.top + innerH) +
    " L " + x(0) + " " + (pad.top + innerH) + " Z";
  const grid = [0, 0.25, 0.5, 0.75, 1].map((t) => {
    const value = max * (1 - t);
    return (
      <g key={t}>
        <line x1={pad.left} x2={width - pad.right} y1={pad.top + innerH * t} y2={pad.top + innerH * t} stroke="#22304a" strokeWidth="1" />
        <text x={pad.left - 8} y={pad.top + innerH * t + 4} textAnchor="end" className="axis">{formatNumber(value)}</text>
      </g>
    );
  });
  const ticks = [0, Math.floor(series.length / 2), series.length - 1];
  return (
    <svg viewBox={"0 0 " + width + " " + height} className="chart" role="img" aria-label="Daily visitors line chart">
      <defs>
        <linearGradient id="area" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#5eead4" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#5eead4" stopOpacity="0" />
        </linearGradient>
      </defs>
      {grid}
      <path d={area} fill="url(#area)" />
      <polyline points={points} fill="none" stroke="#5eead4" strokeWidth="2.5" strokeLinejoin="round" />
      {series.map((d, i) => (
        <circle key={d.date} cx={x(i)} cy={y(d.visitors)} r="2.5" fill="#5eead4">
          <title>{d.date}: {formatNumber(d.visitors)} visitors</title>
        </circle>
      ))}
      {ticks.map((i) => (
        <text key={i} x={x(i)} y={height - 6} textAnchor={i === 0 ? "start" : i === series.length - 1 ? "end" : "middle"} className="axis">
          {series[i].date.slice(5)}
        </text>
      ))}
    </svg>
  );
}

function BarChart({ data }) {
  const width = 420;
  const height = 230;
  const pad = { top: 20, right: 10, bottom: 46, left: 10 };
  const max = Math.max(...data.map((d) => d.revenue), 1);
  const innerW = width - pad.left - pad.right;
  const slot = innerW / data.length;
  const barW = slot * 0.56;
  const colors = ["#5eead4", "#60a5fa", "#fbbf24", "#f472b6"];
  return (
    <svg viewBox={"0 0 " + width + " " + height} className="chart" role="img" aria-label="Revenue by channel bar chart">
      {data.map((d, i) => {
        const h = (d.revenue / max) * (height - pad.top - pad.bottom);
        const bx = pad.left + slot * i + (slot - barW) / 2;
        const by = pad.top + (height - pad.top - pad.bottom) - h;
        return (
          <g key={d.channel}>
            <rect x={bx} y={by} width={barW} height={Math.max(2, h)} rx="6" fill={colors[i % colors.length]} opacity="0.9">
              <title>{d.label}: {formatCurrency(d.revenue)}</title>
            </rect>
            <text x={bx + barW / 2} y={by - 8} textAnchor="middle" className="bar-value">{formatCurrency(d.revenue)}</text>
            <text x={bx + barW / 2} y={height - 26} textAnchor="middle" className="axis">{d.label.split(" ")[0]}</text>
            <text x={bx + barW / 2} y={height - 12} textAnchor="middle" className="axis">{d.label.split(" ")[1] || ""}</text>
          </g>
        );
      })}
    </svg>
  );
}

export default function Page() {
  const [days, setDays] = useState(30);
  const [channel, setChannel] = useState("all");

  const model = useMemo(() => {
    const allDates = [...new Set(DATASET.map((row) => row.date))].sort();
    const to = allDates[allDates.length - 1];
    const start = Math.max(0, allDates.length - days);
    const from = allDates[start];
    const currentRows = filterRows(DATASET, { from, to, channel });
    const previousRows = start === 0
      ? []
      : filterRows(DATASET, { from: allDates[Math.max(0, start - days)], to: allDates[start - 1], channel });
    const current = aggregate(currentRows);
    const previous = aggregate(previousRows);
    return {
      from,
      to,
      current,
      cards: kpis(current, previous),
      series: dailySeries(currentRows),
      channels: revenueByChannel(currentRows),
      cohorts: buildCohorts(currentRows, 8)
    };
  }, [days, channel]);

  return (
    <main className="shell">
      <header className="top">
        <div>
          <div className="brand"><span className="dot" /> Pulse Analytics</div>
          <p className="sub">Sample product metrics for a fictional SaaS. Deterministic, local, no tracking.</p>
        </div>
        <div className="filters">
          <div className="segmented" role="group" aria-label="Date range">
            {RANGES.map((range) => (
              <button key={range.days} className={days === range.days ? "active" : ""} onClick={() => setDays(range.days)}>
                {range.label}
              </button>
            ))}
          </div>
          <select value={channel} onChange={(event) => setChannel(event.target.value)} aria-label="Channel">
            <option value="all">All channels</option>
            {CHANNELS.map((name) => <option key={name} value={name}>{CHANNEL_LABELS[name]}</option>)}
          </select>
        </div>
      </header>

      <div className="range-note">{model.from} to {model.to} - {channel === "all" ? "all channels" : CHANNEL_LABELS[channel]}</div>

      <section className="kpis">
        {model.cards.map((card) => (
          <article className="kpi" key={card.key}>
            <span className="kpi-label">{card.label}</span>
            <strong>{card.format === "currency" ? formatCurrency(card.value) : card.format === "percent" ? formatPercent(card.value, 2) : formatNumber(card.value)}</strong>
            <span className={"delta " + (card.change >= 0 ? "up" : "down")}>
              {formatChange(card.change)} <small>vs previous</small>
            </span>
          </article>
        ))}
      </section>

      <section className="grid">
        <article className="card wide">
          <div className="card-head"><h2>Visitors over time</h2><span className="pill">daily</span></div>
          <LineChart series={model.series} />
        </article>
        <article className="card">
          <div className="card-head"><h2>Revenue by channel</h2><span className="pill">USD</span></div>
          <BarChart data={model.channels} />
        </article>
      </section>

      <section className="card">
        <div className="card-head"><h2>Retention cohorts</h2><span className="pill">weekly signups</span></div>
        {model.cohorts.length === 0 ? <p className="empty">No cohorts in this range.</p> : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr><th>Week of</th><th>Cohort</th>{[0, 1, 2, 3, 4, 5].map((w) => <th key={w}>W{w}</th>)}</tr>
              </thead>
              <tbody>
                {model.cohorts.map((cohort) => (
                  <tr key={cohort.week}>
                    <td>{cohort.week}</td>
                    <td>{formatNumber(cohort.size)}</td>
                    {cohort.values.map((value, i) => (
                      <td key={i} style={value === null ? {} : { background: "rgba(94, 234, 212, " + (0.06 + value * 0.5) + ")" }}>
                        {value === null ? "-" : formatPercent(value * 100, 0)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </main>
  );
}