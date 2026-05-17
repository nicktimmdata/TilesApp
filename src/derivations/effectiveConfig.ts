import type { Derivation, JSONValue } from './types';
import type { JSONObject } from '../types';

// behavior_config key with 1-hop origin_id fallback (dec-0016 lineage rule).
// Read order:
//   1. item.behavior_config[behavior][key]
//   2. items.behavior_config[behavior][key] WHERE id = item.origin_id
//   3. null
// One hop only — no multi-level walk. Multi-level enforcement, when needed,
// lives in write-time cascade per dec-0016 §key_locks.
export const effectiveConfig: Derivation<JSONValue | null, [behavior: string, key: string]> = {
  name: 'effectiveConfig',
  appliesTo: [], // universal
  dependsOn: ['items', 'behavior_config'],
  compute: async (item, ctx, behavior, key) => {
    const own = readKey(item.behavior_config, behavior, key);
    if (own !== undefined) return own;

    if (!item.origin_id) return null;

    const parent = await ctx.db.getFirstAsync<{ behavior_config: string }>(
      'SELECT behavior_config FROM items WHERE id = ?',
      item.origin_id
    );
    if (!parent) return null;

    const parentConfig = JSON.parse(parent.behavior_config) as JSONObject;
    const inherited = readKey(parentConfig, behavior, key);
    return inherited ?? null;
  },
};

function readKey(config: JSONObject, behavior: string, key: string): JSONValue | undefined {
  const branch = config[behavior];
  if (!branch || typeof branch !== 'object' || Array.isArray(branch)) return undefined;
  const v = (branch as JSONObject)[key];
  return v as JSONValue | undefined;
}
