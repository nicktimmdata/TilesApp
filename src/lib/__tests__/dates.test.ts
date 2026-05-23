import {
  localDayKey,
  localTodayKey,
  localDayStartIso,
  localDayEndIso,
  todayLocalMidnightISO,
} from '../dates';

// Jest pins TZ=UTC (jest.setup.js). All assertions assume local==UTC.

describe('localDayKey', () => {
  test('midday ISO → YYYY-MM-DD', () => {
    expect(localDayKey('2026-05-21T15:30:00.000Z')).toBe('2026-05-21');
  });

  test('midnight ISO → that day', () => {
    expect(localDayKey('2026-05-21T00:00:00.000Z')).toBe('2026-05-21');
  });

  test('end-of-day ISO → that day', () => {
    expect(localDayKey('2026-05-21T23:59:59.999Z')).toBe('2026-05-21');
  });

  test('pads single-digit month/day', () => {
    expect(localDayKey('2026-01-05T12:00:00.000Z')).toBe('2026-01-05');
  });
});

describe('localDayStartIso', () => {
  test('returns ISO of local midnight', () => {
    expect(localDayStartIso('2026-05-21')).toBe('2026-05-21T00:00:00.000Z');
  });

  test('Jan 1 boundary', () => {
    expect(localDayStartIso('2026-01-01')).toBe('2026-01-01T00:00:00.000Z');
  });
});

describe('localDayEndIso', () => {
  test('returns ISO of local end-of-day', () => {
    expect(localDayEndIso('2026-05-21')).toBe('2026-05-21T23:59:59.999Z');
  });
});

describe('localTodayKey', () => {
  test('matches localDayKey(now)', () => {
    const before = new Date().toISOString();
    const today = localTodayKey();
    const after = new Date().toISOString();
    // Today should match the local day of at least `before` or `after`.
    const beforeKey = localDayKey(before);
    const afterKey = localDayKey(after);
    expect([beforeKey, afterKey]).toContain(today);
  });
});

describe('todayLocalMidnightISO', () => {
  test('returns ISO of local midnight of today', () => {
    const iso = todayLocalMidnightISO();
    // Slice safe in UTC TZ: matches today's date.
    expect(iso).toBe(`${localTodayKey()}T00:00:00.000Z`);
  });
});

describe('roundtrip', () => {
  test('localDayKey(localDayStartIso(k)) === k', () => {
    for (const k of ['2026-05-21', '2026-01-01', '2026-12-31', '2024-02-29']) {
      expect(localDayKey(localDayStartIso(k))).toBe(k);
    }
  });

  test('localDayKey(localDayEndIso(k)) === k', () => {
    for (const k of ['2026-05-21', '2026-01-01', '2026-12-31']) {
      expect(localDayKey(localDayEndIso(k))).toBe(k);
    }
  });
});
