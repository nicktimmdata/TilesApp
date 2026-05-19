import { recurrenceBuild, type RecurrenceForm } from '../recurrenceBuild';

describe('recurrenceBuild', () => {
  const stubId = (): string => 'rule-stub';

  test('daily w/ one specific slot', () => {
    const form: RecurrenceForm = {
      kind: 'daily',
      slots: [{ kind: 'specific', hhmm: '07:00' }],
    };
    expect(recurrenceBuild(form, stubId)).toEqual([
      { id: 'rule-stub', freq: 'daily', interval: 1, slots: [{ kind: 'specific', hhmm: '07:00' }] },
    ]);
  });

  test('daily 3x w/ multi-slot', () => {
    const form: RecurrenceForm = {
      kind: 'daily',
      slots: [
        { kind: 'specific', hhmm: '08:00' },
        { kind: 'specific', hhmm: '14:00' },
        { kind: 'specific', hhmm: '20:00' },
      ],
    };
    expect(recurrenceBuild(form, stubId)).toEqual([
      { id: 'rule-stub', freq: 'daily', interval: 1, slots: [
        { kind: 'specific', hhmm: '08:00' },
        { kind: 'specific', hhmm: '14:00' },
        { kind: 'specific', hhmm: '20:00' },
      ]},
    ]);
  });

  test('weekly w/ byday', () => {
    const form: RecurrenceForm = {
      kind: 'weekly',
      byday: ['MO', 'WE', 'FR'],
      slots: [{ kind: 'specific', hhmm: '06:30' }],
    };
    expect(recurrenceBuild(form, stubId)).toEqual([
      { id: 'rule-stub', freq: 'weekly', interval: 1, byday: ['MO', 'WE', 'FR'], slots: [{ kind: 'specific', hhmm: '06:30' }] },
    ]);
  });

  test('monthly DoM', () => {
    const form: RecurrenceForm = {
      kind: 'monthly',
      bymonthday: [15],
      slots: [{ kind: 'anytime' }],
    };
    expect(recurrenceBuild(form, stubId)).toEqual([
      { id: 'rule-stub', freq: 'monthly', interval: 1, bymonthday: [15], slots: [{ kind: 'anytime' }] },
    ]);
  });

  test('monthly DoW (2nd Friday)', () => {
    const form: RecurrenceForm = {
      kind: 'monthly',
      byday: ['2FR'],
      slots: [{ kind: 'specific', hhmm: '10:00' }],
    };
    expect(recurrenceBuild(form, stubId)).toEqual([
      { id: 'rule-stub', freq: 'monthly', interval: 1, byday: ['2FR'], slots: [{ kind: 'specific', hhmm: '10:00' }] },
    ]);
  });

  test('custom every-3-weeks w/ ends-after', () => {
    const form: RecurrenceForm = {
      kind: 'custom',
      interval: 3,
      period: 'weeks',
      byday: ['MO', 'TH'],
      slots: [{ kind: 'specific', hhmm: '09:00' }],
      ends: { kind: 'after', count: 10 },
    };
    expect(recurrenceBuild(form, stubId)).toEqual([
      { id: 'rule-stub', freq: 'custom', interval: 3, byday: ['MO', 'TH'], slots: [{ kind: 'specific', hhmm: '09:00' }], count: 10 },
    ]);
  });

  test('empty slots allowed (no specific time)', () => {
    const form: RecurrenceForm = { kind: 'daily', slots: [] };
    expect(recurrenceBuild(form, stubId)).toEqual([
      { id: 'rule-stub', freq: 'daily', interval: 1, slots: [] },
    ]);
  });
});
