// Hybrid prompt-surface dispatch for per-log-fields capture per dec-0026
// Amendment 2026-05-25. ItemDetail tap → inline-on-row; everything else →
// full-screen push.

import type { Item, LogFieldDef } from '../types';

export type PromptSurface =
  | 'item-detail'
  | 'dashboard'
  | 'calendar'
  | 'nfc'
  | 'quick-action'
  | 'list-detail';

export type PromptResolution =
  | { kind: 'inline'; item: Item; fields: LogFieldDef[] }
  | { kind: 'full-screen'; item: Item; fields: LogFieldDef[] };

export function resolvePromptSurface(
  surface: PromptSurface,
  item: Item,
  fields: LogFieldDef[]
): PromptResolution {
  if (surface === 'item-detail') {
    return { kind: 'inline', item, fields };
  }
  return { kind: 'full-screen', item, fields };
}
