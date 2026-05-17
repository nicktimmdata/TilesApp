import type { ID, JSONValue, ObjectSetting } from '../types';
import { newId } from '../lib/id';
import { getDatabase } from './db';

// ── Test seam (mirrors templatesDao pattern) ─────────────────────────────
type DbHandle = Awaited<ReturnType<typeof getDatabase>>;
let testDb: DbHandle | null = null;
export function __setTestDb(db: DbHandle): void {
  testDb = db;
}
export function __clearTestDb(): void {
  testDb = null;
}
async function db(): Promise<DbHandle> {
  return testDb ?? (await getDatabase());
}

interface ObjectSettingRow {
  id: string;
  key: string;
  value_text: string | null;
  value_num: number | null;
  value_json: string | null;
  item_id: string | null;
  object_id: string | null;
  created_at: string;
}

function rowToObjectSetting(row: ObjectSettingRow): ObjectSetting {
  return {
    id: row.id,
    key: row.key,
    value_text: row.value_text,
    value_num: row.value_num,
    value_json: row.value_json ? (JSON.parse(row.value_json) as JSONValue) : null,
    item_id: row.item_id,
    object_id: row.object_id,
    created_at: row.created_at,
  };
}

export interface UpsertObjectSettingInput {
  key: string;
  item_id: ID | null;
  object_id: ID | null;
  value_text?: string | null;
  value_num?: number | null;
  value_json?: JSONValue | null;
  created_at?: string;
}

export async function upsert(input: UpsertObjectSettingInput): Promise<ObjectSetting> {
  const valuesProvided = [
    input.value_text !== undefined && input.value_text !== null,
    input.value_num !== undefined && input.value_num !== null,
    input.value_json !== undefined && input.value_json !== null,
  ].filter(Boolean).length;
  if (valuesProvided !== 1) {
    throw new Error(
      `objectSettingsDao.upsert: exactly one of value_text/value_num/value_json must be set (got ${valuesProvided})`
    );
  }
  if (input.item_id === null && input.object_id === null) {
    throw new Error(
      `objectSettingsDao.upsert: scope required — at least one of item_id or object_id must be non-null`
    );
  }
  const handle = await db();
  const existing = await get({
    key: input.key,
    item_id: input.item_id,
    object_id: input.object_id,
  });
  const created_at = existing?.created_at ?? input.created_at ?? new Date().toISOString();
  const id = existing?.id ?? newId();
  const value_text = input.value_text ?? null;
  const value_num = input.value_num ?? null;
  const value_json_str =
    input.value_json !== undefined && input.value_json !== null
      ? JSON.stringify(input.value_json)
      : null;

  if (existing) {
    await handle.runAsync(
      `UPDATE object_settings
          SET value_text = ?, value_num = ?, value_json = ?
        WHERE id = ?`,
      value_text,
      value_num,
      value_json_str,
      id
    );
  } else {
    await handle.runAsync(
      `INSERT INTO object_settings
         (id, key, value_text, value_num, value_json, item_id, object_id, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      id,
      input.key,
      value_text,
      value_num,
      value_json_str,
      input.item_id,
      input.object_id,
      created_at
    );
  }

  return {
    id,
    key: input.key,
    value_text,
    value_num,
    value_json: input.value_json ?? null,
    item_id: input.item_id,
    object_id: input.object_id,
    created_at,
  };
}

export interface GetObjectSettingFilter {
  key: string;
  item_id: ID | null;
  object_id: ID | null;
}

// SQLite-friendly NULL-aware match: `WHERE col IS ?` works with null params.
export async function get(filter: GetObjectSettingFilter): Promise<ObjectSetting | null> {
  const handle = await db();
  const row = await handle.getFirstAsync<ObjectSettingRow>(
    `SELECT id, key, value_text, value_num, value_json, item_id, object_id, created_at
       FROM object_settings
      WHERE key = ?
        AND item_id IS ?
        AND object_id IS ?`,
    filter.key,
    filter.item_id,
    filter.object_id
  );
  return row ? rowToObjectSetting(row) : null;
}

export async function deleteByItem(item_id: ID): Promise<void> {
  const handle = await db();
  await handle.runAsync(`DELETE FROM object_settings WHERE item_id = ?`, item_id);
}

export async function deleteByObject(object_id: ID): Promise<void> {
  const handle = await db();
  await handle.runAsync(`DELETE FROM object_settings WHERE object_id = ?`, object_id);
}
