import { generateOccurrences, type RuleFragment } from '../../lib/generateOccurrences';

describe('generateOccurrences', () => {
  test('daily freq produces one entry per day × slot in range', () => {
    const rules: RuleFragment[] = [{ id: 'r1', freq: 'daily' }];
    const slots = ['07:00', '20:00'];
    const got = generateOccurrences(rules, slots, {
      start: '2026-05-17',
      end: '2026-05-19',
    });
    expect(got).toEqual([
      { rule_id: 'r1', original_slot: '2026-05-17T07:00:00.000Z' },
      { rule_id: 'r1', original_slot: '2026-05-17T20:00:00.000Z' },
      { rule_id: 'r1', original_slot: '2026-05-18T07:00:00.000Z' },
      { rule_id: 'r1', original_slot: '2026-05-18T20:00:00.000Z' },
      { rule_id: 'r1', original_slot: '2026-05-19T07:00:00.000Z' },
      { rule_id: 'r1', original_slot: '2026-05-19T20:00:00.000Z' },
    ]);
  });

  test('weekly freq produces one entry per 7-day step from start', () => {
    const rules: RuleFragment[] = [{ id: 'r1', freq: 'weekly' }];
    const slots = ['09:00'];
    const got = generateOccurrences(rules, slots, {
      start: '2026-05-17',
      end: '2026-06-07',
    });
    expect(got).toEqual([
      { rule_id: 'r1', original_slot: '2026-05-17T09:00:00.000Z' },
      { rule_id: 'r1', original_slot: '2026-05-24T09:00:00.000Z' },
      { rule_id: 'r1', original_slot: '2026-05-31T09:00:00.000Z' },
      { rule_id: 'r1', original_slot: '2026-06-07T09:00:00.000Z' },
    ]);
  });

  test('multiple rules combine output (one fragment per rule per slot)', () => {
    const rules: RuleFragment[] = [
      { id: 'r-daily', freq: 'daily' },
      { id: 'r-weekly', freq: 'weekly' },
    ];
    const slots = ['12:00'];
    const got = generateOccurrences(rules, slots, {
      start: '2026-05-17',
      end: '2026-05-18',
    });
    expect(got).toEqual(
      expect.arrayContaining([
        { rule_id: 'r-daily', original_slot: '2026-05-17T12:00:00.000Z' },
        { rule_id: 'r-daily', original_slot: '2026-05-18T12:00:00.000Z' },
        { rule_id: 'r-weekly', original_slot: '2026-05-17T12:00:00.000Z' },
      ])
    );
    expect(got).toHaveLength(3);
  });

  test('empty rules produces empty array', () => {
    expect(generateOccurrences([], ['07:00'], { start: '2026-05-17', end: '2026-05-19' })).toEqual([]);
  });

  test('empty slots produces empty array', () => {
    const rules: RuleFragment[] = [{ id: 'r1', freq: 'daily' }];
    expect(generateOccurrences(rules, [], { start: '2026-05-17', end: '2026-05-19' })).toEqual([]);
  });

  test('unknown freq is skipped silently (monthly/custom deferred)', () => {
    const rules: RuleFragment[] = [
      { id: 'r1', freq: 'monthly' as 'daily' },
      { id: 'r2', freq: 'daily' },
    ];
    const got = generateOccurrences(rules, ['08:00'], {
      start: '2026-05-17',
      end: '2026-05-18',
    });
    expect(got).toEqual([
      { rule_id: 'r2', original_slot: '2026-05-17T08:00:00.000Z' },
      { rule_id: 'r2', original_slot: '2026-05-18T08:00:00.000Z' },
    ]);
  });

  test('range with start === end produces single-day output', () => {
    const rules: RuleFragment[] = [{ id: 'r1', freq: 'daily' }];
    const got = generateOccurrences(rules, ['07:00'], {
      start: '2026-05-17',
      end: '2026-05-17',
    });
    expect(got).toEqual([{ rule_id: 'r1', original_slot: '2026-05-17T07:00:00.000Z' }]);
  });
});
