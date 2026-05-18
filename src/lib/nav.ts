// Navigation data — the modules + views that populate the drawer.
// Per docs/design/ Direction C: drawer is module-led, each module expands
// to show its views. For S4.5 we have a single "TilesApp Core" module
// with a single "All items" view (= the current dashboard).
//
// Adding a module later = append a row here. Adding a view = same.
// The view's id maps to a route in App.tsx; the body that renders is
// chosen at the App level, not here.

import type { ColorKey } from '../theme/tokens';

export type ViewId = 'all' | 'practice-widget';
export type ModuleId = 'core';

export interface NavView {
  id: ViewId;
  name: string;
  hint?: string;
  hue: ColorKey;
  glyph: string;
}

export interface NavModule {
  id: ModuleId;
  name: string;
  hue: ColorKey;
  glyph: string;
  views: ViewId[];
}

export const VIEWS: Record<ViewId, NavView> = {
  all: {
    id: 'all',
    name: 'All items',
    hint: 'Everything',
    hue: 'slate',
    glyph: '☰',
  },
  'practice-widget': {
    id: 'practice-widget',
    name: 'Practice Widget',
    hint: 'F5 stub',
    hue: 'teal',
    glyph: '◧',
  },
};

export const MODULES: NavModule[] = [
  {
    id: 'core',
    name: 'TilesApp',
    hue: 'slate',
    glyph: '◇',
    views: ['all', 'practice-widget'],
  },
];

// Find which module owns a given view, used by the drawer to auto-expand
// the active module.
export function moduleForView(viewId: ViewId): NavModule | undefined {
  return MODULES.find((m) => m.views.includes(viewId));
}
