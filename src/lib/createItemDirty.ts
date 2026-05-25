// Pure dirty-state diff for CreateItemScreen save-button enable.
// Compares initial → current; trimmed name comparison so whitespace-only
// edits don't flip dirty.

import type { DatetimeValue, ID, Slot } from '../types';

export interface PendingCustomField {
  name: string;
  required: boolean;
  config: { type: string; min?: number; max?: number; unit?: string; options?: string[] };
}

export interface CreateItemFormState {
  name: string;
  notes: string;
  checklist: string[];
  listItems: string[];
  trackerCadences: string[];
  countTarget: number | null;
  startDt: DatetimeValue | null;
  endDt: DatetimeValue | null;
  dueDt: DatetimeValue | null;
  recurrenceKind: 'daily' | 'weekly' | 'monthly' | 'custom' | null;
  byday: number[];
  bymonthday: number[];
  slots: Slot[];
  pendingCustomFields: PendingCustomField[];
  selectedLabels: Map<ID, Set<ID>>;
  parentIds: Set<ID>;
}

function arraysEqual(a: unknown[], b: unknown[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i++) {
    if (JSON.stringify(a[i]) !== JSON.stringify(b[i])) return false;
  }
  return true;
}

function setsEqual<T>(a: Set<T>, b: Set<T>): boolean {
  if (a.size !== b.size) return false;
  for (const v of a) if (!b.has(v)) return false;
  return true;
}

function labelsEqual(a: Map<ID, Set<ID>>, b: Map<ID, Set<ID>>): boolean {
  if (a.size !== b.size) return false;
  for (const [k, vA] of a) {
    const vB = b.get(k);
    if (!vB) return false;
    if (!setsEqual(vA, vB)) return false;
  }
  return true;
}

export function isDirty(
  initial: CreateItemFormState,
  current: CreateItemFormState
): boolean {
  if (current.name.trim() !== initial.name.trim()) return true;
  if (current.notes !== initial.notes) return true;
  if (!arraysEqual(current.checklist, initial.checklist)) return true;
  if (!arraysEqual(current.listItems, initial.listItems)) return true;
  if (!arraysEqual(current.trackerCadences, initial.trackerCadences)) return true;
  if (current.countTarget !== initial.countTarget) return true;
  if (JSON.stringify(current.startDt) !== JSON.stringify(initial.startDt)) return true;
  if (JSON.stringify(current.endDt) !== JSON.stringify(initial.endDt)) return true;
  if (JSON.stringify(current.dueDt) !== JSON.stringify(initial.dueDt)) return true;
  if (current.recurrenceKind !== initial.recurrenceKind) return true;
  if (!arraysEqual(current.byday, initial.byday)) return true;
  if (!arraysEqual(current.bymonthday, initial.bymonthday)) return true;
  if (!arraysEqual(current.slots as unknown[], initial.slots as unknown[])) return true;
  if (current.pendingCustomFields.length !== initial.pendingCustomFields.length) return true;
  if (!labelsEqual(current.selectedLabels, initial.selectedLabels)) return true;
  if (!setsEqual(current.parentIds, initial.parentIds)) return true;
  return false;
}
