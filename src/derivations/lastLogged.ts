import type { Derivation } from './types';

// Most-recent actioned_at among pd-tap field_set rows for this item.
// null when item has never been tapped.
//
// pd-tap is occurrence-only (seeded migration 008b); for a recurring parent
// taps are recorded on the materialized occurrence child, not the parent.
// Calling lastLogged on the parent therefore returns null even if its
// children have taps — by design (the parent itself is never tapped). UI
// surfaces walk children separately when they need parent-aggregate timing.
export const lastLogged: Derivation<string | null, []> = {
  name: 'lastLogged',
  appliesTo: ['completable', 'countable', 'per-log-fields'],
  dependsOn: ['action_logs'],
  compute: async (item, ctx) => {
    const row = await ctx.db.getFirstAsync<{ actioned_at: string }>(
      `SELECT actioned_at FROM action_logs
        WHERE item_id = ?
          AND event_type = 'field_set'
          AND property_def_id = 'pd-tap'
        ORDER BY actioned_at DESC
        LIMIT 1`,
      item.id
    );
    return row?.actioned_at ?? null;
  },
};
