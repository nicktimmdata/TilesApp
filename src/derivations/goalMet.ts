import type { Derivation } from './types';
import { windowBounds } from './lib/periodWindow';
import { getActiveGoal } from '../db/goalsDao';

// goalMet(item, period_start) — boolean
//   Direction-aware: count >= target if 'higher'; count <= target if 'lower'.
//   period_start identifies WHICH period to evaluate (ISO 8601). Works for
//   current + past periods (calendar look-back consumer).
//   No active goal at period_start → false.
//
// Active-goal resolution: uses goalsDao.getActiveGoal(item_id, asof=period_start).
// asof = period_start so historical look-back honors the goal that was active
// during that period (not whatever is active now).
export const goalMet: Derivation<boolean, [period_start: string]> = {
  name: 'goalMet',
  appliesTo: ['completable', 'countable', 'per-log-fields'],
  dependsOn: ['action_logs', 'item_properties', 'items'],
  compute: async (item, ctx, period_start) => {
    const goal = await getActiveGoal(item.id, period_start);
    if (!goal) return false;

    const bounds = windowBounds(period_start, goal.period);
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
    return goal.direction === 'higher' ? count >= goal.target : count <= goal.target;
  },
};
