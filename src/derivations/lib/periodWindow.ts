import type { Period } from '../../types';

export interface WindowBounds {
  start: string;
  end: string;
}

export function windowBounds(asof: string, period: Period): WindowBounds {
  const d = new Date(asof);

  if (period === 'day') {
    const day = ymd(d);
    return { start: `${day}T00:00:00.000Z`, end: `${day}T23:59:59.999Z` };
  }

  if (period === 'month') {
    const y = d.getUTCFullYear();
    const m = d.getUTCMonth();
    const start = new Date(Date.UTC(y, m, 1));
    const end = new Date(Date.UTC(y, m + 1, 0, 23, 59, 59, 999));
    return { start: start.toISOString(), end: end.toISOString() };
  }

  // week — Monday-of-week math (strftime %w semantics: Sun=0..Sat=6).
  const dow = d.getUTCDay();
  const offsetDays = (dow + 6) % 7;
  const mondayMs = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - offsetDays * 86400_000;
  const sundayMs = mondayMs + 6 * 86400_000 + (86400_000 - 1);
  return { start: new Date(mondayMs).toISOString(), end: new Date(sundayMs).toISOString() };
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

function ymd(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}
