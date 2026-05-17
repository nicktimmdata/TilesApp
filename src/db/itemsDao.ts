import type { SQLiteBindValue } from 'expo-sqlite';
import type { BehaviorName, ID, Item, ItemKind, JSONObject } from '../types';
import { newId } from '../lib/id';
import { getDatabase } from './db';

interface ItemRow {
  id: string;
  user_id: string;
  name: string;
  notes: string | null;
  behaviors: string;
  behavior_config: string;
  is_archived: number;
  kind: string;
  cloned_from_id: string | null;
  origin_id: string | null;
  original_slot: string | null;
  tracking_depth: number | null;
  created_at: string;
}

function rowToItem(row: ItemRow): Item {
  return {
    id: row.id,
    user_id: row.user_id,
    name: row.name,
    notes: row.notes,
    behaviors: JSON.parse(row.behaviors) as BehaviorName[],
    behavior_config: JSON.parse(row.behavior_config) as JSONObject,
    is_archived: row.is_archived === 1,
    kind: row.kind as ItemKind,
    cloned_from_id: row.cloned_from_id,
    origin_id: row.origin_id,
    original_slot: row.original_slot,
    tracking_depth: row.tracking_depth,
    created_at: row.created_at,
  };
}

export interface CreateItemInput {
  user_id: ID;
  name: string;
  notes?: string | null;
  behaviors?: BehaviorName[];
  behavior_config?: JSONObject;
}

export async function createItem(input: CreateItemInput): Promise<Item> {
  const db = await getDatabase();
  const id = newId();
  const created_at = new Date().toISOString();
  const behaviors = input.behaviors ?? [];
  const behavior_config = input.behavior_config ?? {};

  await db.runAsync(
    `INSERT INTO items (id, user_id, name, notes, behaviors, behavior_config, is_archived, created_at)
     VALUES (?, ?, ?, ?, ?, ?, 0, ?)`,
    id,
    input.user_id,
    input.name,
    input.notes ?? null,
    JSON.stringify(behaviors),
    JSON.stringify(behavior_config),
    created_at
  );

  return {
    id,
    user_id: input.user_id,
    name: input.name,
    notes: input.notes ?? null,
    behaviors,
    behavior_config,
    is_archived: false,
    kind: 'regular',
    cloned_from_id: null,
    origin_id: null,
    original_slot: null,
    tracking_depth: null,
    created_at,
  };
}

export async function getItemById(id: ID): Promise<Item | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<ItemRow>(
    'SELECT * FROM items WHERE id = ?',
    id
  );
  return row ? rowToItem(row) : null;
}

export interface ListItemsOptions {
  user_id: ID;
  include_archived?: boolean;
  // Decision 0005 — dashboard hides items assigned to Status=Done by default.
  // Set this on the dashboard query, NOT on add-to-list pickers (those need
  // every item, since "I want to add a Done item to a list" is valid).
  // Done is matched by literal label name; if the user renames it, the
  // hide-by-default no longer fires (acceptable per 0005).
  exclude_done?: boolean;
}

export async function listItems(opts: ListItemsOptions): Promise<Item[]> {
  const db = await getDatabase();
  const where: string[] = ['user_id = ?'];
  const params: SQLiteBindValue[] = [opts.user_id];

  if (!opts.include_archived) {
    where.push('is_archived = 0');
  }
  if (opts.exclude_done) {
    where.push(
      `id NOT IN (
         SELECT la.entity_id
         FROM label_assignments la
         JOIN labels l       ON l.id = la.label_id
         JOIN label_types lt ON lt.id = l.label_type_id
         WHERE la.entity_type = 'item'
           AND lt.name = 'status'
           AND l.name = 'Done'
       )`
    );
  }

  const sql = `SELECT * FROM items WHERE ${where.join(' AND ')} ORDER BY created_at DESC`;
  const rows = await db.getAllAsync<ItemRow>(sql, params);
  return rows.map(rowToItem);
}

export interface UpdateItemInput {
  id: ID;
  name?: string;
  notes?: string | null;
  behaviors?: BehaviorName[];
  behavior_config?: JSONObject;
}

export async function updateItem(input: UpdateItemInput): Promise<void> {
  const sets: string[] = [];
  const params: SQLiteBindValue[] = [];

  if (input.name !== undefined) {
    sets.push('name = ?');
    params.push(input.name);
  }
  if (input.notes !== undefined) {
    sets.push('notes = ?');
    params.push(input.notes);
  }
  if (input.behaviors !== undefined) {
    sets.push('behaviors = ?');
    params.push(JSON.stringify(input.behaviors));
  }
  if (input.behavior_config !== undefined) {
    sets.push('behavior_config = ?');
    params.push(JSON.stringify(input.behavior_config));
  }
  if (sets.length === 0) return;

  params.push(input.id);
  const db = await getDatabase();
  await db.runAsync(`UPDATE items SET ${sets.join(', ')} WHERE id = ?`, params);
}

export async function archiveItem(id: ID): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE items SET is_archived = 1 WHERE id = ?', id);
}

export async function unarchiveItem(id: ID): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('UPDATE items SET is_archived = 0 WHERE id = ?', id);
}

// Hard delete. CASCADE removes related action_logs, memberships, goals, and
// nulls the item_id on nfc_tags. Prefer archiveItem() for normal use.
export async function deleteItem(id: ID): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM items WHERE id = ?', id);
}
