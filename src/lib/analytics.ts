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
export function weekdayAverages(
  habits: Habit[],
  days: number,
  today: string,
): { day: number; pct: number }[] {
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
export function bestWeekday(
  habits: Habit[],
  days: number,
  today: string,
): { name: string; pct: number } | null {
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
    lines.push(
      `Longest current streak: ${longest.h.name} at ${longest.s.current} day${longest.s.current === 1 ? '' : 's'}.`,
    );
  }

  return lines;
}

/* ------------------------------------------------------------------ */
/* v2 — descriptive statistics                                         */
/* ------------------------------------------------------------------ */

/**
 * Trailing moving average over `values`. The first window-1 points are
 * null — there is not enough history yet to average, and inventing a
 * shorter average would mislead. Rounded to one decimal place.
 */
export function movingAverage(values: number[], window: number): (number | null)[] {
  if (window < 1) throw new Error('window must be at least 1');
  return values.map((_, i) => {
    if (i + 1 < window) return null;
    const slice = values.slice(i + 1 - window, i + 1);
    const avg = slice.reduce((s, v) => s + v, 0) / slice.length;
    return Math.round(avg * 10) / 10;
  });
}

/** Middle value (average of the two middles for even counts); 0 when empty. */
export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 === 1 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/** Population standard deviation; 0 when empty. */
export function stdDev(values: number[]): number {
  if (values.length === 0) return 0;
  const mean = values.reduce((s, v) => s + v, 0) / values.length;
  const variance = values.reduce((s, v) => s + (v - mean) ** 2, 0) / values.length;
  return Math.sqrt(variance);
}

/** 0 or 100 per scheduled day over the last `windowDays` days, oldest first. */
export function habitDailyValues(habit: Habit, windowDays: number, today: string): number[] {
  const from = toKey(addDays(parseKey(today), -(windowDays - 1)));
  const start = from < habit.createdAt ? habit.createdAt : from;
  const done = new Set(habit.checkIns);
  const out: number[] = [];
  for (let d = parseKey(start); d <= parseKey(today); d = addDays(d, 1)) {
    out.push(done.has(toKey(d)) ? 100 : 0);
  }
  return out;
}

/**
 * Consistency score, 0–100. mean = average daily completion (0–100),
 * sd = standard deviation of daily completion.
 * Score = mean × (1 − sd ÷ 100): a habit done every day scores 100, a
 * habit done on half the days scores 25 — the spread itself costs
 * points, so steady beats streaky at the same completion rate.
 */
export function consistencyScore(values: number[]): number {
  if (values.length === 0) return 0;
  const mean = values.reduce((s, v) => s + v, 0) / values.length;
  return Math.round(mean * (1 - stdDev(values) / 100));
}

export interface HabitStats {
  habit: Habit;
  mean: number; // average daily completion, 0–100
  median: number;
  stdDev: number;
  rate: number; // 0–1
  days: number; // scheduled days in the window
  current: number;
  best: number;
  consistency: number; // 0–100
}

/** Mean, median, std dev, rate, streaks and consistency per habit. */
export function perHabitStats(habits: Habit[], windowDays: number, today: string): HabitStats[] {
  return habits.map((h) => {
    const values = habitDailyValues(h, windowDays, today);
    const mean = values.length === 0 ? 0 : values.reduce((s, v) => s + v, 0) / values.length;
    const streaks = computeStreaks(h, today);
    return {
      habit: h,
      mean,
      median: median(values),
      stdDev: stdDev(values),
      rate: mean / 100,
      days: values.length,
      current: streaks.current,
      best: streaks.best,
      consistency: consistencyScore(values),
    };
  });
}

export interface WeekComparison {
  thisWeek: number; // average daily completion %, last 7 days
  lastWeek: number; // average daily completion %, the 7 days before
  delta: number; // thisWeek - lastWeek, in points
  trend: 'improving' | 'declining' | 'steady';
}

/**
 * This week vs last week. A move of more than 5 points counts as a
 * real change; anything smaller is steady — daily noise, not a trend.
 */
export function weekOverWeek(habits: Habit[], today: string): WeekComparison {
  const series = dailySeries(habits, 14, today);
  const cutoff = toKey(addDays(parseKey(today), -7));
  const avg = (pts: DayPoint[]) =>
    pts.length === 0 ? 0 : Math.round(pts.reduce((s, p) => s + p.pct, 0) / pts.length);
  const lastWeek = avg(series.filter((p) => p.key <= cutoff));
  const thisWeek = avg(series.filter((p) => p.key > cutoff));
  const delta = thisWeek - lastWeek;
  const trend = delta > 5 ? 'improving' : delta < -5 ? 'declining' : 'steady';
  return { thisWeek, lastWeek, delta, trend };
}

export interface MonthSummary {
  key: string; // YYYY-MM
  label: string; // "Oct 2026"
  pct: number; // average daily completion % that month
  days: number; // days with at least one habit scheduled
}

const SHORT_MONTHS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
];

/** Average daily completion per calendar month, oldest first. */
export function monthlySummary(habits: Habit[], today: string): MonthSummary[] {
  if (habits.length === 0) return [];
  const earliest = habits.reduce((min, h) => (h.createdAt < min ? h.createdAt : min), today);
  const spanDays =
    Math.round((parseKey(today).getTime() - parseKey(earliest).getTime()) / 86400000) + 1;
  const series = dailySeries(habits, spanDays, today);
  const byMonth = new Map<string, DayPoint[]>();
  for (const p of series) {
    const key = p.key.slice(0, 7);
    const arr = byMonth.get(key) ?? [];
    arr.push(p);
    byMonth.set(key, arr);
  }
  return [...byMonth.entries()]
    .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
    .map(([key, pts]) => {
      const year = Number(key.slice(0, 4));
      const month = Number(key.slice(5, 7)) - 1;
      return {
        key,
        label: `${SHORT_MONTHS[month]} ${year}`,
        pct: Math.round(pts.reduce((s, p) => s + p.pct, 0) / pts.length),
        days: pts.length,
      };
    });
}

/**
 * Which habit, when done, most often comes with high-completion days.
 * Compares the average overall completion on days the habit was done vs
 * days it was skipped (last 30 days). Needs at least 2 habits and at
 * least 3 days on each side, and a gap of 10+ points — otherwise there
 * is no signal worth reporting. This is correlation, not causation:
 * doing the habit does not prove it caused the good day.
 */
export function correlationInsight(habits: Habit[], today: string, windowDays = 30): string | null {
  if (habits.length < 2) return null;
  const series = dailySeries(habits, windowDays, today);
  const byKey = new Map(series.map((p) => [p.key, p.pct]));
  const from = toKey(addDays(parseKey(today), -(windowDays - 1)));

  let best: { habit: Habit; gap: number; donePct: number; skipPct: number } | null = null;
  for (const h of habits) {
    const start = from < h.createdAt ? h.createdAt : from;
    const done = new Set(h.checkIns);
    const doneDays: number[] = [];
    const skipDays: number[] = [];
    for (let d = parseKey(start); d <= parseKey(today); d = addDays(d, 1)) {
      const key = toKey(d);
      const pct = byKey.get(key);
      if (pct === undefined) continue;
      if (done.has(key)) doneDays.push(pct);
      else skipDays.push(pct);
    }
    if (doneDays.length < 3 || skipDays.length < 3) continue;
    const avg = (xs: number[]) => Math.round(xs.reduce((s, v) => s + v, 0) / xs.length);
    const donePct = avg(doneDays);
    const skipPct = avg(skipDays);
    const gap = donePct - skipPct;
    if (!best || gap > best.gap) best = { habit: h, gap, donePct, skipPct };
  }
  if (!best || best.gap < 10) return null;
  return `On days you do ${best.habit.name}, your overall completion averages ${best.donePct}% vs ${best.skipPct}% when you skip it — correlation, not proof it causes it.`;
}
