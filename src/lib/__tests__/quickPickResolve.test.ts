import { quickPickResolve, type QuickPickToken } from '../quickPickResolve';

describe('quickPickResolve', () => {
  const now = new Date('2026-05-19T14:00:00.000Z');

  test('in15 = now + 15 min', () => {
    expect(quickPickResolve('in15', now)).toBe('2026-05-19T14:15:00.000Z');
  });
  test('in1h = now + 1 hour', () => {
    expect(quickPickResolve('in1h', now)).toBe('2026-05-19T15:00:00.000Z');
  });
  test('tonight = today 20:00 local', () => {
    const expected = (() => { const d = new Date(now); d.setHours(20, 0, 0, 0); return d.toISOString(); })();
    expect(quickPickResolve('tonight', now)).toBe(expected);
  });
  test('tomorrow = +1 day 09:00 local', () => {
    const expected = (() => { const d = new Date(now.getTime() + 86_400_000); d.setHours(9, 0, 0, 0); return d.toISOString(); })();
    expect(quickPickResolve('tomorrow', now)).toBe(expected);
  });
  test('today = today 23:59 local (end-of-day deadline)', () => {
    const expected = (() => { const d = new Date(now); d.setHours(23, 59, 0, 0); return d.toISOString(); })();
    expect(quickPickResolve('today', now)).toBe(expected);
  });
  test('this-week = Sunday 23:59 local (Tue → next Sun)', () => {
    const expected = (() => {
      const dow = now.getDay();
      const daysUntilSun = (7 - dow) % 7 || 7;
      const d = new Date(now.getTime() + daysUntilSun * 86_400_000);
      d.setHours(23, 59, 0, 0);
      return d.toISOString();
    })();
    expect(quickPickResolve('this-week', now)).toBe(expected);
  });
});
