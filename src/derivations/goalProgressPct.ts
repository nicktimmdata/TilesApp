import type { Goal } from '../types';
import type { Derivation } from './types';
import { windowBounds } from './lib/periodWindow';
import { getActiveGoal } from '../db/goalsDao';

// goalProgressPct(item, goal?) — number in [0, 1] for current period only.
//   higher direction: min(count/target, 1)
//   lower direction:  1 - min(count/target, 1)   (closer to 0 = better)
//   no goal OR target=0: 0.
//
// Goal resolution mirrors goalMet: optional `goal` used when provided;
// undefined → falls back to getActiveGoal(item.id, asof). Pass `null`
// explicitly to short-circuit to 0.
//
// Past-period variants deferred M2+ per dec-0013 §Q3 lock 2026-05-20.
export const goalProgressPct: Derivation<number, [goal?: Goal | null]> = {
  name: 'goalProgressPct',
  appliesTo: ['completable', 'countable', 'per-log-fields'],
  dependsOn: ['action_logs', 'items'],
  compute: async (item, ctx, goal) => {
    const asof = ctx.asof ?? new Date().toISOString();
    const resolved = goal === undefined ? await getActiveGoal(item.id, asof) : goal;
    if (!resolved || resolved.target <= 0) return 0;

    const bounds = windowBounds(asof, resolved.period);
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
    const ratio = Math.min(count / resolved.target, 1);
    return resolved.direction === 'higher' ? ratio : 1 - ratio;
  },
};
