// item_memberships DAO. Memberships are directed graph edges (parent → child),
// where parent must be an item with the 'list' behavior. See CONTEXT.md §3 #3
// and §4. Cycle detection lives in src/lib/cycleCheck.ts; this DAO calls it
// before any insert that could close a loop.

import type { ID, Item, ItemKind, ItemMembership, JSONObject } from '../types';
import { newId } from '../lib/id';
import { wouldCreateCycle } from '../lib/cycleCheck';
import { getDatabase } from './db';
import { getItemById } from './itemsDao';

export class MembershipError extends Error {
  constructor(
    message: string,
    public code:
      | 'parent_not_found'
      | 'parent_not_list'
      | 'child_not_found'
      | 'cycle'
      | 'duplicate'
  ) {
    super(message);
    this.name = 'MembershipError';
  }
}

interface MembershipRow {
  id: string;
  parent_id: string;
  child_id: string;
  sort_order: number;
  display_config: string | null;
  added_at: string;
}

function rowToMembership(row: MembershipRow): ItemMembership {
  return {
    id: row.id,
    parent_id: row.parent_id,
    child_id: row.child_id,
    sort_order: row.sort_order,
    display_config: row.display_config
      ? (JSON.parse(row.display_config) as JSONObject)
      : undefined,
    added_at: row.added_at,
  };
}

// Joined row from listChildren — both membership and child item columns.
interface ChildJoinRow {
  m_id: string;
  m_parent_id: string;
  m_child_id: string;
  m_sort_order: number;
  m_display_config: string | null;
  m_added_at: string;
  i_id: string;
  i_user_id: string;
  i_name: string;
  i_notes: string | null;
  i_behaviors: string;
  i_behavior_config: string;
  i_is_archived: number;
  i_kind: string;
  i_cloned_from_id: string | null;
  i_origin_id: string | null;
  i_original_slot: string | null;
  i_tracking_depth: number | null;
  i_created_at: string;
}

function joinRowToPair(r: ChildJoinRow): { membership: ItemMembership; item: Item } {
  return {
    membership: {
      id: r.m_id,
      parent_id: r.m_parent_id,
      child_id: r.m_child_id,
      sort_order: r.m_sort_order,
      display_config: r.m_display_config
        ? (JSON.parse(r.m_display_config) as JSONObject)
        : undefined,
      added_at: r.m_added_at,
    },
    item: {
      id: r.i_id,
      user_id: r.i_user_id,
      name: r.i_name,
      notes: r.i_notes,
      behaviors: JSON.parse(r.i_behaviors),
      behavior_config: JSON.parse(r.i_behavior_config) as JSONObject,
      is_archived: r.i_is_archived === 1,
      kind: r.i_kind as ItemKind,
      cloned_from_id: r.i_cloned_from_id,
      origin_id: r.i_origin_id,
      original_slot: r.i_original_slot,
      tracking_depth: r.i_tracking_depth,
      created_at: r.i_created_at,
    },
  };
}

export interface AddMembershipInput {
  parent_id: ID;
  child_id: ID;
  display_config?: JSONObject;
}

// Insert a parent→child edge. Validates: parent exists and has 'list'
// behavior; child exists; the edge would not create a cycle. sort_order
// defaults to max(sort_order)+1 within the parent's children.
export async function addMembership(
  input: AddMembershipInput
): Promise<ItemMembership> {
  const parent = await getItemById(input.parent_id);
  if (!parent) {
    throw new MembershipError(`Parent ${input.parent_id} not found`, 'parent_not_found');
  }
  if (!parent.behaviors.includes('list')) {
    throw new MembershipError(
      `Parent ${parent.name} is not a list`,
      'parent_not_list'
    );
  }
  const child = await getItemById(input.child_id);
  if (!child) {
    throw new MembershipError(`Child ${input.child_id} not found`, 'child_not_found');
  }

  if (await wouldCreateCycle(input.parent_id, input.child_id, getParentIds)) {
    throw new MembershipError(
      `Adding ${child.name} to ${parent.name} would create a cycle`,
      'cycle'
    );
  }

  const db = await getDatabase();

  // Reject duplicate edge — same parent/child pair shouldn't appear twice.
  // The DB has no UNIQUE constraint here; enforced in code.
  const existing = await db.getFirstAsync<{ id: string }>(
    'SELECT id FROM item_memberships WHERE parent_id = ? AND child_id = ?',
    input.parent_id,
    input.child_id
  );
  if (existing) {
    throw new MembershipError(
      `${child.name} is already in ${parent.name}`,
      'duplicate'
    );
  }

  const next = await db.getFirstAsync<{ next_order: number }>(
    'SELECT COALESCE(MAX(sort_order), -1) + 1 AS next_order FROM item_memberships WHERE parent_id = ?',
    input.parent_id
  );
  const sort_order = next?.next_order ?? 0;
  const id = newId();
  const added_at = new Date().toISOString();
  const display_config = input.display_config ?? undefined;

  await db.runAsync(
    `INSERT INTO item_memberships (id, parent_id, child_id, sort_order, display_config, added_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    id,
    input.parent_id,
    input.child_id,
    sort_order,
    display_config ? JSON.stringify(display_config) : null,
    added_at
  );

  return {
    id,
    parent_id: input.parent_id,
    child_id: input.child_id,
    sort_order,
    display_config,
    added_at,
  };
}

export async function removeMembership(id: ID): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM item_memberships WHERE id = ?', id);
}

// Drop the edge between a specific parent and child, regardless of how many
// times it's been re-added (the schema has no UNIQUE on the pair, so DELETE
// is the safe operation). Used by EditItem where the screen knows the
// (parent_id, child_id) pair but not the membership row id.
export async function removeMembershipByPair(
  parent_id: ID,
  child_id: ID
): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    'DELETE FROM item_memberships WHERE parent_id = ? AND child_id = ?',
    parent_id,
    child_id
  );
}

// Children of a list, joined with the child item row. Skips archived
// children. Ordered by sort_order, then added_at as a stable tiebreaker.
export async function listChildren(
  parent_id: ID
): Promise<Array<{ membership: ItemMembership; item: Item }>> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<ChildJoinRow>(
    `SELECT
       m.id AS m_id, m.parent_id AS m_parent_id, m.child_id AS m_child_id,
       m.sort_order AS m_sort_order, m.display_config AS m_display_config,
       m.added_at AS m_added_at,
       i.id AS i_id, i.user_id AS i_user_id, i.name AS i_name,
       i.notes AS i_notes, i.behaviors AS i_behaviors,
       i.behavior_config AS i_behavior_config,
       i.is_archived AS i_is_archived,
       i.kind AS i_kind,
       i.cloned_from_id AS i_cloned_from_id,
       i.origin_id AS i_origin_id,
       i.original_slot AS i_original_slot,
       i.tracking_depth AS i_tracking_depth,
       i.created_at AS i_created_at
     FROM item_memberships m
     JOIN items i ON i.id = m.child_id
     WHERE m.parent_id = ? AND i.is_archived = 0
     ORDER BY m.sort_order ASC, m.added_at ASC`,
    parent_id
  );
  return rows.map(joinRowToPair);
}

// The lists that contain this item (direct parents only). Skips archived
// parents. Ordered alphabetically — matches how Item Detail shows the
// "Lists this item is in" row.
export async function listParents(child_id: ID): Promise<Item[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{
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
  }>(
    `SELECT i.* FROM items i
     JOIN item_memberships m ON m.parent_id = i.id
     WHERE m.child_id = ? AND i.is_archived = 0
     ORDER BY i.name COLLATE NOCASE ASC`,
    child_id
  );
  return rows.map((r) => ({
    id: r.id,
    user_id: r.user_id,
    name: r.name,
    notes: r.notes,
    behaviors: JSON.parse(r.behaviors),
    behavior_config: JSON.parse(r.behavior_config) as JSONObject,
    is_archived: r.is_archived === 1,
    kind: r.kind as ItemKind,
    cloned_from_id: r.cloned_from_id,
    origin_id: r.origin_id,
    original_slot: r.original_slot,
    tracking_depth: r.tracking_depth,
    created_at: r.created_at,
  }));
}

// Low-level: parent ids of a given child. Used by cycleCheck via injection
// and exported for any future ancestor-walking caller.
export async function getParentIds(child_id: ID): Promise<ID[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ parent_id: string }>(
    'SELECT parent_id FROM item_memberships WHERE child_id = ?',
    child_id
  );
  return rows.map((r) => r.parent_id);
}

// Convenience used by ListDetail's "Add item" picker — returns the set of
// child_ids already under a parent so the picker can exclude them.
export async function getChildIdSet(parent_id: ID): Promise<Set<ID>> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ child_id: string }>(
    'SELECT child_id FROM item_memberships WHERE parent_id = ?',
    parent_id
  );
  return new Set(rows.map((r) => r.child_id));
}

// Re-exported so MembershipError can be imported from this module without
// reaching into deeper paths.
export { rowToMembership };
