import type { Derivation } from './types';
import type { Period } from '../types';
import { windowBounds } from './lib/periodWindow';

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
