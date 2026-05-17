import type { TemplateRow, ID } from '../types';
import { newId } from '../lib/id';
import { getDatabase } from './db';

// ── Test seam (matches writePath pattern from S6.6) ──────────────────────────
// Production: uses the singleton expo-sqlite DB via getDatabase().
// Tests: inject a better-sqlite3 adapter via __setTestDb() before calling.
// Underscore-prefixed = test-only API.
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

interface TemplateRowDb {
  id: string;
  item_id: string;
  clone_count: number;
  last_cloned_at: string | null;
  created_at: string;
}

function rowToTemplate(row: TemplateRowDb): TemplateRow {
  return {
    id: row.id,
    item_id: row.item_id,
    clone_count: row.clone_count,
    last_cloned_at: row.last_cloned_at,
    created_at: row.created_at,
  };
}

export async function getTemplateByItemId(item_id: ID): Promise<TemplateRow | null> {
  const handle = await db();
  const row = await handle.getFirstAsync<TemplateRowDb>(
    `SELECT id, item_id, clone_count, last_cloned_at, created_at
       FROM templates WHERE item_id = ?`,
    item_id
  );
  return row ? rowToTemplate(row) : null;
}

// Idempotent: if the item is already a template, returns the existing row
// rather than throwing on the UNIQUE(item_id) constraint.
export async function promoteToTemplate(item_id: ID): Promise<TemplateRow> {
  const existing = await getTemplateByItemId(item_id);
  if (existing) return existing;
  const handle = await db();
  const id = newId();
  const created_at = new Date().toISOString();
  await handle.runAsync(
    `INSERT INTO templates (id, item_id, clone_count, last_cloned_at, created_at)
     VALUES (?, ?, 0, NULL, ?)`,
    id,
    item_id,
    created_at
  );
  return { id, item_id, clone_count: 0, last_cloned_at: null, created_at };
}

export async function demoteFromTemplate(item_id: ID): Promise<void> {
  const handle = await db();
  await handle.runAsync(`DELETE FROM templates WHERE item_id = ?`, item_id);
}

// Increment clone_count and set last_cloned_at. Caller passes the timestamp
// (typically the actioned_at of the lifecycle:cloned event) so this DAO has no
// implicit clock — keeps tests deterministic.
//
// Throws if the item is not a template. Callers MUST promoteToTemplate first
// for use-template clones, OR skip the bump for materialize_occurrence (which
// per spec does NOT bump clone_count regardless of template status).
export async function bumpCloneCount(item_id: ID, at: string): Promise<void> {
  const existing = await getTemplateByItemId(item_id);
  if (!existing) {
    throw new Error(`bumpCloneCount: item ${item_id} is not a template`);
  }
  const handle = await db();
  await handle.runAsync(
    `UPDATE templates
        SET clone_count = clone_count + 1,
            last_cloned_at = ?
      WHERE item_id = ?`,
    at,
    item_id
  );
}
