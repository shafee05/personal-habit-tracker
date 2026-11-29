import type { Habit } from '../lib/types';
import { DAY_LABELS } from '../lib/types';
import { addDays, parseKey, todayKey } from '../lib/dates';
import {
  bestWeekday,
  computeStreaks,
  correlationInsight,
  dailySeries,
  insights,
  weekdayAverages,
  weekOverWeek,
} from '../lib/analytics';
import HabitStatsTable from './HabitStatsTable';
import MonthlySummary from './MonthlySummary';
import YearHeatmap from './YearHeatmap';

/**
 * Analytics, computed only from the user's own recorded check-ins.
 * Nothing here is invented — every number comes from habits + checkIns.
 * The flow of the page: week-over-week trend first, then per-habit
 * statistics, then patterns (weekday, year, month), then what it means.
 */
export default function AnalyticsPanel({ habits }: { habits: Habit[] }) {
  const today = todayKey();

  const weekSeries = dailySeries(habits, 7, today);
  const weeklyAvg =
    weekSeries.length === 0
      ? 0
      : Math.round(weekSeries.reduce((s, p) => s + p.pct, 0) / weekSeries.length);

  const totalCheckIns = habits.reduce((sum, h) => sum + h.checkIns.length, 0);
  const bestOverall = habits.reduce((max, h) => Math.max(max, computeStreaks(h, today).best), 0);
  const currentBest = habits.reduce((max, h) => Math.max(max, computeStreaks(h, today).current), 0);
  const bestDay = bestWeekday(habits, 30, today);
  // Weekday bars read Monday to Sunday, like a work week.
  const weekdays = weekdayAverages(habits, 30, today).sort(
    (a, b) => ((a.day + 6) % 7) - ((b.day + 6) % 7),
  );
  const maxWeekday = weekdays.length > 0 ? Math.max(...weekdays.map((w) => w.pct)) : 0;
  const wow = weekOverWeek(habits, today);
  const lines = insights(habits, today);
  const correlation = correlationInsight(habits, today);
  if (correlation) lines.push(correlation);

  const monthStart = `${today.slice(0, 8)}01`;
  const monthDays = habits.reduce((sum, h) => {
    let n = 0;
    for (
      let d = parseKey(monthStart < h.createdAt ? h.createdAt : monthStart);
      d <= parseKey(today);
      d = addDays(d, 1)
    )
      n += 1;
    return sum + n;
  }, 0);

  const trendLabel =
    wow.trend === 'improving' ? 'Improving' : wow.trend === 'declining' ? 'Declining' : 'Steady';
  const trendArrow = wow.trend === 'improving' ? '↑' : wow.trend === 'declining' ? '↓' : '→';

  return (
    <section className="stats-view" aria-label="Analytics">
      <div className="stat-grid">
        <div className="stat-card">
          <span className="stat-value">{weeklyAvg}%</span>
          <span className="stat-label">Weekly average</span>
          <span className="stat-sub">completion, last 7 days</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{totalCheckIns}</span>
          <span className="stat-label">Total check-ins</span>
          <span className="stat-sub">all time · {monthDays} habit-days this month</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">🔥 {bestOverall}</span>
          <span className="stat-label">Best streak</span>
          <span className="stat-sub">longest run ever · current best {currentBest}</span>
        </div>
        <div className="stat-card">
          <span className="stat-value">{bestDay ? bestDay.name : '—'}</span>
          <span className="stat-label">Best day of the week</span>
          <span className="stat-sub">
            {bestDay ? `${bestDay.pct}% average over the last 30 days` : 'not enough data yet'}
          </span>
        </div>
      </div>

      {weekSeries.length > 0 && (
        <div className={`wow-strip trend-${wow.trend}`} role="status">
          <span className="wow-trend">
            {trendArrow} {trendLabel}
          </span>
          <span>
            This week {wow.thisWeek}% vs last week {wow.lastWeek}% (
            {wow.delta >= 0 ? `+${wow.delta}` : wow.delta} pts)
          </span>
          <span className="wow-note">A move over 5 points counts as a real change.</span>
        </div>
      )}

      <h3>Per habit — last 30 days</h3>
      <HabitStatsTable habits={habits} />

      <h3>By weekday — last 30 days</h3>
      {weekdays.length === 0 ? (
        <p className="hint">Check off habits for a few days and this appears.</p>
      ) : (
        <div className="weekday-bars">
          {weekdays.map(({ day, pct: p }) => (
            <div key={day} className="weekday-bar">
              <span className="weekday-val">{p}%</span>
              <span className="weekday-track">
                <span
                  className="weekday-fill"
                  style={{ height: `${p}%`, background: p === maxWeekday ? '#e9c46a' : '#7f1d1d' }}
                />
              </span>
              <span className="weekday-name">{DAY_LABELS[day]}</span>
            </div>
          ))}
        </div>
      )}

      <h3>Your year in days</h3>
      <YearHeatmap habits={habits} />

      <h3>By month</h3>
      <MonthlySummary habits={habits} />

      <h3>What the data says</h3>
      {lines.length === 0 ? (
        <p className="hint">
          Check off habits for a few days and insights will appear here — most consistent habit,
          best weekday, longest streak.
        </p>
      ) : (
        <ul className="insight-list">
          {lines.map((line) => (
            <li key={line}>💡 {line}</li>
          ))}
        </ul>
      )}
      <p className="hint">
        Every number above is computed from your own check-ins. Nothing is invented or estimated.
        Correlations are patterns, not proof — doing a habit on a good day does not prove it caused
        the good day.
      </p>
    </section>
  );
}
