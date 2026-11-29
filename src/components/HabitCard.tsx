import type { Habit } from '../lib/types';
import { computeStreaks } from '../lib/analytics';
import { todayKey } from '../lib/dates';

interface Props {
  habit: Habit;
  doneToday: boolean;
  onToggle: (habitId: string) => void;
  onEdit: (habit: Habit) => void;
  onDelete: (habit: Habit) => void;
}

export default function HabitCard({ habit, doneToday, onToggle, onEdit, onDelete }: Props) {
  const streaks = computeStreaks(habit, todayKey());
  return (
    <li className={`habit-card ${doneToday ? 'done' : ''}`}>
      <button
        className="check-btn"
        aria-pressed={doneToday}
        aria-label={
          doneToday ? `Mark ${habit.name} as not done today` : `Mark ${habit.name} as done today`
        }
        style={{ borderColor: habit.color, background: doneToday ? habit.color : 'transparent' }}
        onClick={() => onToggle(habit.id)}
      >
        {doneToday ? '✓' : ''}
      </button>
      <button
        className="habit-main"
        onClick={() => onToggle(habit.id)}
        aria-label={`${habit.name}, tap to toggle today`}
      >
        <span
          className="habit-icon"
          style={{ background: `${habit.color}22`, borderColor: `${habit.color}55` }}
        >
          {habit.icon}
        </span>
        <span className="habit-text">
          <span className="habit-name">{habit.name}</span>
          <span className="habit-meta">
            🔥 {streaks.current} day{streaks.current === 1 ? '' : 's'} streak
            {streaks.best > streaks.current ? ` · best ${streaks.best}` : ''}
          </span>
        </span>
      </button>
      <span className="habit-actions">
        <button
          className="icon-btn"
          onClick={() => onEdit(habit)}
          aria-label={`Edit ${habit.name}`}
        >
          ✎
        </button>
        <button
          className="icon-btn danger"
          onClick={() => onDelete(habit)}
          aria-label={`Delete ${habit.name}`}
        >
          🗑
        </button>
      </span>
    </li>
  );
}
