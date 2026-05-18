// EntryId → default behavior composition per dec-0017 §"User-facing creation
// picker" table. CreateItem reads this to seed the new-item form when the
// picker routes here with an entryId.
//
// `intent` (when present) is a pd-intent property value, not a behavior —
// dec-0015 keeps Tracker vs Habit as a property on per-log-fields items.
// Writing the property is a Xc deliverable; Xa stores it on the in-memory
// form state so the Save handler can attach it once the property write-path
// lands.

import type { BehaviorName } from '../types';
import type { EntryId } from '../components/picker/PickerEntries';

export interface PickerPreset {
  behaviors: BehaviorName[];
  intent?: 'tracker' | 'habit';
}

export const PICKER_PRESETS: Record<EntryId, PickerPreset> = {
  note:     { behaviors: [] },
  todo:     { behaviors: ['completable'] },
  event:    { behaviors: ['scheduled', 'alertable'] },
  list:     { behaviors: ['list'] },
  reminder: { behaviors: ['alertable'] },
  routine:  { behaviors: ['scheduled', 'completable'] },
  tracker:  { behaviors: ['per-log-fields'], intent: 'tracker' },
  habit:    { behaviors: ['per-log-fields'], intent: 'habit' },
};

export function presetFor(id: EntryId): PickerPreset {
  return PICKER_PRESETS[id];
}
