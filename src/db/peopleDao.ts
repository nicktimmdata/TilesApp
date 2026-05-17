import type { SQLiteBindValue } from 'expo-sqlite';
import type { ID, Person } from '../types';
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

interface PersonRow {
  id: string;
  display_name: string;
  color: string | null;
  user_id: string | null;
  is_self: number;
  created_at: string;
}

function rowToPerson(row: PersonRow): Person {
  return {
    id: row.id,
    display_name: row.display_name,
    color: row.color,
    user_id: row.user_id,
    is_self: row.is_self === 1,
    created_at: row.created_at,
  };
}

export interface CreatePersonInput {
  id: ID;
  display_name: string;
  color?: string | null;
  user_id?: ID | null;
  is_self: boolean;
  created_at?: string;
}

export async function create(input: CreatePersonInput): Promise<Person> {
  const handle = await db();
  const created_at = input.created_at ?? new Date().toISOString();
  await handle.runAsync(
    `INSERT INTO people (id, display_name, color, user_id, is_self, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    input.id,
    input.display_name,
    input.color ?? null,
    input.user_id ?? null,
    input.is_self ? 1 : 0,
    created_at
  );
  return {
    id: input.id,
    display_name: input.display_name,
    color: input.color ?? null,
    user_id: input.user_id ?? null,
    is_self: input.is_self,
    created_at,
  };
}

export async function getById(id: ID): Promise<Person | null> {
  const handle = await db();
  const row = await handle.getFirstAsync<PersonRow>(
    `SELECT id, display_name, color, user_id, is_self, created_at
       FROM people WHERE id = ?`,
    id
  );
  return row ? rowToPerson(row) : null;
}

export async function list(): Promise<Person[]> {
  const handle = await db();
  const rows = await handle.getAllAsync<PersonRow>(
    `SELECT id, display_name, color, user_id, is_self, created_at
       FROM people ORDER BY created_at ASC, id ASC`
  );
  return rows.map(rowToPerson);
}

export interface UpdatePersonInput {
  display_name?: string;
  color?: string | null;
}

export async function update(id: ID, input: UpdatePersonInput): Promise<void> {
  const handle = await db();
  const sets: string[] = [];
  const params: SQLiteBindValue[] = [];
  if (input.display_name !== undefined) {
    sets.push('display_name = ?');
    params.push(input.display_name);
  }
  if (input.color !== undefined) {
    sets.push('color = ?');
    params.push(input.color);
  }
  if (sets.length === 0) return;
  params.push(id);
  await handle.runAsync(`UPDATE people SET ${sets.join(', ')} WHERE id = ?`, ...params);
}

// eslint-disable-next-line @typescript-eslint/no-restricted-syntax
async function deletePerson(id: ID): Promise<void> {
  const handle = await db();
  await handle.runAsync(`DELETE FROM people WHERE id = ?`, id);
}

export { deletePerson as delete };
