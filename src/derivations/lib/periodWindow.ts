import type { Period } from '../../types';
import { localDayKey, localDayStartIso, localDayEndIso } from '../../lib/dates';

export interface WindowBounds {
  start: string;
  end: string;
}

// windowBounds(asof, period) — bounds of the LOCAL calendar day/week/month
// containing `asof`, expressed as UTC ISO instants. Anchor on the user's
// local TZ so "today" = local midnight to local midnight (not UTC). Logs
// stored as UTC ISO compare correctly because we return real UTC instants
// that bracket the local window.
//
// See `src/lib/dates.ts` for the calendar-day vs moment-in-time separation.
export function windowBounds(asof: string, period: Period): WindowBounds {
  if (period === 'day') {
    const key = localDayKey(asof);
    return { start: localDayStartIso(key), end: localDayEndIso(key) };
  }

  if (period === 'month') {
    const d = new Date(asof);
    const y = d.getFullYear();
    const m = d.getMonth();
    const firstKey = `${y}-${String(m + 1).padStart(2, '0')}-01`;
    // Last day: day 0 of next month = last day of this month.
    const lastDayNum = new Date(y, m + 1, 0).getDate();
    const lastKey = `${y}-${String(m + 1).padStart(2, '0')}-${String(lastDayNum).padStart(2, '0')}`;
    return { start: localDayStartIso(firstKey), end: localDayEndIso(lastKey) };
  }

  // week — Monday-of-local-week through Sunday.
  const d = new Date(asof);
  const dow = d.getDay(); // local: Sun=0..Sat=6
  const offsetDays = (dow + 6) % 7; // Mon=0
  const localMidnight = new Date(d.getFullYear(), d.getMonth(), d.getDate(), 0, 0, 0, 0);
  const mondayMs = localMidnight.getTime() - offsetDays * 86400_000;
  const sundayMs = mondayMs + 6 * 86400_000;
  const mondayKey = localDayKey(new Date(mondayMs).toISOString());
  const sundayKey = localDayKey(new Date(sundayMs).toISOString());
  return { start: localDayStartIso(mondayKey), end: localDayEndIso(sundayKey) };
}

export function previousPeriodStart(asof: string, period: Period): string {
  const cur = windowBounds(asof, period);
  // Stepping back exactly 1ms before cur.start lands inside the previous period;
  // re-bound to get its start.
  const prevMs = new Date(cur.start).getTime() - 1;
  return windowBounds(new Date(prevMs).toISOString(), period).start;
}

export function periodStartsBetween(start: string, end: string, period: Period): string[] {
  const out: string[] = [];
  let cursor = windowBounds(start, period).start;
  const endMs = new Date(end).getTime();
  while (new Date(cursor).getTime() <= endMs) {
    out.push(cursor);
    const stepMs = new Date(windowBounds(cursor, period).end).getTime() + 1;
    if (stepMs > endMs) break;
    cursor = windowBounds(new Date(stepMs).toISOString(), period).start;
  }
  return out;
}
