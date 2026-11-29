import { describe, expect, it } from 'vitest';
import type { Habit } from './types';
import {
  bestWeekday,
  completionRate,
  computeStreaks,
  consistencyScore,
  correlationInsight,
  dailySeries,
  habitDailyValues,
  insights,
  median,
  monthlySummary,
  movingAverage,
  perHabitRates,
  perHabitStats,
  stdDev,
  weekdayAverages,
  weekOverWeek,
} from './analytics';

function habit(over: Partial<Habit> & { id: string; name: string }): Habit {
  return {
    color: '#E63946',
    icon: '💪',
    createdAt: '2026-11-01',
    checkIns: [],
    ...over,
  };
}

/* ------------------------------------------------------------------ */
/* Regression: existing behaviour must keep working                    */
/* ------------------------------------------------------------------ */

describe('computeStreaks', () => {
  it('counts a 3-day run ending yesterday as current 3', () => {
    const h = habit({ id: 'a', name: 'A', checkIns: ['2026-11-26', '2026-11-27', '2026-11-28'] });
    expect(computeStreaks(h, '2026-11-29')).toEqual({ current: 3, best: 3 });
  });

  it('a missed day breaks the streak', () => {
    const h = habit({
      id: 'a',
      name: 'A',
      checkIns: ['2026-11-26', '2026-11-27', '2026-11-29'],
    });
    expect(computeStreaks(h, '2026-11-29')).toEqual({ current: 1, best: 2 });
  });

  it('today not done yet neither counts nor breaks the streak', () => {
    const h = habit({ id: 'a', name: 'A', checkIns: ['2026-11-27', '2026-11-28'] });
    expect(computeStreaks(h, '2026-11-29')).toEqual({ current: 2, best: 2 });
  });
});

describe('completionRate', () => {
  it('is 2 of 4 days done', () => {
    const h = habit({
      id: 'a',
      name: 'A',
      createdAt: '2026-11-26',
      checkIns: ['2026-11-26', '2026-11-28'],
    });
    expect(completionRate(h, '2026-11-26', '2026-11-29')).toBe(0.5);
  });

  it('is 0 when no days are in range', () => {
    const h = habit({ id: 'a', name: 'A', createdAt: '2026-11-29', checkIns: [] });
    expect(completionRate(h, '2026-11-29', '2026-11-28')).toBe(0);
  });
});

describe('dailySeries', () => {
  it('leaves out days before the first habit existed', () => {
    const h = habit({ id: 'a', name: 'A', createdAt: '2026-11-28', checkIns: ['2026-11-28'] });
    const series = dailySeries([h], 14, '2026-11-29');
    expect(series.map((p) => p.key)).toEqual(['2026-11-28', '2026-11-29']);
    expect(series[0].pct).toBe(100);
    expect(series[1].pct).toBe(0);
  });
});

describe('perHabitRates', () => {
  it('counts only scheduled days in the window', () => {
    const h = habit({ id: 'a', name: 'A', createdAt: '2026-11-28', checkIns: ['2026-11-28'] });
    const [r] = perHabitRates([h], 30, '2026-11-29');
    expect(r.days).toBe(2);
    expect(r.rate).toBe(0.5);
  });
});

describe('weekdayAverages', () => {
  it('averages the daily series by weekday', () => {
    // 2026-11-28 is a Saturday, 2026-11-29 a Sunday.
    const h = habit({ id: 'a', name: 'A', createdAt: '2026-11-28', checkIns: ['2026-11-28'] });
    expect(weekdayAverages([h], 7, '2026-11-29')).toEqual([
      { day: 0, pct: 0 },
      { day: 6, pct: 100 },
    ]);
  });
});

describe('bestWeekday', () => {
  it('returns null with no data', () => {
    expect(bestWeekday([], 30, '2026-11-29')).toBeNull();
  });
});

describe('insights', () => {
  it('returns no lines with no habits', () => {
    expect(insights([], '2026-11-29')).toEqual([]);
  });
});

/* ------------------------------------------------------------------ */
/* NEW v2: moving average                                              */
/* ------------------------------------------------------------------ */

describe('movingAverage', () => {
  it('averages a trailing window and leaves the first window-1 points empty', () => {
    expect(movingAverage([10, 20, 30, 40], 2)).toEqual([null, 15, 25, 35]);
  });

  it('returns all null when the window is longer than the series', () => {
    expect(movingAverage([10, 20], 3)).toEqual([null, null]);
  });

  it('a window of 1 returns the values unchanged', () => {
    expect(movingAverage([10, 20, 30], 1)).toEqual([10, 20, 30]);
  });

  it('returns an empty array for an empty series', () => {
    expect(movingAverage([], 7)).toEqual([]);
  });

  it('rounds to one decimal place', () => {
    expect(movingAverage([0, 100, 100], 3)).toEqual([null, null, 66.7]);
  });
});

/* ------------------------------------------------------------------ */
/* NEW v2: median and standard deviation                               */
/* ------------------------------------------------------------------ */

describe('median', () => {
  it('is the middle value of an odd list', () => {
    expect(median([1, 3, 2])).toBe(2);
  });

  it('averages the two middle values of an even list', () => {
    expect(median([1, 2, 3, 4])).toBe(2.5);
  });

  it('is 0 with no values', () => {
    expect(median([])).toBe(0);
  });
});

describe('stdDev', () => {
  it('is 0 when every value is the same', () => {
    expect(stdDev([100, 100, 100])).toBe(0);
  });

  it('is 50 for a half-done binary set', () => {
    expect(stdDev([0, 100])).toBe(50);
  });

  it('is 0 with no values', () => {
    expect(stdDev([])).toBe(0);
  });
});

/* ------------------------------------------------------------------ */
/* NEW v2: per-habit daily values and stats                            */
/* ------------------------------------------------------------------ */

describe('habitDailyValues', () => {
  it('returns 0 or 100 per scheduled day, oldest first', () => {
    const h = habit({
      id: 'a',
      name: 'A',
      createdAt: '2026-11-20',
      checkIns: ['2026-11-21', '2026-11-23'],
    });
    expect(habitDailyValues(h, 5, '2026-11-24')).toEqual([0, 100, 0, 100, 0]);
  });

  it('starts at the habit creation date, not the window start', () => {
    const h = habit({ id: 'a', name: 'A', createdAt: '2026-11-23', checkIns: ['2026-11-23'] });
    expect(habitDailyValues(h, 5, '2026-11-24')).toEqual([100, 0]);
  });
});

describe('perHabitStats', () => {
  it('computes mean, median, std dev, rate, streaks and consistency for one habit', () => {
    const h = habit({
      id: 'a',
      name: 'A',
      createdAt: '2026-11-26',
      checkIns: ['2026-11-26', '2026-11-27', '2026-11-28'],
    });
    const [s] = perHabitStats([h], 4, '2026-11-29');
    expect(s.habit.id).toBe('a');
    expect(s.days).toBe(4);
    expect(s.mean).toBe(75);
    expect(s.median).toBe(100);
    expect(s.stdDev).toBeCloseTo(43.3, 1);
    expect(s.rate).toBe(0.75);
    expect(s.current).toBe(3);
    expect(s.best).toBe(3);
    expect(s.consistency).toBe(43);
  });
});

/* ------------------------------------------------------------------ */
/* NEW v2: consistency score                                           */
/* ------------------------------------------------------------------ */

describe('consistencyScore', () => {
  it('is 100 for a perfect run', () => {
    expect(consistencyScore([100, 100, 100])).toBe(100);
  });

  it('is 0 when nothing was ever done', () => {
    expect(consistencyScore([0, 0, 0])).toBe(0);
  });

  it('penalises a half-done alternating habit: 50% mean, 50 std dev -> 25', () => {
    expect(consistencyScore([100, 0, 100, 0])).toBe(25);
  });

  it('is 0 with no values', () => {
    expect(consistencyScore([])).toBe(0);
  });
});

/* ------------------------------------------------------------------ */
/* NEW v2: week over week                                              */
/* ------------------------------------------------------------------ */

describe('weekOverWeek', () => {
  const base = { id: 'a', name: 'A', createdAt: '2026-11-16' };

  it('reports a decline when this week is worse than last week', () => {
    const h = habit({
      ...base,
      checkIns: [
        '2026-11-16',
        '2026-11-17',
        '2026-11-18',
        '2026-11-19',
        '2026-11-20',
        '2026-11-21',
        '2026-11-22',
        '2026-11-23',
        '2026-11-25',
        '2026-11-27',
      ],
    });
    expect(weekOverWeek([h], '2026-11-29')).toEqual({
      thisWeek: 43,
      lastWeek: 100,
      delta: -57,
      trend: 'declining',
    });
  });

  it('reports steady when the change is within 5 points', () => {
    const h = habit({
      ...base,
      checkIns: [
        '2026-11-16',
        '2026-11-17',
        '2026-11-18',
        '2026-11-19',
        '2026-11-20',
        '2026-11-21',
        '2026-11-23',
        '2026-11-24',
        '2026-11-25',
        '2026-11-26',
        '2026-11-27',
        '2026-11-28',
      ],
    });
    const r = weekOverWeek([h], '2026-11-29');
    expect(r.thisWeek).toBe(86);
    expect(r.lastWeek).toBe(86);
    expect(r.delta).toBe(0);
    expect(r.trend).toBe('steady');
  });

  it('reports steady with no data at all', () => {
    expect(weekOverWeek([], '2026-11-29')).toEqual({
      thisWeek: 0,
      lastWeek: 0,
      delta: 0,
      trend: 'steady',
    });
  });
});

/* ------------------------------------------------------------------ */
/* NEW v2: monthly summary                                             */
/* ------------------------------------------------------------------ */

describe('monthlySummary', () => {
  it('groups daily completion by calendar month with the best month first in data order', () => {
    const doneOct: string[] = [];
    for (let d = 15; d <= 31; d++) doneOct.push(`2026-10-${String(d).padStart(2, '0')}`);
    const doneNov: string[] = [];
    for (let d = 1; d <= 10; d++) doneNov.push(`2026-11-${String(d).padStart(2, '0')}`);
    const h = habit({
      id: 'a',
      name: 'A',
      createdAt: '2026-10-15',
      checkIns: [...doneOct, ...doneNov],
    });
    expect(monthlySummary([h], '2026-11-29')).toEqual([
      { key: '2026-10', label: 'Oct 2026', pct: 100, days: 17 },
      { key: '2026-11', label: 'Nov 2026', pct: 34, days: 29 },
    ]);
  });

  it('returns an empty list with no habits', () => {
    expect(monthlySummary([], '2026-11-29')).toEqual([]);
  });
});

/* ------------------------------------------------------------------ */
/* NEW v2: correlation insight                                         */
/* ------------------------------------------------------------------ */

describe('correlationInsight', () => {
  it('names the habit whose done-days come with the highest overall completion', () => {
    const doneA: string[] = [];
    for (let d = 31; d <= 31; d++) doneA.push(`2026-10-${d}`);
    for (let d = 1; d <= 9; d++) doneA.push(`2026-11-${String(d).padStart(2, '0')}`);
    const a = habit({ id: 'a', name: 'Morning workout', createdAt: '2026-10-30', checkIns: doneA });
    const b = habit({
      id: 'b',
      name: 'Read 20 pages',
      createdAt: '2026-10-30',
      checkIns: [...doneA],
    });
    expect(correlationInsight([a, b], '2026-11-29')).toBe(
      'On days you do Morning workout, your overall completion averages 100% vs 0% when you skip it — correlation, not proof it causes it.',
    );
  });

  it('returns null with only one habit', () => {
    const h = habit({ id: 'a', name: 'A', createdAt: '2026-11-01', checkIns: ['2026-11-28'] });
    expect(correlationInsight([h], '2026-11-29')).toBeNull();
  });

  it('returns null when there are no skip-days to compare against', () => {
    const a = habit({
      id: 'a',
      name: 'A',
      createdAt: '2026-11-28',
      checkIns: ['2026-11-28', '2026-11-29'],
    });
    const b = habit({
      id: 'b',
      name: 'B',
      createdAt: '2026-11-28',
      checkIns: ['2026-11-28', '2026-11-29'],
    });
    expect(correlationInsight([a, b], '2026-11-29')).toBeNull();
  });
});
