import type { Habit } from '../lib/types';
import { consistencyScore, dailySeries, perHabitStats } from '../lib/analytics';
import { todayKey } from '../lib/dates';

/**
 * Per-habit statistics table — the analyst's view of the same data the
 * bars show. Mean, median and standard deviation are of daily completion
 * (0 or 100 per day) over the last 30 days. Consistency rewards steady
 * habits, not just high ones.
 */
export default function HabitStatsTable({ habits }: { habits: Habit[] }) {
  const today = todayKey();
  const stats = perHabitStats(habits, 30, today);
  const overall = consistencyScore(dailySeries(habits, 30, today).map((p) => p.pct));

  if (habits.length === 0) {
    return <p className="hint">No habits yet. Add one to see its statistics here.</p>;
  }

  return (
    <div>
      <div className="consistency-card">
        <span className="consistency-score">{overall}</span>
        <span className="consistency-text">
          <b>Overall consistency</b>
          <span>
            Consistency = mean daily completion × (1 − std dev ÷ 100). A steady habit beats a
            streaky one at the same rate.
          </span>
        </span>
      </div>

      <div className="table-scroll">
        <table className="stats-table">
          <thead>
            <tr>
              <th scope="col">Habit</th>
              <th scope="col" className="num">
                Mean
              </th>
              <th scope="col" className="num">
                Median
              </th>
              <th scope="col" className="num">
                Std dev
              </th>
              <th scope="col" className="num">
                Last 30d
              </th>
              <th scope="col" className="num">
                Streak
              </th>
              <th scope="col" className="num">
                Consistency
              </th>
            </tr>
          </thead>
          <tbody>
            {stats.map((s) => (
              <tr key={s.habit.id}>
                <th scope="row">
                  <span className="table-habit">
                    <span aria-hidden="true">{s.habit.icon}</span> {s.habit.name}
                  </span>
                  <span className="table-sub">
                    {s.days} day{s.days === 1 ? '' : 's'}
                  </span>
                </th>
                <td className="num">{Math.round(s.mean)}%</td>
                <td className="num">{Math.round(s.median)}%</td>
                <td className="num">{s.stdDev.toFixed(1)}</td>
                <td className="num">{Math.round(s.rate * 100)}%</td>
                <td className="num">
                  🔥 {s.current}
                  {s.best > s.current ? ` · best ${s.best}` : ''}
                </td>
                <td className="num">
                  <span className="consistency-cell">
                    <span className="consistency-bar">
                      <span style={{ width: `${s.consistency}%` }} />
                    </span>
                    {s.consistency}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
