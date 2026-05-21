import type { Item } from '../../types';
import type { DerivContext } from '../types';
import { periodStartsBetween } from './periodWindow';
import { getActiveGoal } from '../../db/goalsDao';
import { goalMet } from '../goalMet';

export interface AttendanceRange { start: string; end: string; }

// attendancePct(item, range) — number in [0, 1]. Thin aggregate:
//   for each period_start in [range.start, range.end]: evaluate goalMet(period_start)
//   return met / total. Empty range OR no active goal → 0.
//
// Range is clamped to [max(range.start, goal.starts_at ?? item.created_at), range.end]
// so a 2-day-old goal doesn't dilute its attendance% with weeks of pre-existing zeros.
// If the clamped start exceeds range.end, returns 0 (degenerate range).
//
// Per dec-0013 §Q3 lock 2026-05-20: NOT a separate derivation, query helper only.
export async function attendancePct(
  item: Item,
  ctx: DerivContext,
  range: AttendanceRange
): Promise<number> {
  const goal = await getActiveGoal(item.id, ctx.asof ?? new Date().toISOString());
  if (!goal) return 0;
  const earliestIso = goal.starts_at ?? item.created_at;
  const clampedStartMs = Math.max(new Date(range.start).getTime(), new Date(earliestIso).getTime());
  const endMs = new Date(range.end).getTime();
  if (clampedStartMs > endMs) return 0;
  const effectiveStart = new Date(clampedStartMs).toISOString();
  const starts = periodStartsBetween(effectiveStart, range.end, goal.period);
  if (starts.length === 0) return 0;
  let met = 0;
  for (const ps of starts) {
    if (await goalMet.compute(item, ctx, ps)) met++;
  }
  return met / starts.length;
}
