// Pure walker for per-key UI override resolution.
// Mirrors src/lib/labelAssignment.ts as a pure-logic helper at the
// app/render boundary. dec-0020 §"Resolver carries policy."
//
// Chain semantics: `PRECEDENCE[key]` is the ordered list of scope sources
// to walk. First non-null hit wins. When a key isn't in PRECEDENCE, the
// default chain ['item_object','item','object','default'] applies.
//
// Phase 1 ships zero seeded entries. Concrete keys land case-by-case in
// S6.10+ when consumers introduce them.

import type { ID, JSONValue } from '../types';
import { get as getObjectSetting } from '../db/objectSettingsDao';

export type ResolveSource = 'item_object' | 'item' | 'object' | 'default';

export interface ResolveContext {
  item_id?: ID | null;
  object_id?: ID | null;
}

export interface ResolverInput<T> {
  key: string;
  ctx: ResolveContext;
  default: T;
}

export const PRECEDENCE: Record<string, ResolveSource[]> = {};

const DEFAULT_CHAIN: ResolveSource[] = ['item_object', 'item', 'object', 'default'];

export async function resolveUiSetting<T extends JSONValue | unknown>(
  input: ResolverInput<T>
): Promise<T> {
  const chain = PRECEDENCE[input.key] ?? DEFAULT_CHAIN;
  for (const source of chain) {
    if (source === 'default') return input.default;
    const value = await tryResolve(input.key, input.ctx, source);
    if (value !== null && value !== undefined) {
      return value as T;
    }
  }
  return input.default;
}

async function tryResolve(
  key: string,
  ctx: ResolveContext,
  source: ResolveSource
): Promise<JSONValue | null> {
  const item_id = ctx.item_id ?? null;
  const object_id = ctx.object_id ?? null;

  if (source === 'item_object') {
    if (!item_id || !object_id) return null;
    const row = await getObjectSetting({ key, item_id, object_id });
    return extractValue(row);
  }
  if (source === 'item') {
    if (!item_id) return null;
    const row = await getObjectSetting({ key, item_id, object_id: null });
    return extractValue(row);
  }
  if (source === 'object') {
    if (!object_id) return null;
    const row = await getObjectSetting({ key, item_id: null, object_id });
    return extractValue(row);
  }
  return null;
}

function extractValue(
  row: { value_text?: string | null; value_num?: number | null; value_json?: JSONValue | null } | null
): JSONValue | null {
  if (!row) return null;
  if (row.value_text !== null && row.value_text !== undefined) return row.value_text;
  if (row.value_num !== null && row.value_num !== undefined) return row.value_num;
  if (row.value_json !== null && row.value_json !== undefined) return row.value_json;
  return null;
}
