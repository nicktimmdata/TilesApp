// property_defs DAO — global property registry. S6.5 stub: create + reads only.
// Update/delete deferred until a caller earns the surface (no consumer in M1
// per dec-0014; system pds are seeded via migrations 008-* in S6.6/S6.7).
//
// Storage model: see CONTEXT.md §4 + dec-0014 / ADR 0019.

import type { ID, ItemKind, JSONObject, JSONValue, PropertyDef, PropertyDefType } from '../types';
import { getDatabase } from './db';

// ── Test seam ───────────────────────────────────────────────────────────────
type DbHandle = Awaited<ReturnType<typeof getDatabase>>;
let testDb: DbHandle | null = null;
export function __setTestDb(db: DbHandle): void { testDb = db; }
export function __clearTestDb(): void { testDb = null; }
async function dbHandle(): Promise<DbHandle> {
  return testDb ?? (await getDatabase());
}

interface PropertyDefRow {
  id: string;
  name: string;
  type: string;
  validation: string | null;
  allowed_values: string | null;
  allowed_kinds: string;
  defaulted_active_kinds: string;
  is_system: number;
  parent_item_id: string | null;
  locked_to_parent: number;
  created_at: string;
}

function rowToPropertyDef(row: PropertyDefRow): PropertyDef {
  return {
    id: row.id,
    name: row.name,
    type: row.type as PropertyDefType,
    validation: row.validation ? (JSON.parse(row.validation) as JSONObject) : null,
    allowed_values: row.allowed_values ? (JSON.parse(row.allowed_values) as JSONValue[]) : null,
    allowed_kinds: JSON.parse(row.allowed_kinds) as ItemKind[],
    defaulted_active_kinds: JSON.parse(row.defaulted_active_kinds) as ItemKind[],
    is_system: row.is_system === 1,
    parent_item_id: row.parent_item_id,
    locked_to_parent: row.locked_to_parent === 1,
    created_at: row.created_at,
  };
}

export interface CreatePropertyDefInput {
  id: ID;
  name: string;
  type: PropertyDefType;
  validation?: JSONObject | null;
  allowed_values?: JSONValue[] | null;
  allowed_kinds?: ItemKind[];
  defaulted_active_kinds?: ItemKind[];
  is_system?: boolean;
  parent_item_id?: ID | null;
  locked_to_parent?: boolean;
  created_at?: string;
}

export async function createPropertyDef(input: CreatePropertyDefInput): Promise<PropertyDef> {
  const db = await dbHandle();
  const created_at = input.created_at ?? new Date().toISOString();
  const allowed_kinds = input.allowed_kinds ?? [];
  const defaulted_active_kinds = input.defaulted_active_kinds ?? [];
  const is_system = input.is_system ?? false;
  const parent_item_id = input.parent_item_id ?? null;
  const locked_to_parent = input.locked_to_parent ?? false;

  await db.runAsync(
    `INSERT INTO property_defs
       (id, name, type, validation, allowed_values, allowed_kinds, defaulted_active_kinds, is_system, parent_item_id, locked_to_parent, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    input.id,
    input.name,
    input.type,
    input.validation ? JSON.stringify(input.validation) : null,
    input.allowed_values ? JSON.stringify(input.allowed_values) : null,
    JSON.stringify(allowed_kinds),
    JSON.stringify(defaulted_active_kinds),
    is_system ? 1 : 0,
    parent_item_id,
    locked_to_parent ? 1 : 0,
    created_at
  );

  return {
    id: input.id,
    name: input.name,
    type: input.type,
    validation: input.validation ?? null,
    allowed_values: input.allowed_values ?? null,
    allowed_kinds,
    defaulted_active_kinds,
    is_system,
    parent_item_id,
    locked_to_parent,
    created_at,
  };
}

export async function getPropertyDefById(id: ID): Promise<PropertyDef | null> {
  const db = await dbHandle();
  const row = await db.getFirstAsync<PropertyDefRow>(
    'SELECT * FROM property_defs WHERE id = ?',
    id
  );
  return row ? rowToPropertyDef(row) : null;
}

export async function getPropertyDefByName(name: string): Promise<PropertyDef | null> {
  const db = await dbHandle();
  const row = await db.getFirstAsync<PropertyDefRow>(
    'SELECT * FROM property_defs WHERE name = ?',
    name
  );
  return row ? rowToPropertyDef(row) : null;
}

export interface ListPropertyDefsOptions {
  is_system?: boolean;
}

export async function listPropertyDefs(
  opts: ListPropertyDefsOptions = {}
): Promise<PropertyDef[]> {
  const db = await dbHandle();
  if (opts.is_system === undefined) {
    const rows = await db.getAllAsync<PropertyDefRow>(
      'SELECT * FROM property_defs ORDER BY name ASC'
    );
    return rows.map(rowToPropertyDef);
  }
  const rows = await db.getAllAsync<PropertyDefRow>(
    'SELECT * FROM property_defs WHERE is_system = ? ORDER BY name ASC',
    opts.is_system ? 1 : 0
  );
  return rows.map(rowToPropertyDef);
}

// User-created scoped property def. Defaults to locked_to_parent=true per
// dec-0025 — UI promotes to shared via Settings flip surface (post-Xc).
// Throws UNIQUE constraint violation if (name, parent_item_id) collides;
// caller surfaces a user-facing rename prompt.
export interface CreateScopedPropertyDefInput {
  id: ID;
  name: string;
  type: PropertyDefType;
  parent_item_id: ID;
  validation?: JSONObject | null;
  allowed_values?: JSONValue[] | null;
  allowed_kinds?: ItemKind[];
}

export async function createScoped(input: CreateScopedPropertyDefInput): Promise<PropertyDef> {
  return createPropertyDef({
    id: input.id,
    name: input.name,
    type: input.type,
    validation: input.validation,
    allowed_values: input.allowed_values,
    allowed_kinds: input.allowed_kinds ?? ['regular'],
    defaulted_active_kinds: [],
    is_system: false,
    parent_item_id: input.parent_item_id,
    locked_to_parent: true,
  });
}

// Returns all pds visible to the given itemId:
//   - shared-pool pds (parent_item_id IS NULL OR locked_to_parent = 0)
//   - pds scoped to this specific item
// Pass null for shared-pool-only (system pds + any flipped-to-share user pds).
export async function listForItem(itemId: ID | null): Promise<PropertyDef[]> {
  const db = await dbHandle();
  if (itemId === null) {
    const rows = await db.getAllAsync<PropertyDefRow>(
      `SELECT * FROM property_defs
        WHERE parent_item_id IS NULL OR locked_to_parent = 0
        ORDER BY name ASC`
    );
    return rows.map(rowToPropertyDef);
  }
  const rows = await db.getAllAsync<PropertyDefRow>(
    `SELECT * FROM property_defs
      WHERE parent_item_id IS NULL
         OR locked_to_parent = 0
         OR parent_item_id = ?
      ORDER BY name ASC`,
    itemId
  );
  return rows.map(rowToPropertyDef);
}
