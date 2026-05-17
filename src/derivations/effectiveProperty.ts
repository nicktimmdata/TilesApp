import type { Derivation, ID } from './types';
import type { ItemProperty, ItemKind, JSONValue } from '../types';

interface ItemPropertyRow {
  item_id: string;
  property_def_id: string;
  value_text: string | null;
  value_num: number | null;
  value_date: string | null;
  value_json: string | null;
  updated_at: string;
}

interface ItemOriginRow {
  id: string;
  origin_id: string | null;
  kind: ItemKind;
}

// item_properties value with origin_id walk + allowed_kinds gate.
//
// Walk order: item -> origin_id (1 hop) -> their origin_id (2 hops) -> ...
// until hit or chain exhausted. NO membership-tree walk (S6.5-prep
// 2026-05-15 property-inheritance-model loose lock — parent-list properties
// surface via render-time join, not stored child inheritance).
//
// allowed_kinds gate (dec-0013 Amendment 2026-05-14): before walking, check
// property_defs.allowed_kinds JSON. If item.kind not in allowed_kinds,
// return null immediately — the pd does not apply to this kind, no walk.
// Prevents pulling parent-only pds (e.g. pd-recurrence on a recurring
// parent — allowed_kinds=['regular']) onto kind='occurrence' children.
export const effectiveProperty: Derivation<ItemProperty | null, [pd_id: ID]> = {
  name: 'effectiveProperty',
  appliesTo: [],
  dependsOn: ['item_properties', 'items', 'property_defs'],
  compute: async (item, ctx, pd_id) => {
    const pd = await ctx.db.getFirstAsync<{ allowed_kinds: string }>(
      'SELECT allowed_kinds FROM property_defs WHERE id = ?',
      pd_id
    );
    if (!pd) return null;
    const allowed = JSON.parse(pd.allowed_kinds) as ItemKind[];
    if (!allowed.includes(item.kind)) return null;

    let cursorId: string | null = item.id;
    while (cursorId) {
      const row = await ctx.db.getFirstAsync<ItemPropertyRow>(
        'SELECT * FROM item_properties WHERE item_id = ? AND property_def_id = ?',
        cursorId,
        pd_id
      );
      if (row) return rowToItemProperty(row);

      const cursor: ItemOriginRow | null = await ctx.db.getFirstAsync<ItemOriginRow>(
        'SELECT id, origin_id, kind FROM items WHERE id = ?',
        cursorId
      );
      cursorId = cursor?.origin_id ?? null;
    }
    return null;
  },
};

function rowToItemProperty(row: ItemPropertyRow): ItemProperty {
  return {
    item_id: row.item_id,
    property_def_id: row.property_def_id,
    value_text: row.value_text,
    value_num: row.value_num,
    value_date: row.value_date,
    value_json: row.value_json ? (JSON.parse(row.value_json) as JSONValue) : null,
    updated_at: row.updated_at,
  };
}
