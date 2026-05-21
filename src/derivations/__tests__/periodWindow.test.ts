import { windowBounds, previousPeriodStart, periodStartsBetween } from '../lib/periodWindow';

describe('windowBounds', () => {
  test('day — UTC calendar day', () => {
    expect(windowBounds('2026-05-20T15:30:00.000Z', 'day')).toEqual({
      start: '2026-05-20T00:00:00.000Z',
      end:   '2026-05-20T23:59:59.999Z',
    });
  });

  test('week — Monday → Sunday (Sun=0..Sat=6 fix)', () => {
    // Sunday 2026-05-24: offset = (0+6)%7 = 6 → Monday 2026-05-18
    expect(windowBounds('2026-05-24T12:00:00.000Z', 'week')).toEqual({
      start: '2026-05-18T00:00:00.000Z',
      end:   '2026-05-24T23:59:59.999Z',
    });
    // Monday 2026-05-18: offset = (1+6)%7 = 0 → Monday is self
    expect(windowBounds('2026-05-18T12:00:00.000Z', 'week')).toEqual({
      start: '2026-05-18T00:00:00.000Z',
      end:   '2026-05-24T23:59:59.999Z',
    });
  });

  test('month — UTC calendar month', () => {
    expect(windowBounds('2026-05-20T15:30:00.000Z', 'month')).toEqual({
      start: '2026-05-01T00:00:00.000Z',
      end:   '2026-05-31T23:59:59.999Z',
    });
  });
});

describe('previousPeriodStart', () => {
  test('day → previous calendar day start', () => {
    expect(previousPeriodStart('2026-05-20T15:30:00.000Z', 'day')).toBe('2026-05-19T00:00:00.000Z');
  });

  test('week → previous Monday start', () => {
    expect(previousPeriodStart('2026-05-20T15:30:00.000Z', 'week')).toBe('2026-05-11T00:00:00.000Z');
  });

  test('month → previous month first-day start', () => {
    expect(previousPeriodStart('2026-05-20T15:30:00.000Z', 'month')).toBe('2026-04-01T00:00:00.000Z');
  });

  test('month edge: January → previous December', () => {
    expect(previousPeriodStart('2026-01-15T00:00:00.000Z', 'month')).toBe('2025-12-01T00:00:00.000Z');
  });
});

describe('periodStartsBetween', () => {
  test('day range — inclusive', () => {
    expect(periodStartsBetween('2026-05-18T00:00:00.000Z', '2026-05-20T23:59:59.999Z', 'day')).toEqual([
      '2026-05-18T00:00:00.000Z',
      '2026-05-19T00:00:00.000Z',
      '2026-05-20T00:00:00.000Z',
    ]);
  });

  test('week range — Monday starts only', () => {
    expect(periodStartsBetween('2026-05-04T00:00:00.000Z', '2026-05-24T23:59:59.999Z', 'week')).toEqual([
      '2026-05-04T00:00:00.000Z', // Mon
      '2026-05-11T00:00:00.000Z',
      '2026-05-18T00:00:00.000Z',
    ]);
  });
});
