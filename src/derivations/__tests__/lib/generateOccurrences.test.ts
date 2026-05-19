// src/derivations/__tests__/lib/generateOccurrences.test.ts
import { generateOccurrences, type RuleFragment } from '../../lib/generateOccurrences';

describe('generateOccurrences', () => {
  test('empty rules → empty output', () => {
    expect(generateOccurrences([], { start: '2026-05-19', end: '2026-05-21' })).toEqual([]);
  });

  test('daily rule w/ one specific slot, 3-day range → 3 occurrences', () => {
    const rules: RuleFragment[] = [
      { id: 'r1', freq: 'daily', slots: [{ kind: 'specific', hhmm: '08:00' }] },
    ];
    const result = generateOccurrences(rules, { start: '2026-05-19', end: '2026-05-21' });
    expect(result).toEqual([
      { rule_id: 'r1', original_slot: '2026-05-19T08:00:00.000Z' },
      { rule_id: 'r1', original_slot: '2026-05-20T08:00:00.000Z' },
      { rule_id: 'r1', original_slot: '2026-05-21T08:00:00.000Z' },
    ]);
  });

  test('daily rule w/ 3 specific slots → 3 per date', () => {
    const rules: RuleFragment[] = [
      { id: 'r1', freq: 'daily', slots: [
        { kind: 'specific', hhmm: '08:00' },
        { kind: 'specific', hhmm: '14:00' },
        { kind: 'specific', hhmm: '20:00' },
      ]},
    ];
    const result = generateOccurrences(rules, { start: '2026-05-19', end: '2026-05-19' });
    expect(result).toEqual([
      { rule_id: 'r1', original_slot: '2026-05-19T08:00:00.000Z' },
      { rule_id: 'r1', original_slot: '2026-05-19T14:00:00.000Z' },
      { rule_id: 'r1', original_slot: '2026-05-19T20:00:00.000Z' },
    ]);
  });

  test('anytime slot → NOT emitted (no timed occurrence)', () => {
    const rules: RuleFragment[] = [
      { id: 'r1', freq: 'daily', slots: [{ kind: 'anytime' }] },
    ];
    expect(generateOccurrences(rules, { start: '2026-05-19', end: '2026-05-21' })).toEqual([]);
  });

  test('mixed specific + anytime → only specific emitted', () => {
    const rules: RuleFragment[] = [
      { id: 'r1', freq: 'daily', slots: [
        { kind: 'specific', hhmm: '07:00' },
        { kind: 'anytime' },
      ]},
    ];
    expect(generateOccurrences(rules, { start: '2026-05-19', end: '2026-05-19' })).toEqual([
      { rule_id: 'r1', original_slot: '2026-05-19T07:00:00.000Z' },
    ]);
  });

  test('weekly rule emits every 7 days', () => {
    const rules: RuleFragment[] = [
      { id: 'r1', freq: 'weekly', slots: [{ kind: 'specific', hhmm: '09:00' }] },
    ];
    const result = generateOccurrences(rules, { start: '2026-05-19', end: '2026-06-02' });
    expect(result.map(r => r.original_slot)).toEqual([
      '2026-05-19T09:00:00.000Z',
      '2026-05-26T09:00:00.000Z',
      '2026-06-02T09:00:00.000Z',
    ]);
  });

  test('monthly + custom freq skipped (S6.8 Q1 lock — monthly deferred)', () => {
    const rules: RuleFragment[] = [
      { id: 'r-m', freq: 'monthly', slots: [{ kind: 'specific', hhmm: '10:00' }] },
      { id: 'r-c', freq: 'custom',  slots: [{ kind: 'specific', hhmm: '10:00' }] },
    ];
    expect(generateOccurrences(rules, { start: '2026-05-19', end: '2026-07-19' })).toEqual([]);
  });

  test('multi-rule overlap allowed (vitamin dual-dose case)', () => {
    const rules: RuleFragment[] = [
      { id: 'r1', freq: 'daily', slots: [{ kind: 'specific', hhmm: '07:00' }] },
      { id: 'r2', freq: 'daily', slots: [{ kind: 'specific', hhmm: '07:00' }] },
    ];
    const result = generateOccurrences(rules, { start: '2026-05-19', end: '2026-05-19' });
    expect(result).toEqual([
      { rule_id: 'r1', original_slot: '2026-05-19T07:00:00.000Z' },
      { rule_id: 'r2', original_slot: '2026-05-19T07:00:00.000Z' },
    ]);
  });
});
