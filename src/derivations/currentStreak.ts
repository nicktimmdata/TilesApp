import type { Goal } from '../types';
import type { Derivation } from './types';
import { windowBounds, previousPeriodStart } from './lib/periodWindow';
import { getActiveGoal } from '../db/goalsDao';
import { goalMet } from './goalMet';

const MAX_WALK = 365;

// currentStreak(item, goal?) — consecutive periods (most-recent first) meeting
// the goal at the time.
//
// Goal resolution mirrors goalMet: optional `goal` arg used when provided
// (multi-goal callers); undefined → falls back to getActiveGoal(item.id, asof).
// Passing `null` explicitly = no goal → returns 0.
//
// Semantic (locked per dec-0013 §Q4 + s7_phone_smoke_findings #3):
// The walk STARTS at the CURRENT period (windowBounds(asof, period).start) and
// walks backwards. The current in-progress period counts when goalMet returns
// true at that cursor — i.e. day-0 with 1 tap against a target=1/day goal
// yields streak=1, NOT 0. Total = consecutive met periods from now backwards
// (inclusive of current when met). Matches user mental model (NS-3):
// "I'm on a 1-day streak after today's first met."
//
// Skip-semantic branches:
//   skip_reason='excused' AND goal.excused_mode_enabled=true → non-event; CONTINUE.
//   skip_reason='wont_do' → explicit fail; BREAK.
//   else use goalMet(item, period_start, goal): false → BREAK; true → streak++.
// Caps walk at MAX_WALK periods to bound the read on items w/ no skip-reason
// data going back forever.
export const currentStreak: Derivation<number, [goal?: Goal | null]> = {
  name: 'currentStreak',
  appliesTo: ['completable', 'countable', 'per-log-fields'],
  dependsOn: ['action_logs', 'items', 'item_properties'],
  compute: async (item, ctx, goal) => {
    const asof = ctx.asof ?? new Date().toISOString();
    const resolved = goal === undefined ? await getActiveGoal(item.id, asof) : goal;
    if (!resolved) return 0;

    let streak = 0;
    let cursor = windowBounds(asof, resolved.period).start;
    for (let i = 0; i < MAX_WALK; i++) {
      const skipReason = await readSkipReasonAt(ctx, item.id, cursor);
      if (skipReason === 'excused' && resolved.excused_mode_enabled) {
        // non-event: continue walking, do not increment.
      } else if (skipReason === 'wont_do') {
        break;
      } else {
        const met = await goalMet.compute(item, ctx, cursor, resolved);
        if (!met) break;
        streak++;
      }
      cursor = previousPeriodStart(cursor, resolved.period);
    }
    return streak;
  },
};

async function readSkipReasonAt(
  ctx: { db: { getFirstAsync: <T>(sql: string, ...p: unknown[]) => Promise<T | null> } },
  item_id: string,
  period_start: string
): Promise<'wont_do' | 'excused' | null> {
  // Find an occurrence-item whose original_slot falls in the period window
  // starting at period_start and read its pd-skip_reason value from item_properties.
  const row = await ctx.db.getFirstAsync<{ value_text: string | null }>(
    `SELECT ip.value_text
       FROM items o
       JOIN item_properties ip
         ON ip.item_id = o.id
        AND ip.property_def_id = 'pd-skip_reason'
      WHERE o.kind = 'occurrence'
        AND o.origin_id = ?
        AND o.original_slot >= ?
        AND o.original_slot < datetime(?, '+1 day')
      ORDER BY o.original_slot DESC LIMIT 1`,
    item_id, period_start, period_start
  );
  const v = row?.value_text;
  return v === 'wont_do' || v === 'excused' ? v : null;
}
