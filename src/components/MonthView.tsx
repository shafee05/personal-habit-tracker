import { useState } from 'react';
import type { Habit } from '../lib/types';
import { daysInMonth, monthName, todayKey } from '../lib/dates';

interface Props {
  habits: Habit[];
  onToggle: (habitId: string, dateKey: string) => void;
}

const WEEKDAY_HEADS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function MonthView({ habits, onToggle }: Props) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth());
  const [selected, setSelected] = useState<string>(todayKey());

  const today = todayKey();
  const total = daysInMonth(year, month);
  const first = new Date(year, month, 1);
  const leadBlanks = (first.getDay() + 6) % 7; // Monday-first

  function shift(delta: number) {
    const d = new Date(year, month + delta, 1);
    setYear(d.getFullYear());
    setMonth(d.getMonth());
  }

  function goToday() {
    setYear(now.getFullYear());
    setMonth(now.getMonth());
    setSelected(today);
  }

  function dayStats(key: string): { done: number; total: number } {
    const active = habits.filter((h) => key >= h.createdAt);
    const done = active.filter((h) => h.checkIns.includes(key)).length;
    return { done, total: active.length };
  }

  const cells: (string | null)[] = [];
  for (let i = 0; i < leadBlanks; i++) cells.push(null);
  for (let d = 1; d <= total; d++) {
    cells.push(`${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`);
  }

  const selHabits = habits.filter((h) => selected >= h.createdAt);

  return (
    <section className="month-view" aria-label="Month calendar">
      <div className="month-nav">
        <button className="btn ghost small" onClick={() => shift(-1)} aria-label="Previous month">
          ‹ Prev
        </button>
        <h3>{monthName(year, month)}</h3>
        <button className="btn ghost small" onClick={() => shift(1)} aria-label="Next month">
          Next ›
        </button>
      </div>
      <button className="btn ghost small" onClick={goToday}>
        Back to today
      </button>

      <div className="cal-grid">
        {WEEKDAY_HEADS.map((h) => (
          <span key={h} className="cal-head">
            {h}
          </span>
        ))}
        {cells.map((key, i) => {
          if (!key) return <span key={`blank-${i}`} className="cal-cell blank" />;
          const { done, total: t } = dayStats(key);
          const pct = t === 0 ? 0 : done / t;
          return (
            <button
              key={key}
              type="button"
              className={`cal-cell ${key === today ? 'today' : ''} ${key === selected ? 'selected' : ''}`}
              onClick={() => setSelected(key)}
              aria-label={`${key}: ${done} of ${t} habits done`}
            >
              <span className="cal-num">{Number(key.slice(-2))}</span>
              {t > 0 && (
                <span
                  className="cal-fill"
                  style={{
                    width: `${Math.round(pct * 100)}%`,
                    background: pct === 1 ? '#80B918' : pct > 0 ? '#E9C46A' : '#7F1D1D',
                  }}
                />
              )}
              {t > 0 && (
                <span className="cal-count">
                  {done}/{t}
                </span>
              )}
            </button>
          );
        })}
      </div>

      <div className="day-detail">
        <h4>
          {new Date(year, month, Number(selected.slice(-2))).toLocaleDateString(undefined, {
            weekday: 'long',
            day: 'numeric',
            month: 'long',
          })}
          {selected > today ? ' (upcoming)' : ''}
        </h4>
        {selHabits.length === 0 ? (
          <p className="hint">No habits on your list this day.</p>
        ) : (
          <ul className="day-list">
            {selHabits.map((h) => {
              const done = h.checkIns.includes(selected);
              const future = selected > today;
              return (
                <li key={h.id}>
                  <button
                    type="button"
                    className={`day-toggle ${done ? 'done' : ''}`}
                    style={
                      done
                        ? { background: h.color, borderColor: h.color }
                        : { borderColor: h.color }
                    }
                    disabled={future}
                    aria-pressed={done}
                    aria-label={`${h.name} on ${selected}`}
                    onClick={() => onToggle(h.id, selected)}
                  >
                    {done ? '✓' : ''}
                  </button>
                  <span>
                    {h.icon} {h.name}
                  </span>
                  {future && <em className="hint">not yet</em>}
                </li>
              );
            })}
          </ul>
        )}
      </div>
      <p className="hint">
        The bar under each day shows how many of that day&rsquo;s habits were done.
      </p>
    </section>
  );
}
