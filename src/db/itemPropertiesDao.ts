// item_properties DAO — read-only stub in S6.5.
// Writes land in S6.6 under the uniform write path (every user action mints an
// occurrence_id, writes N field_set rows to action_logs, upserts item_properties
// per row). Writing here without the event-log path would violate dec-0014's
// write-path invariant — see inv-001 in docs/invariants.md.

import type { ID, ItemProperty, JSONValue } from '../types';
import { getDatabase } from './db';

interface ItemPropertyRow {
  item_id: string;
  property_def_id: string;
  value_text: string | null;
  value_num: number | null;
  value_date: string | null;
  value_json: string | null;
  updated_at: string;
}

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

export async function getItemProperty(
  item_id: ID,
  property_def_id: ID
): Promise<ItemProperty | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<ItemPropertyRow>(
    'SELECT * FROM item_properties WHERE item_id = ? AND property_def_id = ?',
    item_id,
    property_def_id
  );
  return row ? rowToItemProperty(row) : null;
}

export async function listItemProperties(item_id: ID): Promise<ItemProperty[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<ItemPropertyRow>(
    'SELECT * FROM item_properties WHERE item_id = ? ORDER BY property_def_id ASC',
    item_id
  );
  return rows.map(rowToItemProperty);
}
