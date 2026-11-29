import type { Habit } from '../lib/types';
import { monthlySummary } from '../lib/analytics';
import { todayKey } from '../lib/dates';

/**
 * Per-month completion bars, oldest first. The best month is highlighted
 * in gold — the rest in crimson — so the eye lands on the peak first.
 */
export default function MonthlySummary({ habits }: { habits: Habit[] }) {
  const today = todayKey();
  const months = monthlySummary(habits, today);

  if (months.length === 0) {
    return <p className="hint">Check off habits for a few days and your months appear here.</p>;
  }

  const best = months.reduce((a, b) => (b.pct > a.pct ? b : a));

  return (
    <ul className="month-list">
      {months.map((m) => (
        <li key={m.key} className="month-row">
          <span className="month-label">
            {m.label}
            {m.key === best.key && <span className="month-best">Best</span>}
          </span>
          <span className="bar month-bar-track">
            <span
              className="bar-fill"
              style={{
                width: `${m.pct}%`,
                background: m.key === best.key ? '#e9c46a' : '#7f1d1d',
              }}
            />
          </span>
          <span className="month-num">
            {m.pct}% · {m.days} day{m.days === 1 ? '' : 's'}
          </span>
        </li>
      ))}
    </ul>
  );
}
