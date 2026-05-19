import { quickPickResolve, type QuickPickToken } from '../quickPickResolve';

describe('quickPickResolve', () => {
  const now = new Date('2026-05-19T14:00:00.000Z');

  test('in15 = now + 15 min', () => {
    expect(quickPickResolve('in15', now)).toBe('2026-05-19T14:15:00.000Z');
  });
  test('in1h = now + 1 hour', () => {
    expect(quickPickResolve('in1h', now)).toBe('2026-05-19T15:00:00.000Z');
  });
  test('tonight = today 20:00 local UTC', () => {
    expect(quickPickResolve('tonight', now)).toBe('2026-05-19T20:00:00.000Z');
  });
  test('tomorrow = +1 day 09:00 UTC', () => {
    expect(quickPickResolve('tomorrow', now)).toBe('2026-05-20T09:00:00.000Z');
  });
  test('today = today 23:59 UTC (end-of-day deadline)', () => {
    expect(quickPickResolve('today', now)).toBe('2026-05-19T23:59:00.000Z');
  });
  test('this-week = Sunday 23:59 (Tue → next Sun)', () => {
    expect(quickPickResolve('this-week', now)).toBe('2026-05-24T23:59:00.000Z');
  });
});
