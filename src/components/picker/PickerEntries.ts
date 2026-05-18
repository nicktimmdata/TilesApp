// 8 picker entries — user-facing creation taxonomy per dec-0017.
// Mirrors PICKER_V2_ENTRIES from docs/design/project/picker-v2.jsx (v2 variant
// locked for Xa per docs/sessions/M1-S6.11-prep.md Resolution status 2026-05-18).

import type { ColorKey } from '../../theme/tokens';

export type EntryId =
  | 'note'
  | 'todo'
  | 'event'
  | 'list'
  | 'reminder'
  | 'routine'
  | 'tracker'
  | 'habit';

export interface PickerEntry {
  id: EntryId;
  name: string;
  hue: ColorKey;
  glyph: string;
  blurb: string;
}

export const PICKER_ENTRIES: readonly PickerEntry[] = [
  { id: 'note',     name: 'Note',     hue: 'slate',  glyph: '✎', blurb: 'just text' },
  { id: 'todo',     name: 'To-Do',    hue: 'slate',  glyph: '☐', blurb: 'one-shot task' },
  { id: 'event',    name: 'Event',    hue: 'plum',   glyph: '▦', blurb: 'calendar moment' },
  { id: 'list',     name: 'List',     hue: 'indigo', glyph: '☰', blurb: 'group of items' },
  { id: 'reminder', name: 'Reminder', hue: 'amber',  glyph: '◔', blurb: 'note + alert' },
  { id: 'routine',  name: 'Routine',  hue: 'teal',   glyph: '↻', blurb: 'recurring' },
  { id: 'tracker',  name: 'Tracker',  hue: 'olive',  glyph: '◇', blurb: 'capture data' },
  { id: 'habit',    name: 'Habit',    hue: 'teal',   glyph: '✦', blurb: 'tracker + goal' },
] as const;

export function pickerEntry(id: EntryId): PickerEntry {
  const found = PICKER_ENTRIES.find((e) => e.id === id);
  if (!found) throw new Error(`Unknown picker entry id: ${id}`);
  return found;
}
