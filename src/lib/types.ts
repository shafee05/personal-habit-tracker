/**
 * One list of habits, the same every day. Each habit carries its own
 * per-date check-in history — a date key (YYYY-MM-DD) is present in
 * `checkIns` exactly when the habit was done that day.
 */
export interface Habit {
  id: string;
  name: string;
  color: string;
  icon: string;
  /** YYYY-MM-DD the habit was created. */
  createdAt: string;
  /** YYYY-MM-DD dates marked done. */
  checkIns: string[];
}

export interface TrackerData {
  version: 1;
  habits: Habit[];
}

export const HABIT_COLORS = [
  '#E63946', // red
  '#F4A259', // orange
  '#E9C46A', // gold
  '#80B918', // green
  '#2A9D8F', // teal
  '#4361EE', // blue
  '#7209B7', // purple
  '#F72585', // pink
];

export const HABIT_ICONS = [
  '💪', '🏃', '📖', '💧', '🧘', '🎯',
  '💻', '🎨', '🎵', '🥗', '😴', '📝',
];

export const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function newId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}
