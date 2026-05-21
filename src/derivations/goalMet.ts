import type { Goal } from '../types';
import type { Derivation } from './types';
import { windowBounds } from './lib/periodWindow';
import { getActiveGoal } from '../db/goalsDao';

// goalMet(item, period_start, goal?) — boolean
//   Direction-aware: count >= target if 'higher'; count <= target if 'lower'.
//   period_start identifies WHICH period to evaluate (ISO 8601). Works for
//   current + past periods (calendar look-back consumer).
//   No goal (null or unresolved) → false.
//
// Goal resolution:
//   - Optional `goal` arg: when provided, used directly (multi-goal callers
//     that already know which goal they're rendering — Item Detail cycle,
//     Goals Breakdown). When `null` is passed explicitly → false.
//   - When undefined: falls back to goalsDao.getActiveGoal(item.id, period_start).
//     asof=period_start so historical look-back honors the goal that was active
//     during that period (not whatever is active now). Used by single-goal
//     dashboards (Landing goalsOverdue) and back-compat callers.
export const goalMet: Derivation<boolean, [period_start: string, goal?: Goal | null]> = {
  name: 'goalMet',
  appliesTo: ['completable', 'countable', 'per-log-fields'],
  dependsOn: ['action_logs', 'item_properties', 'items'],
  compute: async (item, ctx, period_start, goal) => {
    const resolved = goal === undefined ? await getActiveGoal(item.id, period_start) : goal;
    if (!resolved) return false;

    const bounds = windowBounds(period_start, resolved.period);
    const row = await ctx.db.getFirstAsync<{ n: number }>(
      `SELECT COUNT(*) AS n FROM action_logs
        WHERE item_id = ?
          AND event_type = 'field_set'
          AND property_def_id = 'pd-tap'
          AND actioned_at >= ?
          AND actioned_at <= ?`,
      item.id, bounds.start, bounds.end
    );
    const count = row?.n ?? 0;
    return resolved.direction === 'higher' ? count >= resolved.target : count <= resolved.target;
  },
};
