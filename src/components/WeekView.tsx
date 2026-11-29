import type { Habit } from '../lib/types';
import { addDays, startOfWeek, toKey, todayKey } from '../lib/dates';

interface Props {
  habits: Habit[];
  onToggle: (habitId: string, dateKey: string) => void;
}

const DAY_NAMES = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

export default function WeekView({ habits, onToggle }: Props) {
  const today = todayKey();
  const monday = startOfWeek(new Date());
  const days: Date[] = Array.from({ length: 7 }, (_, i) => addDays(monday, i));

  return (
    <section className="week-view" aria-label="This week">
      <div className="week-grid">
        <div className="week-head">
          <span className="week-corner">Habit</span>
          {days.map((d) => {
            const k = toKey(d);
            return (
              <span key={k} className={`week-day-head ${k === today ? 'today' : ''}`}>
                {DAY_NAMES[(d.getDay() + 6) % 7]}
                <b>{d.getDate()}</b>
              </span>
            );
          })}
        </div>
        {habits.map((habit) => (
          <div className="week-row" key={habit.id}>
            <span className="week-habit">
              <span className="week-icon" style={{ background: `${habit.color}22` }}>
                {habit.icon}
              </span>
              <span className="week-name">{habit.name}</span>
            </span>
            {days.map((d) => {
              const k = toKey(d);
              const done = habit.checkIns.includes(k);
              const future = k > today;
              const beforeStart = k < habit.createdAt;
              return (
                <button
                  key={k}
                  type="button"
                  className={`week-cell ${done ? 'done' : ''} ${k === today ? 'today' : ''}`}
                  style={done ? { background: habit.color, borderColor: habit.color } : undefined}
                  disabled={future || beforeStart}
                  aria-label={`${habit.name} on ${k}: ${done ? 'done' : future ? 'upcoming' : beforeStart ? 'before this habit existed' : 'not done'}`}
                  onClick={() => onToggle(habit.id, k)}
                >
                  {done ? '✓' : !future && !beforeStart ? '·' : ''}
                </button>
              );
            })}
          </div>
        ))}
      </div>
      <p className="hint">Tap a circle to check a day off. Future days cannot be checked yet.</p>
    </section>
  );
}
