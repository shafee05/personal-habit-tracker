import { describe, expect, it } from 'vitest';
import { addDays, daysInMonth, monthName, parseKey, startOfWeek, toKey } from './dates';

describe('toKey and parseKey', () => {
  it('round-trips a date', () => {
    expect(parseKey(toKey(new Date(2026, 10, 29)))).toEqual(new Date(2026, 10, 29));
  });

  it('zero-pads month and day', () => {
    expect(toKey(new Date(2026, 0, 5))).toBe('2026-01-05');
  });
});

describe('addDays', () => {
  it('crosses a month boundary', () => {
    expect(toKey(addDays(new Date(2026, 10, 29), 2))).toBe('2026-12-01');
  });

  it('goes backwards', () => {
    expect(toKey(addDays(new Date(2026, 0, 1), -1))).toBe('2025-12-31');
  });
});

describe('startOfWeek', () => {
  it('returns the Monday of the week', () => {
    // 2026-11-29 is a Sunday; its week started Monday 2026-11-23.
    expect(toKey(startOfWeek(new Date(2026, 10, 29)))).toBe('2026-11-23');
  });

  it('returns the same day when it is already Monday', () => {
    expect(toKey(startOfWeek(new Date(2026, 10, 23)))).toBe('2026-11-23');
  });
});

describe('monthName and daysInMonth', () => {
  it('names November 2026', () => {
    expect(monthName(2026, 10)).toBe('November 2026');
  });

  it('knows February 2026 has 28 days', () => {
    expect(daysInMonth(2026, 1)).toBe(28);
  });
});
