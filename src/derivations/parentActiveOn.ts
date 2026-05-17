import type { Derivation } from './types';
import type { JSONObject } from '../types';

// Is the direct membership parent of `item` active on `date`?
//
// Direct parent only (dec-0013 §T6 walk #1): multi-level enforcement lives
// in write-time cascade, not a chain walk at read time. Items with no
// membership parent are trivially active (return true).
//
// "Active" = (no start_date OR start_date <= date) AND
//            (no end_date OR date <= end_date), inclusive bounds.
// Reads parent's behavior_config.scheduled.{start_date, end_date}.
//
// `date` parameter is an ISO date string (YYYY-MM-DD or full ISO 8601).
// Lexicographic compare works correctly with ISO 8601.
export const parentActiveOn: Derivation<boolean, [date: string]> = {
  name: 'parentActiveOn',
  appliesTo: [],
  dependsOn: ['item_memberships', 'items'],
  compute: async (item, ctx, date) => {
    const edge = await ctx.db.getFirstAsync<{ parent_id: string }>(
      'SELECT parent_id FROM item_memberships WHERE child_id = ? LIMIT 1',
      item.id
    );
    if (!edge) return true;

    const parent = await ctx.db.getFirstAsync<{ behavior_config: string }>(
      'SELECT behavior_config FROM items WHERE id = ?',
      edge.parent_id
    );
    if (!parent) return true;

    const config = JSON.parse(parent.behavior_config) as JSONObject;
    const sched = config.scheduled as JSONObject | undefined;
    const start = sched?.start_date as string | undefined;
    const end = sched?.end_date as string | undefined;

    if (start && date < start) return false;
    if (end && date > end) return false;
    return true;
  },
};
