import type { Derivation } from './types';
import { effectiveProperty } from './effectiveProperty';

// Predicate: is this item "done"?
//
// Full target (dec-0013 §Initial registry seed, amended 2026-05-12):
//   complete OR windowClosed OR targetReached
//   Plus child-overlay on recurring parents (multi-hop per Amendment 2026-05-14).
//
// S6.8 partial implementation (Q1 lock — windowClosed/targetReached deferred):
//   (a) self pd-complete (via effectiveProperty for origin-walk on occurrences)
//   (b) child-overlay multi-hop on recurring parents — if any materialized
//       child for the current period is archived, treat the parent as done.
//       "Current period" = the day containing ctx.asof (or now()).
//   (c) bound-met branches return false. Full done lands S6.9+ once
//       windowClosed + targetReached derivations exist.
export const done: Derivation<boolean, []> = {
  name: 'done',
  appliesTo: ['completable', 'scheduled', 'date-bounded', 'count-bounded'],
  dependsOn: ['items', 'item_properties', 'action_logs'],
  compute: async (item, ctx) => {
    // (a) Self complete via pd-complete (origin walk for occurrences).
    const completeProp = await effectiveProperty.compute(item, ctx, 'pd-complete');
    if (completeProp) {
      if (completeProp.value_text === 'true') return true;
      if (completeProp.value_num === 1) return true;
    }

    // (b) Child-overlay: recurring parent with archived occurrence in current
    // period reads as done. We check pd-recurrence presence and scan
    // materialized children for the asof calendar date.
    const recurrence = await ctx.db.getFirstAsync<{ value_json: string }>(
      `SELECT value_json FROM item_properties
        WHERE item_id = ? AND property_def_id = 'pd-recurrence'`,
      item.id
    );
    if (recurrence) {
      const asof = ctx.asof ?? new Date().toISOString();
      const day = asof.slice(0, 10);
      const archivedChild = await ctx.db.getFirstAsync<{ id: string }>(
        `SELECT id FROM items
          WHERE origin_id = ? AND kind = 'occurrence'
            AND is_archived = 1
            AND original_slot LIKE ?`,
        item.id,
        `${day}T%`
      );
      if (archivedChild) return true;
    }

    // (c) Bound branches deferred to S6.9+ (windowClosed / targetReached).
    return false;
  },
};
