import type { Habit, TrackerData } from './types';
import { addDays, parseKey, toKey, todayKey } from './dates';

const STORAGE_KEY = 'personal-habit-tracker-v1';

/** Example habits shipped on first run. They come with two days of
 * sample check-ins so the graph, week view and streaks are alive
 * immediately; the user can keep or delete them. */
export function exampleHabits(): Habit[] {
  const today = new Date();
  const created = toKey(addDays(today, -7));
  const sample: string[] = [toKey(addDays(today, -1)), toKey(addDays(today, -2))];
  return [
    {
      id: 'example-workout',
      name: 'Morning workout',
      color: '#E63946',
      icon: '💪',
      createdAt: created,
      checkIns: [...sample],
    },
    {
      id: 'example-read',
      name: 'Read 20 pages',
      color: '#E9C46A',
      icon: '📖',
      createdAt: created,
      checkIns: [...sample],
    },
    {
      id: 'example-water',
      name: 'Drink 2L water',
      color: '#4361EE',
      icon: '💧',
      createdAt: created,
      checkIns: [...sample],
    },
  ];
}

export function loadHabits(): Habit[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const examples = exampleHabits();
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ version: 1, habits: examples }));
      return examples;
    }
    const data = JSON.parse(raw) as TrackerData;
    if (!data || !Array.isArray(data.habits)) return [];
    return data.habits.filter(isValidHabit);
  } catch {
    return [];
  }
}

export function saveHabits(habits: Habit[]): void {
  try {
    const data: TrackerData = { version: 1, habits };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Storage full or unavailable — the app still works in memory.
  }
}

export function isValidHabit(h: unknown): h is Habit {
  if (!h || typeof h !== 'object') return false;
  const o = h as Record<string, unknown>;
  return (
    typeof o.id === 'string' &&
    typeof o.name === 'string' &&
    typeof o.color === 'string' &&
    typeof o.icon === 'string' &&
    typeof o.createdAt === 'string' &&
    Array.isArray(o.checkIns)
  );
}

/** Parse an imported backup file. Returns habits or an error message. */
export function parseImport(text: string): { habits: Habit[] } | { error: string } {
  try {
    const data = JSON.parse(text) as unknown;
    const habits = Array.isArray(data) ? data : (data as TrackerData | null)?.habits;
    if (!Array.isArray(habits))
      return { error: 'That file does not look like a habit tracker backup.' };
    const valid = habits.filter(isValidHabit);
    if (valid.length === 0 && habits.length > 0) {
      return { error: 'No valid habits found in that file.' };
    }
    return { habits: valid };
  } catch {
    return { error: 'Could not read that file — it is not valid JSON.' };
  }
}

function csvCell(value: string): string {
  if (/[",\n]/.test(value)) return `"${value.replace(/"/g, '""')}"`;
  return value;
}

/**
 * Full history as CSV: one row per habit per scheduled day, oldest first.
 * Columns: date, habit, done (1 = done, 0 = not done). The analyst's
 * staple — open it in a spreadsheet and pivot it however you like.
 */
export function buildCsv(habits: Habit[], today: string = todayKey()): string {
  const lines = ['date,habit,done'];
  for (const h of habits) {
    const done = new Set(h.checkIns);
    for (let d = parseKey(h.createdAt); d <= parseKey(today); d = addDays(d, 1)) {
      const key = toKey(d);
      lines.push(`${key},${csvCell(h.name)},${done.has(key) ? 1 : 0}`);
    }
  }
  return lines.join('\n') + '\n';
}
