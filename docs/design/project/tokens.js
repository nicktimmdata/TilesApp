// TilesApp design tokens — single source of truth for both light and dark.
// Cool neutrals, slate base, 6-color behavior palette. All accents share
// chroma=0.11 lightness=0.62 (light) / 0.72 (dark) so they're balanced.
//
// Behaviors map 1:1 to the schema's behavior_types (CONTEXT.md §4):
//   list · recurring_habit · checklist · alertable · scheduled · countable
// Status uses the same hues, intentionally — overdue=alertable hue,
// on-track=recurring_habit hue, etc — so the visual vocabulary is small.

const TOKENS = {
  light: {
    // surfaces (paper white → slate)
    bg:        '#f6f8fa',  // app background
    surface:   '#ffffff',  // tile / card
    surface2:  '#eef2f5',  // recessed
    border:    '#e2e8ef',
    borderStrong: '#c9d2dc',
    divider:   '#edf1f5',

    // text
    fg:        '#0e1a26',  // primary
    fgMuted:   '#3a4a5c',  // body
    fgSubtle:  '#6b7a8c',  // secondary / metadata
    fgFaint:   '#9aa6b4',  // disabled / hint

    // behaviors (the 6 canonical types)
    teal:      '#2a8c87',  // recurring_habit       — primary brand
    indigo:    '#4a5cc7',  // list                  — containers
    amber:     '#b8731a',  // alertable / overdue   — warning hue
    plum:      '#8a4a8e',  // scheduled
    olive:     '#6b8a3a',  // countable             — progress
    slate:     '#5a6b7d',  // checklist             — neutral task

    // soft tints (15% washes for tile backgrounds)
    tealSoft:    '#dceeed',
    indigoSoft:  '#e0e3f5',
    amberSoft:   '#f3e4cb',
    plumSoft:    '#ebdded',
    oliveSoft:   '#e3ebd0',
    slateSoft:   '#dde3ea',

    // status (semantic, points back at hues above)
    ok:        '#2a8c87',
    warn:      '#b8731a',
    danger:    '#b84a3e',

    overlay:   'rgba(14,26,38,0.5)',
  },
  dark: {
    bg:        '#0e1620',
    surface:   '#16202c',
    surface2:  '#1c2836',
    border:    '#2a3a4d',
    borderStrong: '#3a4d63',
    divider:   '#1f2c3a',

    fg:        '#e8eef5',
    fgMuted:   '#b8c4d2',
    fgSubtle:  '#8593a3',
    fgFaint:   '#5a6878',

    teal:      '#4cc4bc',
    indigo:    '#8a98e6',
    amber:     '#e0a85a',
    plum:      '#c08ac4',
    olive:     '#a8c47a',
    slate:     '#8ea0b3',

    tealSoft:    '#1c3c3e',
    indigoSoft:  '#252b4a',
    amberSoft:   '#3e2f1e',
    plumSoft:    '#3a2a3d',
    oliveSoft:   '#2c3a1e',
    slateSoft:   '#252f3a',

    ok:        '#4cc4bc',
    warn:      '#e0a85a',
    danger:    '#e07a6e',

    overlay:   'rgba(0,0,0,0.6)',
  },
};

// ── type scale (8pt grid; mobile-first) ─────────────────────────
const TYPE = {
  display: { size: 32, weight: 600, lh: 1.1,  ls: -0.5 },  // big numbers, hero counts
  title:   { size: 22, weight: 600, lh: 1.2,  ls: -0.3 },  // screen titles
  h2:      { size: 18, weight: 600, lh: 1.25, ls: -0.2 },  // section heads
  body:    { size: 15, weight: 500, lh: 1.4,  ls: 0    },  // tile names
  bodyR:   { size: 15, weight: 400, lh: 1.4,  ls: 0    },  // body regular
  caption: { size: 13, weight: 500, lh: 1.3,  ls: 0    },  // metadata
  micro:   { size: 11, weight: 600, lh: 1.2,  ls: 0.4  },  // labels, ALL CAPS
  // monospace — used for counters, timers, last-actioned timestamps
  mono:    { size: 13, weight: 500, lh: 1.3,  ls: 0,
             family: '"JetBrains Mono", ui-monospace, monospace' },
  monoBig: { size: 28, weight: 500, lh: 1.0,  ls: -0.5,
             family: '"JetBrains Mono", ui-monospace, monospace' },
};

const FONT = '"Inter Tight", -apple-system, BlinkMacSystemFont, "Segoe UI", system-ui, sans-serif';
const MONO = '"JetBrains Mono", ui-monospace, "SF Mono", Menlo, monospace';

// 8pt spacing
const S = { 0: 0, 1: 4, 2: 8, 3: 12, 4: 16, 5: 20, 6: 24, 8: 32, 10: 40, 12: 48 };

// 8pt radius (matches tile_shape #2 — gentle 8px)
const R = { sm: 4, md: 8, lg: 12, xl: 16, pill: 999 };

// elevation — flat by default, one rise for sheets/menus
const SHADOW = {
  none: 'none',
  sm:   '0 1px 0 rgba(14,26,38,0.04), 0 1px 2px rgba(14,26,38,0.04)',
  md:   '0 4px 12px rgba(14,26,38,0.08), 0 1px 3px rgba(14,26,38,0.06)',
  lg:   '0 12px 32px rgba(14,26,38,0.16), 0 2px 8px rgba(14,26,38,0.08)',
};

// behavior-name → swatch key (so the 6-color system is canonical)
const BEHAVIOR_HUE = {
  recurring_habit: 'teal',
  list:            'indigo',
  alertable:       'amber',
  scheduled:       'plum',
  countable:       'olive',
  checklist:       'slate',
};

// person colors for "leave room for family/multi-user"
// (separate slot from behavior hues so they don't collide visually)
const PEOPLE = {
  light: ['#c66e8c', '#5a85b8', '#7d9c4e', '#b8884a', '#7a6dac'],
  dark:  ['#e891ad', '#80a6d6', '#a3c47a', '#d6a86a', '#a098cc'],
};

Object.assign(window, { TOKENS, TYPE, FONT, MONO, S, R, SHADOW, BEHAVIOR_HUE, PEOPLE });
