// Field-config map per entry variant + mode. Drives CreateItemScreen render
// per dec-0026 lock 2: single screen, field-config per behavior.

import type { EntryId } from '../components/picker/PickerEntries';
import type { ColorKey } from '../theme/tokens';

export type FieldKind =
  | 'text-title'
  | 'text-multiline'
  | 'row-datetime'
  | 'row-list'
  | 'row-goal'
  | 'row-cadence'
  | 'chip-recurrence'
  | 'chip-log-shape'
  | 'num-target'
  | 'text-unit'
  | 'list-checklist'
  | 'list-tracker-cadences'
  | 'log-fields-tile';

export interface FieldEntry {
  kind: FieldKind;
  key: string;
  label: string;
  optional?: boolean;
  placeholder?: string;
}

export interface EntryConfig {
  entryId: EntryId;
  title: string;
  hue: ColorKey;
  fields: FieldEntry[];
}

const TITLE_PLACEHOLDERS: Record<EntryId, string> = {
  note: "What's on your mind?",
  todo: 'What needs to be done?',
  event: "What's the event?",
  list: 'Name this list',
  reminder: 'Remind me to…',
  routine: "What's the routine?",
  tracker: 'What are you tracking?',
  habit: 'What habit are you building?',
};

const NEW_TITLES: Record<EntryId, string> = {
  note: 'New Note',
  todo: 'New To-Do',
  event: 'New Event',
  list: 'New List',
  reminder: 'New Reminder',
  routine: 'New Routine',
  tracker: 'New Tracker',
  habit: 'New Habit',
};

const HUES: Record<EntryId, ColorKey> = {
  note: 'slate',
  todo: 'slate',
  event: 'plum',
  list: 'indigo',
  reminder: 'amber',
  routine: 'teal',
  tracker: 'olive',
  habit: 'teal',
};

function titleField(entryId: EntryId): FieldEntry {
  return {
    kind: 'text-title',
    key: 'title',
    label: 'TITLE',
    placeholder: TITLE_PLACEHOLDERS[entryId],
  };
}

function buildFields(entryId: EntryId): FieldEntry[] {
  const title = titleField(entryId);
  switch (entryId) {
    case 'note':
      return [
        title,
        { kind: 'text-multiline', key: 'notes', label: 'BODY', optional: true, placeholder: 'Write…' },
      ];
    case 'todo':
      return [
        title,
        { kind: 'row-datetime', key: 'dueDt', label: 'DUE', optional: true, placeholder: 'Pick a date' },
        { kind: 'list-checklist', key: 'checklist', label: 'CHECKLIST', optional: true, placeholder: 'One per line' },
        { kind: 'text-multiline', key: 'notes', label: 'NOTES', optional: true, placeholder: 'Anything to remember…' },
      ];
    case 'event':
      return [
        title,
        { kind: 'row-datetime', key: 'startDt', label: 'STARTS', placeholder: 'Pick a time' },
        { kind: 'row-datetime', key: 'endDt', label: 'ENDS', optional: true, placeholder: 'Pick a time' },
        { kind: 'text-multiline', key: 'notes', label: 'NOTES', optional: true, placeholder: 'Agenda, links, etc.' },
      ];
    case 'list':
      return [
        title,
        { kind: 'text-multiline', key: 'notes', label: 'DESCRIPTION', optional: true, placeholder: 'What goes in this list?' },
      ];
    case 'reminder':
      return [
        title,
        { kind: 'row-datetime', key: 'startDt', label: 'WHEN', placeholder: 'Pick a time' },
      ];
    case 'routine':
      return [
        title,
        { kind: 'chip-recurrence', key: 'recurrenceKind', label: 'RECURRENCE' },
        { kind: 'row-cadence', key: 'slots', label: 'TIMES', optional: true },
      ];
    case 'tracker':
      return [
        title,
        { kind: 'text-unit', key: 'unit', label: 'UNIT', optional: true },
        { kind: 'num-target', key: 'countTarget', label: 'TARGET PER LOG', optional: true },
        { kind: 'list-tracker-cadences', key: 'trackerCadences', label: 'CADENCE', optional: true, placeholder: 'e.g. daily, weekly' },
        { kind: 'log-fields-tile', key: 'logFieldsTile', label: 'LOG FIELDS' },
      ];
    case 'habit':
      return [
        title,
        { kind: 'num-target', key: 'countTarget', label: 'TARGET PER LOG', optional: true },
        { kind: 'list-tracker-cadences', key: 'trackerCadences', label: 'CADENCE', optional: true, placeholder: 'e.g. daily, weekly' },
        { kind: 'row-goal', key: 'goal', label: 'GOAL', optional: true },
        { kind: 'log-fields-tile', key: 'logFieldsTile', label: 'LOG TEMPLATE' },
      ];
  }
}

export function fieldConfigFor(
  entryId: EntryId,
  mode: 'new' | 'edit',
  name?: string
): EntryConfig {
  return {
    entryId,
    title: mode === 'edit' && name ? name : NEW_TITLES[entryId],
    hue: HUES[entryId],
    fields: buildFields(entryId),
  };
}
