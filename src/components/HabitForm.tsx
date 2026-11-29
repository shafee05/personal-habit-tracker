import { useState } from 'react';
import type { Habit } from '../lib/types';
import { HABIT_COLORS, HABIT_ICONS, newId } from '../lib/types';
import { todayKey } from '../lib/dates';

export interface HabitFormData {
  name: string;
  color: string;
  icon: string;
}

interface Props {
  initial?: Habit | null;
  onSave: (data: HabitFormData) => void;
  onCancel: () => void;
}

export default function HabitForm({ initial, onSave, onCancel }: Props) {
  const [name, setName] = useState(initial?.name ?? '');
  const [color, setColor] = useState(initial?.color ?? HABIT_COLORS[0]);
  const [icon, setIcon] = useState(initial?.icon ?? HABIT_ICONS[0]);
  const [error, setError] = useState('');

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = name.trim();
    if (!trimmed) {
      setError('Give your habit a name.');
      return;
    }
    onSave({ name: trimmed, color, icon });
  }

  return (
    <form className="habit-form" onSubmit={submit}>
      <h2>{initial ? 'Edit habit' : 'New habit'}</h2>

      <label className="field">
        <span>Name</span>
        <input
          type="text"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="e.g. Morning workout"
          maxLength={60}
          autoFocus
        />
      </label>

      <fieldset className="field">
        <legend>Colour</legend>
        <div className="swatches" role="radiogroup" aria-label="Colour">
          {HABIT_COLORS.map((c) => (
            <button
              key={c}
              type="button"
              className={`swatch ${color === c ? 'selected' : ''}`}
              style={{ background: c }}
              aria-label={`Colour ${c}`}
              aria-checked={color === c}
              role="radio"
              onClick={() => setColor(c)}
            />
          ))}
        </div>
      </fieldset>

      <fieldset className="field">
        <legend>Icon</legend>
        <div className="icons" role="radiogroup" aria-label="Icon">
          {HABIT_ICONS.map((ic) => (
            <button
              key={ic}
              type="button"
              className={`icon-pick ${icon === ic ? 'selected' : ''}`}
              aria-label={`Icon ${ic}`}
              aria-checked={icon === ic}
              role="radio"
              onClick={() => setIcon(ic)}
            >
              {ic}
            </button>
          ))}
        </div>
      </fieldset>

      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}

      <div className="form-actions">
        <button type="button" className="btn ghost" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="btn primary">
          {initial ? 'Save changes' : 'Add habit'}
        </button>
      </div>
      <p className="form-note">
        {initial
          ? `On your list since ${initial.createdAt}. It appears every day.`
          : `Starts ${todayKey()} and appears on your list every day.`}
      </p>
    </form>
  );
}

export function habitFormToHabit(data: HabitFormData, existing?: Habit): Habit {
  return {
    id: existing?.id ?? newId(),
    name: data.name,
    color: data.color,
    icon: data.icon,
    createdAt: existing?.createdAt ?? todayKey(),
    checkIns: existing?.checkIns ?? [],
  };
}
