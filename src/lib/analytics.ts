import type { Habit } from './types';
import { DAY_LABELS } from './types';
import { addDays, parseKey, toKey } from './dates';

/* ------------------------------------------------------------------ */
/* Streaks                                                             */
/* ------------------------------------------------------------------ */

export interface Streaks {
  current: number;
  best: number;
}

/**
 * Current streak = consecutive days with a check-in, counting back from
 * the most recent day. If today is not yet done, it does not count and
 * does not break the streak — the day is not over yet. A missed day
 * breaks the streak. Best streak = longest run ever.
 */
export function computeStreaks(habit: Habit, today: string): Streaks {
  const done = new Set(habit.checkIns);
  const days: string[] = [];
  for (let d = parseKey(habit.createdAt); d <= parseKey(today); d = addDays(d, 1)) {
    days.push(toKey(d));
  }

  let best = 0;
  let run = 0;
  for (const d of days) {
    if (done.has(d)) {
      run += 1;
      if (run > best) best = run;
    } else {
      run = 0;
    }
  }

  let current = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    const d = days[i];
    if (d === today && !done.has(d)) continue; // today not done yet
    if (done.has(d)) current += 1;
    else break;
  }

  return { current, best };
}

/* ------------------------------------------------------------------ */
/* Completion rates                                                    */
/* ------------------------------------------------------------------ */

/** Fraction of days done between two YYYY-MM-DD keys (0–1, 0 when none). */
export function completionRate(habit: Habit, fromKey: string, toKeyStr: string): number {
  const from = fromKey < habit.createdAt ? habit.createdAt : fromKey;
  const done = new Set(habit.checkIns);
  let total = 0;
  let hit = 0;
  for (let d = parseKey(from); d <= parseKey(toKeyStr); d = addDays(d, 1)) {
    total += 1;
    if (done.has(toKey(d))) hit += 1;
  }
  return total === 0 ? 0 : hit / total;
}

/* ------------------------------------------------------------------ */
/* Daily series — the line graph                                       */
/* ------------------------------------------------------------------ */

export interface DayPoint {
  key: string;
  label: string;
  pct: number; // 0–100
  done: number;
  total: number;
}

/**
 * Daily completion % for the last `days` days, oldest first. Days before
 * the first habit existed are left out — a new user sees only real days,
 * never invented zeroes.
 */
export function dailySeries(habits: Habit[], days: number, today: string): DayPoint[] {
  if (habits.length === 0) return [];
  const earliest = habits.reduce((min, h) => (h.createdAt < min ? h.createdAt : min), today);
  const startKey = toKey(addDays(parseKey(today), -(days - 1)));
  const from = startKey < earliest ? earliest : startKey;

  const out: DayPoint[] = [];
  for (let d = parseKey(from); d <= parseKey(today); d = addDays(d, 1)) {
    const key = toKey(d);
    const active = habits.filter((h) => key >= h.createdAt);
    const done = active.filter((h) => h.checkIns.includes(key)).length;
    out.push({
      key,
      label: d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
      pct: active.length === 0 ? 0 : Math.round((done / active.length) * 100),
      done,
      total: active.length,
    });
  }
  return out;
}

/* ------------------------------------------------------------------ */
/* Analytics                                                           */
/* ------------------------------------------------------------------ */

export interface HabitRate {
  habit: Habit;
  rate: number; // 0–1 over the window
  days: number; // scheduled days in the window
}

/** Per-habit completion rate over the last `windowDays` days. */
export function perHabitRates(habits: Habit[], windowDays: number, today: string): HabitRate[] {
  const from = toKey(addDays(parseKey(today), -(windowDays - 1)));
  return habits.map((h) => {
    const start = from < h.createdAt ? h.createdAt : from;
    let days = 0;
    for (let d = parseKey(start); d <= parseKey(today); d = addDays(d, 1)) days += 1;
    return { habit: h, rate: completionRate(h, start, today), days };
  });
}

/** Average completion % by weekday (0 = Sun) over the last `days` days. */
export function weekdayAverages(habits: Habit[], days: number, today: string): { day: number; pct: number }[] {
  const series = dailySeries(habits, days, today);
  const sums = new Map<number, { total: number; n: number }>();
  for (const p of series) {
    const wd = parseKey(p.key).getDay();
    const cur = sums.get(wd) ?? { total: 0, n: 0 };
    cur.total += p.pct;
    cur.n += 1;
    sums.set(wd, cur);
  }
  return Array.from(sums.entries())
    .map(([day, s]) => ({ day, pct: Math.round(s.total / s.n) }))
    .sort((a, b) => a.day - b.day);
}

/** Best weekday by average completion, or null when there is no data. */
export function bestWeekday(habits: Habit[], days: number, today: string): { name: string; pct: number } | null {
  const avgs = weekdayAverages(habits, days, today);
  if (avgs.length === 0) return null;
  const best = avgs.reduce((a, b) => (b.pct > a.pct ? b : a));
  return { name: DAY_LABELS[best.day], pct: best.pct };
}

/** Short insight lines computed from the real recorded data. */
export function insights(habits: Habit[], today: string): string[] {
  const lines: string[] = [];
  if (habits.length === 0) return lines;

  const rates = perHabitRates(habits, 30, today).filter((r) => r.days >= 3);
  if (rates.length > 0) {
    const top = rates.reduce((a, b) => (b.rate > a.rate ? b : a));
    lines.push(
      `Most consistent: ${top.habit.name} — ${Math.round(top.rate * 100)}% over the last 30 days.`,
    );
  }

  const best = bestWeekday(habits, 30, today);
  if (best) {
    lines.push(`Your best day is ${best.name} — you average ${best.pct}% then.`);
  }

  const streaks = habits.map((h) => ({ h, s: computeStreaks(h, today) }));
  const longest = streaks.reduce((a, b) => (b.s.current > a.s.current ? b : a));
  if (longest.s.current > 0) {
    lines.push(`Longest current streak: ${longest.h.name} at ${longest.s.current} day${longest.s.current === 1 ? '' : 's'}.`);
  }

  return lines;
}
