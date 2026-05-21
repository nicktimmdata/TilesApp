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
// Per dec-0013 §Q3 lock 2026-05-20: NOT a separate derivation, query helper only.
export async function attendancePct(
  item: Item,
  ctx: DerivContext,
  range: AttendanceRange
): Promise<number> {
  const goal = await getActiveGoal(item.id, ctx.asof ?? new Date().toISOString());
  if (!goal) return 0;
  const starts = periodStartsBetween(range.start, range.end, goal.period);
  if (starts.length === 0) return 0;
  let met = 0;
  for (const ps of starts) {
    if (await goalMet.compute(item, ctx, ps)) met++;
  }
  return met / starts.length;
}
