import { describe, expect, it } from 'vitest';
import type { Habit } from './types';
import { buildCsv, exampleHabits, isValidHabit, parseImport } from './storage';
import { todayKey } from './dates';
import { addDays, toKey } from './dates';

function habit(over: Partial<Habit> & { id: string; name: string }): Habit {
  return {
    color: '#E63946',
    icon: '💪',
    createdAt: '2026-11-01',
    checkIns: [],
    ...over,
  };
}

describe('parseImport', () => {
  it('accepts a backup object with a habits array', () => {
    const h = habit({ id: 'a', name: 'A' });
    expect(parseImport(JSON.stringify({ version: 1, habits: [h] }))).toEqual({ habits: [h] });
  });

  it('accepts a bare habits array', () => {
    const h = habit({ id: 'a', name: 'A' });
    expect(parseImport(JSON.stringify([h]))).toEqual({ habits: [h] });
  });

  it('rejects text that is not JSON', () => {
    expect(parseImport('not json')).toEqual({
      error: 'Could not read that file — it is not valid JSON.',
    });
  });

  it('rejects a file with no valid habits', () => {
    expect(parseImport(JSON.stringify({ habits: [{ nope: true }] }))).toEqual({
      error: 'No valid habits found in that file.',
    });
  });
});

describe('isValidHabit', () => {
  it('rejects a habit missing checkIns', () => {
    expect(
      isValidHabit({ id: 'a', name: 'A', color: 'red', icon: 'x', createdAt: '2026-11-01' }),
    ).toBe(false);
  });

  it('accepts a complete habit', () => {
    expect(isValidHabit(habit({ id: 'a', name: 'A' }))).toBe(true);
  });
});

describe('exampleHabits', () => {
  it('ships 3 habits created 7 days ago with 2 sample check-ins', () => {
    const examples = exampleHabits();
    expect(examples).toHaveLength(3);
    const expectedCreated = toKey(addDays(new Date(), -7));
    for (const h of examples) {
      expect(h.createdAt).toBe(expectedCreated);
      expect(h.checkIns).toHaveLength(2);
    }
    expect(examples.map((h) => h.name)).toEqual([
      'Morning workout',
      'Read 20 pages',
      'Drink 2L water',
    ]);
  });
});

describe('buildCsv', () => {
  it('emits one row per habit per scheduled day, done as 1 or 0', () => {
    const a = habit({
      id: 'a',
      name: 'Morning workout',
      createdAt: '2026-11-27',
      checkIns: ['2026-11-27'],
    });
    const b = habit({ id: 'b', name: 'Read 20 pages', createdAt: '2026-11-28', checkIns: [] });
    expect(buildCsv([a, b], '2026-11-29')).toBe(
      [
        'date,habit,done',
        '2026-11-27,Morning workout,1',
        '2026-11-28,Morning workout,0',
        '2026-11-29,Morning workout,0',
        '2026-11-28,Read 20 pages,0',
        '2026-11-29,Read 20 pages,0',
        '',
      ].join('\n'),
    );
  });

  it('quotes habit names that contain a comma', () => {
    const a = habit({ id: 'a', name: 'Read, then rest', createdAt: '2026-11-29', checkIns: [] });
    expect(buildCsv([a], '2026-11-29')).toBe('date,habit,done\n2026-11-29,"Read, then rest",0\n');
  });

  it('returns only the header when there are no habits', () => {
    expect(buildCsv([], '2026-11-29')).toBe('date,habit,done\n');
  });

  it('uses today as the default end date', () => {
    const a = habit({ id: 'a', name: 'A', createdAt: todayKey(), checkIns: [] });
    const csv = buildCsv([a]);
    expect(csv.startsWith('date,habit,done\n')).toBe(true);
    expect(csv).toContain(`${todayKey()},A,0`);
  });
});
