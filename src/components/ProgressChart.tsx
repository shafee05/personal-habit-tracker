import { useState } from 'react';
import type { Habit } from '../lib/types';
import { dailySeries, movingAverage } from '../lib/analytics';
import { todayKey } from '../lib/dates';

type Range = 7 | 14 | 30;

const W = 560;
const H = 190;
const PAD_L = 34;
const PAD_R = 12;
const PAD_T = 16;
const PAD_B = 28;

/**
 * Hero line graph: daily completion % over the last 7 / 14 / 30 days.
 * Hand-rolled SVG — no chart library. It re-renders from the same state
 * as the habit list, so it moves the instant a habit is ticked.
 */
export default function ProgressChart({ habits }: { habits: Habit[] }) {
  const [range, setRange] = useState<Range>(14);
  const today = todayKey();
  const series = dailySeries(habits, range, today);

  const innerW = W - PAD_L - PAD_R;
  const innerH = H - PAD_T - PAD_B;
  const x = (i: number) =>
    PAD_L + (series.length <= 1 ? innerW / 2 : (i / (series.length - 1)) * innerW);
  const y = (pct: number) => PAD_T + ((100 - pct) / 100) * innerH;

  const line = series
    .map((p, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)},${y(p.pct).toFixed(1)}`)
    .join(' ');
  const area =
    series.length > 0
      ? `${line} L${x(series.length - 1).toFixed(1)},${(PAD_T + innerH).toFixed(1)} L${x(0).toFixed(1)},${(PAD_T + innerH).toFixed(1)} Z`
      : '';

  const latest = series.length > 0 ? series[series.length - 1] : null;
  const avg =
    series.length > 0 ? Math.round(series.reduce((s, p) => s + p.pct, 0) / series.length) : 0;
  // 7-day moving average, overlaid as a dashed line. The first 6 points
  // have no average yet — they are left out, not guessed.
  const ma = movingAverage(
    series.map((p) => p.pct),
    7,
  );
  const maLine = series
    .map((_p, i) =>
      ma[i] === null
        ? null
        : `${i === 0 || ma[i - 1] === null ? 'M' : 'L'}${x(i).toFixed(1)},${y(ma[i] as number).toFixed(1)}`,
    )
    .filter(Boolean)
    .join(' ');
  const maValues = ma.filter((v): v is number => v !== null);
  const maLast = maValues.length > 0 ? maValues[maValues.length - 1] : null;

  return (
    <section className="chart-card" aria-label="Daily completion graph">
      <div className="chart-head">
        <div>
          <h2>How your days are going</h2>
          <p className="chart-sub">
            {series.length === 0
              ? 'Tick off a habit and your line starts here.'
              : `${series.length} day${series.length === 1 ? '' : 's'} shown · ${avg}% average · today ${latest?.pct ?? 0}%${maLast !== null ? ` · 7-day avg ${maLast}%` : ''}`}
          </p>
        </div>
        <div className="range-switch" role="group" aria-label="Graph range">
          {([7, 14, 30] as Range[]).map((r) => (
            <button
              key={r}
              type="button"
              className={range === r ? 'active' : ''}
              aria-pressed={range === r}
              onClick={() => setRange(r)}
            >
              {r}d
            </button>
          ))}
        </div>
      </div>

      {series.length === 0 ? (
        <p className="chart-empty">No data yet — check off your first habit today.</p>
      ) : (
        <svg
          className="chart-svg"
          viewBox={`0 0 ${W} ${H}`}
          role="img"
          aria-label={`Daily completion over the last ${series.length} days, average ${avg} percent`}
        >
          <defs>
            <linearGradient id="chartFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#e9c46a" stopOpacity="0.35" />
              <stop offset="100%" stopColor="#e9c46a" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {[0, 50, 100].map((v) => (
            <g key={v}>
              <line x1={PAD_L} y1={y(v)} x2={W - PAD_R} y2={y(v)} stroke="#333" strokeWidth="1" />
              <text x={PAD_L - 6} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#a8a29a">
                {v}%
              </text>
            </g>
          ))}

          <path d={area} fill="url(#chartFill)" />
          <path
            d={line}
            fill="none"
            stroke="#e9c46a"
            strokeWidth="2.5"
            strokeLinejoin="round"
            strokeLinecap="round"
          />
          {maLine && (
            <path
              d={maLine}
              fill="none"
              stroke="#b3261e"
              strokeWidth="2"
              strokeDasharray="6 4"
              strokeLinejoin="round"
              strokeLinecap="round"
            >
              <title>7-day moving average</title>
            </path>
          )}

          {series.map((p, i) => (
            <circle
              key={p.key}
              cx={x(i)}
              cy={y(p.pct)}
              r={i === series.length - 1 ? 5 : 3.5}
              fill={i === series.length - 1 ? '#e9c46a' : '#171717'}
              stroke="#e9c46a"
              strokeWidth="2"
            >
              <title>
                {p.label}: {p.pct}% ({p.done}/{p.total} done)
              </title>
            </circle>
          ))}

          <text x={PAD_L} y={H - 8} fontSize="11" fill="#a8a29a">
            {series[0]?.label}
          </text>
          <text x={W - PAD_R} y={H - 8} fontSize="11" fill="#a8a29a" textAnchor="end">
            {latest?.label}
          </text>
        </svg>
      )}
      {series.length > 0 && (
        <p className="chart-legend">
          <span className="legend-swatch legend-daily" /> Daily completion
          <span className="legend-swatch legend-ma" /> 7-day moving average
        </p>
      )}
    </section>
  );
}
