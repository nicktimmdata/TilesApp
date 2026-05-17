import type { Derivation } from './types';

export type Period = 'day' | 'week' | 'month';

// Count of pd-tap field_set rows in action_logs whose actioned_at falls in
// the current period window for `ctx.asof` (or now() if absent).
//
// Window semantics (UTC):
//   day   — same calendar day as asof
//   week  — Monday 00:00:00 -> Sunday 23:59:59 (ISO week containing asof)
//   month — same calendar year + month as asof
//
// Monday-of-week math fix per S6.5-prep §"Derivation views" bug fix:
//   strftime('%w', d) returns 0=Sunday..6=Saturday. The Monday of the ISO
//   week containing d is `date(d, '-' || ((%w + 6) % 7) || ' days')`.
//   The buggy alternative `date(d, 'weekday 1', '-7 days')` is off-by-one
//   on Sundays.
export const periodCount: Derivation<number, [period: Period]> = {
  name: 'periodCount',
  appliesTo: ['completable', 'countable', 'per-log-fields'],
  dependsOn: ['action_logs'],
  compute: async (item, ctx, period) => {
    const asof = ctx.asof ?? new Date().toISOString();
    const bounds = windowBounds(asof, period);

    const row = await ctx.db.getFirstAsync<{ n: number }>(
      `SELECT COUNT(*) AS n FROM action_logs
        WHERE item_id = ?
          AND event_type = 'field_set'
          AND property_def_id = 'pd-tap'
          AND actioned_at >= ?
          AND actioned_at <= ?`,
      item.id,
      bounds.start,
      bounds.end
    );
    return row?.n ?? 0;
  },
};

interface WindowBounds {
  start: string; // ISO 8601 UTC inclusive
  end: string;   // ISO 8601 UTC inclusive
}

function windowBounds(asof: string, period: Period): WindowBounds {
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
  const dow = d.getUTCDay(); // 0=Sun..6=Sat — matches strftime %w
  const offsetDays = (dow + 6) % 7;
  const mondayMs = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - offsetDays * 86400_000;
  const sundayMs = mondayMs + 6 * 86400_000 + (86400_000 - 1);
  return { start: new Date(mondayMs).toISOString(), end: new Date(sundayMs).toISOString() };
}

function ymd(d: Date): string {
  return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}-${String(d.getUTCDate()).padStart(2, '0')}`;
}
