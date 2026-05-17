// Design tokens for TilesApp — React Native port of docs/design/project/tokens.js.
// See docs/design/chats/chat1.md for the design rationale.
//
// Cool slate-on-paper neutrals + 6-color behavior palette mapped 1:1 to
// the schema's behavior_types. Both light and dark modes ship as tokens.
//
// Fonts: Inter Tight (UI) and JetBrains Mono (timers/counters) are referenced
// by name here. They are NOT yet bundled — until expo-font loads them, the
// platform falls back to the default sans-serif and monospace. Loading is a
// follow-up chore (S3 polish or earlier if components warn about missing fonts).

import type { BehaviorName } from '../types';

// ── Color tokens ────────────────────────────────────────────────────────

export const colors = {
  light: {
    bg:           '#f6f8fa',
    surface:      '#ffffff',
    surface2:     '#eef2f5',
    border:       '#e2e8ef',
    borderStrong: '#c9d2dc',
    divider:      '#edf1f5',

    fg:        '#0e1a26',
    fgMuted:   '#3a4a5c',
    fgSubtle:  '#6b7a8c',
    fgFaint:   '#9aa6b4',

    teal:   '#2a8c87', // completable
    indigo: '#4a5cc7', // list
    amber:  '#b8731a', // alertable / overdue / date-bounded
    plum:   '#8a4a8e', // scheduled
    olive:  '#6b8a3a', // countable / count-bounded
    slate:  '#5a6b7d', // per-log-fields

    tealSoft:   '#dceeed',
    indigoSoft: '#e0e3f5',
    amberSoft:  '#f3e4cb',
    plumSoft:   '#ebdded',
    oliveSoft:  '#e3ebd0',
    slateSoft:  '#dde3ea',

    ok:     '#2a8c87',
    warn:   '#b8731a',
    danger: '#b84a3e',

    overlay: 'rgba(14,26,38,0.5)',
  },
  dark: {
    bg:           '#0e1620',
    surface:      '#16202c',
    surface2:     '#1c2836',
    border:       '#2a3a4d',
    borderStrong: '#3a4d63',
    divider:      '#1f2c3a',

    fg:        '#e8eef5',
    fgMuted:   '#b8c4d2',
    fgSubtle:  '#8593a3',
    fgFaint:   '#5a6878',

    teal:   '#4cc4bc',
    indigo: '#8a98e6',
    amber:  '#e0a85a',
    plum:   '#c08ac4',
    olive:  '#a8c47a',
    slate:  '#8ea0b3',

    tealSoft:   '#1c3c3e',
    indigoSoft: '#252b4a',
    amberSoft:  '#3e2f1e',
    plumSoft:   '#3a2a3d',
    oliveSoft:  '#2c3a1e',
    slateSoft:  '#252f3a',

    ok:     '#4cc4bc',
    warn:   '#e0a85a',
    danger: '#e07a6e',

    overlay: 'rgba(0,0,0,0.6)',
  },
} as const;

export type ColorMode = keyof typeof colors;
export type ColorTokens = (typeof colors)[ColorMode];
export type ColorKey = keyof ColorTokens;

// ── Typography ──────────────────────────────────────────────────────────

export const fontFamily = {
  ui:   'Inter Tight',
  mono: 'JetBrains Mono',
} as const;

// React Native lineHeight is in pixels; we precompute it from the design's
// multiplier (size * lh) so consumers can spread these objects directly.
export const type = {
  display: { fontSize: 32, fontWeight: '600' as const, lineHeight: 35, letterSpacing: -0.5, fontFamily: fontFamily.ui },
  title:   { fontSize: 22, fontWeight: '600' as const, lineHeight: 26, letterSpacing: -0.3, fontFamily: fontFamily.ui },
  h2:      { fontSize: 18, fontWeight: '600' as const, lineHeight: 23, letterSpacing: -0.2, fontFamily: fontFamily.ui },
  body:    { fontSize: 15, fontWeight: '500' as const, lineHeight: 21, letterSpacing: 0,    fontFamily: fontFamily.ui },
  bodyR:   { fontSize: 15, fontWeight: '400' as const, lineHeight: 21, letterSpacing: 0,    fontFamily: fontFamily.ui },
  caption: { fontSize: 13, fontWeight: '500' as const, lineHeight: 17, letterSpacing: 0,    fontFamily: fontFamily.ui },
  micro:   { fontSize: 11, fontWeight: '600' as const, lineHeight: 13, letterSpacing: 0.4,  fontFamily: fontFamily.ui },
  mono:    { fontSize: 13, fontWeight: '500' as const, lineHeight: 17, letterSpacing: 0,    fontFamily: fontFamily.mono },
  monoBig: { fontSize: 28, fontWeight: '500' as const, lineHeight: 28, letterSpacing: -0.5, fontFamily: fontFamily.mono },
} as const;

export type TypeKey = keyof typeof type;

// ── Spacing (8pt grid) ──────────────────────────────────────────────────

export const spacing = {
  0:  0,
  1:  4,
  2:  8,
  3:  12,
  4:  16,
  5:  20,
  6:  24,
  8:  32,
  10: 40,
  12: 48,
} as const;

// ── Radii (8pt) ─────────────────────────────────────────────────────────

export const radius = {
  sm:   4,
  md:   8,
  lg:   12,
  xl:   16,
  pill: 999,
} as const;

// ── Shadows (RN style — combines iOS shadow* with Android elevation) ───
// CSS source for reference (light mode):
//   sm: 0 1px 0 rgba(14,26,38,0.04), 0 1px 2px rgba(14,26,38,0.04)
//   md: 0 4px 12px rgba(14,26,38,0.08), 0 1px 3px rgba(14,26,38,0.06)
//   lg: 0 12px 32px rgba(14,26,38,0.16), 0 2px 8px rgba(14,26,38,0.08)

export const shadow = {
  none: { elevation: 0 },
  sm: {
    shadowColor: '#0e1a26',
    shadowOpacity: 0.04,
    shadowRadius: 2,
    shadowOffset: { width: 0, height: 1 },
    elevation: 1,
  },
  md: {
    shadowColor: '#0e1a26',
    shadowOpacity: 0.08,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 3,
  },
  lg: {
    shadowColor: '#0e1a26',
    shadowOpacity: 0.16,
    shadowRadius: 32,
    shadowOffset: { width: 0, height: 12 },
    elevation: 8,
  },
} as const;

// ── Behavior → hue mapping (1:1 with behavior_types.name) ──────────────

// S6.6 reshape: `recurring_habit` + `checklist` retired (dec-0017 lock #5 +
// dec-0014 R'). The new behaviors below are seeded into the catalog but the
// dashboard / picker UX for them lands in S6.10+. Hues / glyphs / labels are
// placeholder-grade — picked to clear tsc and keep ItemRow / BehaviorChip /
// CreateItem rendering without throwing. Revisit when the picker redesign
// lands.
export const behaviorHue: Record<BehaviorName, ColorKey> = {
  scheduled:         'plum',
  completable:       'teal',
  list:              'indigo',
  alertable:         'amber',
  countable:         'olive',
  'date-bounded':    'amber',
  'count-bounded':   'olive',
  'per-log-fields':  'slate',
};

export const behaviorSoftHue: Record<BehaviorName, ColorKey> = {
  scheduled:         'plumSoft',
  completable:       'tealSoft',
  list:              'indigoSoft',
  alertable:         'amberSoft',
  countable:         'oliveSoft',
  'date-bounded':    'amberSoft',
  'count-bounded':   'oliveSoft',
  'per-log-fields':  'slateSoft',
};

export interface BehaviorMeta {
  label: string;
  glyph: string;
}

export const behaviorMeta: Record<BehaviorName, BehaviorMeta> = {
  scheduled:         { label: 'Scheduled', glyph: '◷' },
  completable:       { label: 'Do',        glyph: '↻' },
  list:              { label: 'List',      glyph: '☰' },
  alertable:         { label: 'Alert',     glyph: '!' },
  countable:         { label: 'Count',     glyph: '#' },
  'date-bounded':    { label: 'Deadline',  glyph: '⏳' },
  'count-bounded':   { label: 'Target',    glyph: '◎' },
  'per-log-fields':  { label: 'Fields',    glyph: '✎' },
};

export const ALL_BEHAVIORS: readonly BehaviorName[] = [
  'scheduled',
  'completable',
  'list',
  'alertable',
  'countable',
  'date-bounded',
  'count-bounded',
  'per-log-fields',
] as const;

// ── Person palette (multi-user / family layer; kept distinct from behavior hues)

export const people = {
  light: ['#c66e8c', '#5a85b8', '#7d9c4e', '#b8884a', '#7a6dac'],
  dark:  ['#e891ad', '#80a6d6', '#a3c47a', '#d6a86a', '#a098cc'],
} as const;
