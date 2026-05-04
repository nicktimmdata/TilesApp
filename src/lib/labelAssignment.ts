// Pure-logic planner for label assignment toggles. Given the labels currently
// assigned to an entity (within one label type) and the label the user just
// tapped, returns the writes the DAO should make.
//
// Two semantics:
//   allows_multiple = true  — additive: tap to add, tap-already-selected to remove.
//   allows_multiple = false — radio:    tap a different one replaces; tap the
//                                       currently-selected clears it.
//
// Decision 0002 + 2026-05-04 implementation note in M1-S6-prep: replace
// silently rather than erroring on a second assignment for `allows_multiple=false`.
// NS-8 — capture stays one tap; two-tap arming covers accidental row taps.

import type { ID } from '../types';

export interface LabelTogglePlan {
  toAdd: ID[];
  toRemove: ID[];
}

export interface PlanArgs {
  current: ID[];
  target: ID;
  allowsMultiple: boolean;
}

export function planLabelToggle({ current, target, allowsMultiple }: PlanArgs): LabelTogglePlan {
  if (current.includes(target)) {
    return { toAdd: [], toRemove: [target] };
  }
  if (allowsMultiple) {
    return { toAdd: [target], toRemove: [] };
  }
  return { toAdd: [target], toRemove: current };
}
