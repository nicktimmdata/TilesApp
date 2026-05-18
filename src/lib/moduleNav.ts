import type { ColorKey } from '../theme/tokens';

export type ModuleId = 'pinned' | 'today' | 'calendar' | 'inbox' | 'notes' | 'lists';

export interface Module {
  id: ModuleId;
  name: string;
  hue: ColorKey;
  glyph: string;
}

export const MODULES: readonly Module[] = [
  { id: 'pinned',   name: 'Pinned',   hue: 'amber',  glyph: '◆' },
  { id: 'today',    name: 'Today',    hue: 'amber',  glyph: '◐' },
  { id: 'calendar', name: 'Calendar', hue: 'plum',   glyph: '▦' },
  { id: 'inbox',    name: 'Inbox',    hue: 'slate',  glyph: '☐' },
  { id: 'notes',    name: 'Notes',    hue: 'slate',  glyph: '✎' },
  { id: 'lists',    name: 'Lists',    hue: 'indigo', glyph: '☷' },
] as const;
