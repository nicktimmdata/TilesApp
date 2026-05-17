import type { ID, ObjectRow } from '../types';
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

interface ObjectRowDb {
  id: string;
  type: string;
  name: string;
  user_id: string | null;
  created_at: string;
}

function rowToObject(row: ObjectRowDb): ObjectRow {
  return {
    id: row.id,
    type: row.type,
    name: row.name,
    user_id: row.user_id,
    created_at: row.created_at,
  };
}

export interface CreateObjectInput {
  id: ID;
  type: string;
  name: string;
  user_id?: ID | null;
  created_at?: string;
}

export async function create(input: CreateObjectInput): Promise<ObjectRow> {
  const handle = await db();
  const created_at = input.created_at ?? new Date().toISOString();
  await handle.runAsync(
    `INSERT INTO objects (id, type, name, user_id, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    input.id,
    input.type,
    input.name,
    input.user_id ?? null,
    created_at
  );
  return {
    id: input.id,
    type: input.type,
    name: input.name,
    user_id: input.user_id ?? null,
    created_at,
  };
}

export async function getById(id: ID): Promise<ObjectRow | null> {
  const handle = await db();
  const row = await handle.getFirstAsync<ObjectRowDb>(
    `SELECT id, type, name, user_id, created_at FROM objects WHERE id = ?`,
    id
  );
  return row ? rowToObject(row) : null;
}

export interface ListOptions {
  type?: string;
}

export async function list(opts: ListOptions = {}): Promise<ObjectRow[]> {
  const handle = await db();
  if (opts.type !== undefined) {
    const rows = await handle.getAllAsync<ObjectRowDb>(
      `SELECT id, type, name, user_id, created_at FROM objects
         WHERE type = ? ORDER BY created_at ASC, id ASC`,
      opts.type
    );
    return rows.map(rowToObject);
  }
  const rows = await handle.getAllAsync<ObjectRowDb>(
    `SELECT id, type, name, user_id, created_at FROM objects
       ORDER BY created_at ASC, id ASC`
  );
  return rows.map(rowToObject);
}

export interface UpdateObjectInput {
  name?: string;
}

export async function update(id: ID, input: UpdateObjectInput): Promise<void> {
  if (input.name === undefined) return;
  const handle = await db();
  await handle.runAsync(`UPDATE objects SET name = ? WHERE id = ?`, input.name, id);
}

async function deleteObject(id: ID): Promise<void> {
  const handle = await db();
  await handle.runAsync(`DELETE FROM objects WHERE id = ?`, id);
}

export { deleteObject as delete };
