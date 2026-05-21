import type { Derivation } from './types';
import { previousPeriodStart } from './lib/periodWindow';
import { getActiveGoal } from '../db/goalsDao';
import { goalMet } from './goalMet';

const MAX_PAST_PERIODS = 90;  // dashboard lookback bound — older = ignored

// goalsOverdue(item) — true iff the user is "behind" on their current goal:
// walking back from previousPeriodStart(asof), we find at least one unmet
// period BEFORE encountering a met period (or before crossing earliestMs).
// A recent met period "resets" the overdue state (you're caught up).
// Bounded to AFTER goal.starts_at (or item.created_at if null).
// Current period excluded (user has time left to meet it).
export const goalsOverdue: Derivation<boolean> = {
  name: 'goalsOverdue',
  appliesTo: ['completable', 'countable', 'per-log-fields'],
  dependsOn: ['action_logs', 'items'],
  compute: async (item, ctx) => {
    const asof = ctx.asof ?? new Date().toISOString();
    const goal = await getActiveGoal(item.id, asof);
    if (!goal) return false;

    const earliestMs = new Date(goal.starts_at ?? item.created_at).getTime();
    let cursor = previousPeriodStart(asof, goal.period);
    let unmetFound = false;
    for (let i = 0; i < MAX_PAST_PERIODS; i++) {
      if (new Date(cursor).getTime() < earliestMs) return unmetFound;
      const met = await goalMet.compute(item, ctx, cursor);
      if (met) return unmetFound;
      unmetFound = true;
      cursor = previousPeriodStart(cursor, goal.period);
    }
    return unmetFound;
  },
};
