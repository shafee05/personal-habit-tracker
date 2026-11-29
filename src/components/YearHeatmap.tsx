import type { Habit } from '../lib/types';
import { dailySeries } from '../lib/analytics';
import { addDays, parseKey, toKey, todayKey } from '../lib/dates';

function colorFor(pct: number | null): string {
  if (pct === null) return 'transparent';
  if (pct === 0) return '#262626';
  if (pct <= 25) return '#7f1d1d';
  if (pct <= 50) return '#b3261e';
  if (pct <= 75) return '#c9a227';
  return '#e9c46a';
}

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/**
 * GitHub-style year heatmap: one cell per day, colour = completion % that
 * day. Days before the first habit existed are blank — no invented data.
 * Columns are weeks (Sunday first), so a column is one week of the year.
 */
export default function YearHeatmap({ habits }: { habits: Habit[] }) {
  const today = todayKey();
  const series = dailySeries(habits, 365, today);
  const byKey = new Map(series.map((p) => [p.key, p.pct]));

  if (series.length === 0) {
    return (
      <p className="hint">Check off habits for a few days and a year of squares appears here.</p>
    );
  }

  const first = parseKey(series[0].key);
  const start = new Date(first);
  start.setDate(start.getDate() - start.getDay()); // Sunday on/before the first day

  const trackedDays = series.length;
  const avg = Math.round(series.reduce((s, p) => s + p.pct, 0) / series.length);

  // Build week columns from the start Sunday up to today.
  const weeks: { key: string; pct: number | null }[][] = [];
  for (let w = 0; ; w++) {
    const col: { key: string; pct: number | null }[] = [];
    for (let dow = 0; dow < 7; dow++) {
      const d = addDays(start, w * 7 + dow);
      const key = toKey(d);
      if (key > today) break;
      col.push({ key, pct: byKey.has(key) ? (byKey.get(key) ?? 0) : null });
    }
    if (col.length === 0) break;
    weeks.push(col);
  }

  // Month label for a column: the month of its first day, shown only when
  // it changes from the previous column.
  const monthLabels = weeks.map((col, i) => {
    const month = Number(col[0].key.slice(5, 7));
    if (i === 0) return SHORT_MONTHS[month - 1];
    const prevMonth = Number(weeks[i - 1][0].key.slice(5, 7));
    return month !== prevMonth ? SHORT_MONTHS[month - 1] : '';
  });

  return (
    <div
      className="heatmap"
      role="img"
      aria-label={`Completion heatmap for the last ${trackedDays} days, ${avg}% average. Each square is one day; darker gold means more done.`}
    >
      <div className="heatmap-scroll">
        <div className="heatmap-months" aria-hidden="true">
          {monthLabels.map((label, i) => (
            <span key={i}>{label}</span>
          ))}
        </div>
        <div className="heatmap-grid" aria-hidden="true">
          {weeks.map((col, wi) => (
            <div key={wi} className="heatmap-col">
              {col.map((cell) => (
                <span
                  key={cell.key}
                  className="heat-cell"
                  style={{ background: colorFor(cell.pct) }}
                  title={
                    cell.pct === null
                      ? `${cell.key}: no habits yet`
                      : `${cell.key}: ${cell.pct}% done`
                  }
                />
              ))}
            </div>
          ))}
        </div>
        <div className="heatmap-legend" aria-hidden="true">
          <span>Less</span>
          {[0, 25, 50, 75, 100].map((v) => (
            <span key={v} className="heat-cell legend-cell" style={{ background: colorFor(v) }} />
          ))}
          <span>More</span>
        </div>
      </div>
      <p className="hint">
        {trackedDays} days tracked · {avg}% average. Squares before your first habit are blank, not
        zero.
      </p>
    </div>
  );
}
