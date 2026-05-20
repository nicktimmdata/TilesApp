import type { SQLiteBindValue } from 'expo-sqlite';
import type {
  BehaviorName,
  CascadeDeleteOptions,
  CascadeEditOptions,
  CloneMode,
  ID,
  Item,
  ItemKind,
  JSONObject,
  LifecycleClonedPayload,
} from '../types';
import { newId } from '../lib/id';
import { regenBehaviorConfig } from './behaviorConfigCache';
import { getDatabase } from './db';
import * as templatesDao from './templatesDao';
import * as writePath from './writePath';

// ── Test seam (parity w/ writePath / templatesDao) ──────────────────────────
type DbHandle = Awaited<ReturnType<typeof getDatabase>>;
let testDb: DbHandle | null = null;
export function __setTestDb(db: DbHandle): void {
  testDb = db;
}
export function __clearTestDb(): void {
  testDb = null;
}
async function dbHandle(): Promise<DbHandle> {
  return testDb ?? (await getDatabase());
}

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
  const db = await dbHandle();
  const id = newId();
  const created_at = new Date().toISOString();
  const behaviors = input.behaviors ?? [];
  const behavior_config = input.behavior_config ?? {};

  // R4 chokepoint (NS-5 "constraints in code") — CR4 carve-out: createItem
  // does NOT call regenBehaviorConfig. At INSERT time the new id has zero
  // item_properties rows, so regen would either harmlessly rewrite
  // behavior_config to '{}' (same as the modern-path default) or clobber an
  // explicit seed — legacy direct-behavior_config callers carry non-PD-mapped
  // shapes (e.g. {scheduled: {slots, rule_id, interval_ms}}) that have no
  // item_properties projection. recordAction's chokepoint catches all
  // pd-driven projections on the next write, which is the canonical path.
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
  const db = await dbHandle();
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
  const db = await dbHandle();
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
  const db = await dbHandle();
  await db.runAsync(`UPDATE items SET ${sets.join(', ')} WHERE id = ?`, params);

  // R4 chokepoint (NS-5): when behaviors[] changes, existing item_properties
  // re-project to a different behavior_config shape — regen rebuilds the
  // cache. SKIP when only name/notes change (no behavior_config impact).
  // SKIP when only behavior_config is set (legacy explicit override; regen
  // would clobber the intentional write).
  if (input.behaviors !== undefined) {
    await regenBehaviorConfig(input.id);
  }
}

// Archive cascade (F1 lock 2026-05-17 — dec-0016 Amendment).
// Flat `also_archive` ID list — UI carries all cascade policy (Scope-label
// walk, recursion, per-nested-list prompt). DAO just applies the flat list
// atomically in one transaction so partial archives don't survive a crash.
// Bare `archiveItem(id)` = parent only; backward-compatible.
export async function archiveItem(
  id: ID,
  options?: { also_archive?: ID[] }
): Promise<void> {
  const handle = await dbHandle();
  const also = options?.also_archive ?? [];
  await handle.withTransactionAsync(async () => {
    await handle.runAsync('UPDATE items SET is_archived = 1 WHERE id = ?', id);
    if (also.length > 0) {
      const placeholders = also.map(() => '?').join(', ');
      await handle.runAsync(
        `UPDATE items SET is_archived = 1 WHERE id IN (${placeholders})`,
        ...also
      );
    }
    // R4 chokepoint: no regen — is_archived flip has no behavior_config impact.
  });
}

export async function unarchiveItem(id: ID): Promise<void> {
  const db = await dbHandle();
  // R4 chokepoint: no regen — is_archived flip has no behavior_config impact.
  await db.runAsync('UPDATE items SET is_archived = 0 WHERE id = ?', id);
}

// Cascade-on-delete (foundation-split spec §Amendments 2026-05-17 line 207).
// Soft-delete = parent archived. Future materialized children archived
// regardless. Past children controlled by `past`; their action_logs
// controlled by `stats`.
//
// `now` is injectable for test determinism. Production callers omit; defaults
// to current ISO timestamp.
export interface CascadeDeleteOptionsInternal extends CascadeDeleteOptions {
  now?: string;
}

export async function deleteItem(
  id: ID,
  options: CascadeDeleteOptionsInternal
): Promise<void> {
  if (options.past === 'keep' && options.stats === 'drop') {
    throw new Error(
      'deleteItem: invalid combo. past=keep requires stats=preserve ' +
        '(do not drop stats of items you kept).'
    );
  }
  const handle = await dbHandle();
  const now = options.now ?? new Date().toISOString();

  await handle.withTransactionAsync(async () => {
    // R4 chokepoint: cascade-delete archival paths below SKIP regen — every
    // UPDATE in this tx flips only is_archived, no behavior_config impact.
    // 1. Archive the parent.
    await handle.runAsync('UPDATE items SET is_archived = 1 WHERE id = ?', id);

    // 2. Future materialized occurrences (kind='occurrence' AND original_slot > now)
    //    are archived regardless of options — they should not fire any more.
    await handle.runAsync(
      `UPDATE items
          SET is_archived = 1
        WHERE origin_id = ?
          AND kind = 'occurrence'
          AND original_slot > ?`,
      id,
      now
    );

    // 3. Past materialized occurrences: archived only if past='drop'.
    if (options.past === 'drop') {
      await handle.runAsync(
        `UPDATE items
            SET is_archived = 1
          WHERE origin_id = ?
            AND kind = 'occurrence'
            AND original_slot <= ?`,
        id,
        now
      );
    }

    // 4. Stats handling: only meaningful if past='drop'.
    if (options.past === 'drop' && options.stats === 'drop') {
      // Hard-delete action_logs for past occurrences of this lineage.
      await handle.runAsync(
        `DELETE FROM action_logs
          WHERE item_id IN (
            SELECT id FROM items
             WHERE origin_id = ?
               AND kind = 'occurrence'
               AND original_slot <= ?
          )`,
        id,
        now
      );
    }
  });
}

// ── Clone options ────────────────────────────────────────────────────────────

export interface CloneOptionsBase {
  user_id: ID;
}

export interface UseTemplateOptions extends CloneOptionsBase {
  // Optional: override child's name. Default = source's name.
  name?: string;
}

export interface DuplicateOptions extends CloneOptionsBase {
  name?: string;
}

export interface MaterializeOccurrenceOptions extends CloneOptionsBase {
  original_slot: string; // ISO 8601; REQUIRED for materialize_occurrence.
  rule_id: string;       // Fragment uuid from pd-recurrence.
}

export type CloneOptions =
  | UseTemplateOptions
  | DuplicateOptions
  | MaterializeOccurrenceOptions;

// 3-mode clone. Writes child row + ONE lifecycle:cloned event.
// Caller MUST inject test handles before calling under tests (itemsDao,
// templatesDao, writePath). In production, all three modules resolve to the
// same singleton expo-sqlite DB.
export async function clone(
  source_id: ID,
  mode: CloneMode,
  options: CloneOptions
): Promise<Item> {
  const source = await getItemById(source_id);
  if (!source) throw new Error(`clone: source item ${source_id} not found`);

  if (mode === 'materialize_occurrence') {
    const opts = options as MaterializeOccurrenceOptions;
    if (!opts.original_slot) {
      throw new Error('clone: materialize_occurrence requires original_slot');
    }
    if (!opts.rule_id) {
      throw new Error('clone: materialize_occurrence requires rule_id');
    }
  }

  const handle = await dbHandle();
  const child_id = newId();
  const created_at = new Date().toISOString();

  // Lineage cols:
  //   cloned_from_id = source.id always.
  //   origin_id      = source.origin_id ?? source.id (chains lineage).
  //   kind           = 'occurrence' iff mode='materialize_occurrence'.
  //   original_slot  = options.original_slot iff occurrence.
  const isOccurrence = mode === 'materialize_occurrence';
  const childKind: ItemKind = isOccurrence ? 'occurrence' : 'regular';
  const originId = source.origin_id ?? source.id;
  const original_slot = isOccurrence
    ? (options as MaterializeOccurrenceOptions).original_slot
    : null;
  const childName =
    (options as UseTemplateOptions | DuplicateOptions).name ?? source.name;

  // Compose lifecycle:cloned payload per CloneMode (dec-0019 amendment).
  // Explicit null for absent fields — LifecycleClonedPayload extends JSONObject
  // which forbids undefined values.
  const payload: LifecycleClonedPayload = isOccurrence
    ? {
        mode: 'materialize_occurrence',
        rule_id: (options as MaterializeOccurrenceOptions).rule_id,
        original_slot: original_slot!,
        source_item_id: null,
      }
    : { mode, source_item_id: source.id, rule_id: null, original_slot: null };

  // All three writes are atomic: INSERT items + lifecycle log + clone_count bump.
  // recordAction gets skipTx:true so it runs inside this outer transaction
  // rather than opening a nested one (SQLite disallows nested transactions).
  //
  // R4 chokepoint: no regen on the child INSERT below — the child inherits a
  // SNAPSHOT of source.behavior_config (intentional clone semantics) and has
  // zero item_properties yet. Same CR4 carve-out as createItem.
  await handle.withTransactionAsync(async () => {
    await handle.runAsync(
      `INSERT INTO items
         (id, user_id, name, notes, behaviors, behavior_config, is_archived,
          kind, cloned_from_id, origin_id, original_slot, tracking_depth, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, NULL, ?)`,
      child_id,
      options.user_id,
      childName,
      source.notes ?? null,
      JSON.stringify(source.behaviors),
      JSON.stringify(source.behavior_config),
      childKind,
      source.id,
      originId,
      original_slot,
      created_at
    );

    await writePath.recordAction({
      item_id: child_id,
      user_id: options.user_id,
      source: 'api',
      behavior: null,
      actioned_at: created_at,
      lifecycle_payload: payload as JSONObject,
      skipTx: true,
    });

    // clone_count bump (use-template + duplicate only; NOT materialize_occurrence).
    if (!isOccurrence) {
      const tpl = await templatesDao.getTemplateByItemId(source.id);
      if (tpl) {
        await templatesDao.bumpCloneCount(source.id, created_at);
      }
      // If duplicate-mode + source not a template, no bump. That's by design.
    }
  });

  const child = await getItemById(child_id);
  if (!child) throw new Error(`clone: failed to read back child ${child_id}`);
  return child;
}

// ── editAncestor ─────────────────────────────────────────────────────────────

export interface AncestorChange {
  name?: string;
  notes?: string | null;
  behaviors?: BehaviorName[];
  behavior_config?: JSONObject;
}

// Cascade-at-write (foundation-split §Amendments 2026-05-17 line 213).
// Apply `change` to ancestor + descendants per `cascade`. `cutoff` separates
// past from future; default = now().
export async function editAncestor(
  id: ID,
  change: AncestorChange,
  options: CascadeEditOptions
): Promise<void> {
  const handle = await dbHandle();
  const cutoff = options.cutoff ?? new Date().toISOString();

  const sets: string[] = [];
  const params: SQLiteBindValue[] = [];
  if (change.name !== undefined) {
    sets.push('name = ?');
    params.push(change.name);
  }
  if (change.notes !== undefined) {
    sets.push('notes = ?');
    params.push(change.notes);
  }
  if (change.behaviors !== undefined) {
    sets.push('behaviors = ?');
    params.push(JSON.stringify(change.behaviors));
  }
  if (change.behavior_config !== undefined) {
    sets.push('behavior_config = ?');
    params.push(JSON.stringify(change.behavior_config));
  }
  if (sets.length === 0) return;

  await handle.withTransactionAsync(async () => {
    // 1. Always update the ancestor itself.
    await handle.runAsync(
      `UPDATE items SET ${sets.join(', ')} WHERE id = ?`,
      [...params, id]
    );

    // R4 chokepoint (NS-5): regen if behaviors[] changed — re-projects
    // existing item_properties through the new behavior set. SKIP otherwise
    // (name/notes/behavior_config-only edits don't shift the projection;
    // behavior_config-only is a legacy explicit-override path).
    const needRegen = change.behaviors !== undefined;
    if (needRegen) {
      await regenBehaviorConfig(id);
    }

    if (options.cascade === 'none') return;

    // 2. Descendants — narrow by cascade mode.
    let descendantWhere: string;
    const descendantParams: SQLiteBindValue[] = [id];
    if (options.cascade === 'forward') {
      descendantWhere =
        `origin_id = ? AND kind = 'occurrence' AND original_slot > ?`;
      descendantParams.push(cutoff);
    } else {
      // 'all'
      descendantWhere = `origin_id = ? AND kind = 'occurrence'`;
    }

    await handle.runAsync(
      `UPDATE items SET ${sets.join(', ')} WHERE ${descendantWhere}`,
      [...params, ...descendantParams]
    );

    // Cascade-regen each descendant whose behaviors[] was just rewritten.
    if (needRegen) {
      const descendantRows = await handle.getAllAsync<{ id: string }>(
        `SELECT id FROM items WHERE ${descendantWhere}`,
        descendantParams
      );
      for (const row of descendantRows) {
        await regenBehaviorConfig(row.id);
      }
    }
  });
}
