// Labels DAO — three-layer pattern (label_types → labels → label_assignments).
// See CONTEXT.md §3 #5, §4, and decisions/0001..0002 + 0004..0006.
//
// User-facing copy ("Tags", "Priority", "Status") never appears here — those
// translations live in the screens. This DAO speaks the schema's language:
// label_types.name is 'tag' | 'priority' | 'status' | (user-added).

import type {
  EntityType,
  ID,
  Label,
  LabelAssignment,
  LabelType,
} from '../types';
import { newId } from '../lib/id';
import { planLabelToggle } from '../lib/labelAssignment';
import { getDatabase } from './db';

interface LabelTypeRow {
  id: string;
  user_id: string;
  name: string;
  allows_multiple: number;
  applies_to: string;
  display_context: string;
  is_system: number;
  created_at: string;
}

interface LabelRow {
  id: string;
  user_id: string;
  label_type_id: string;
  name: string;
  color: string | null;
  icon: string | null;
  sort_order: number;
  created_at: string;
}

interface AssignmentRow {
  label_id: string;
  entity_id: string;
  entity_type: string;
  assigned_at: string;
}

function rowToLabelType(row: LabelTypeRow): LabelType {
  return {
    id: row.id,
    user_id: row.user_id,
    name: row.name,
    allows_multiple: row.allows_multiple === 1,
    applies_to: JSON.parse(row.applies_to) as EntityType[],
    display_context: JSON.parse(row.display_context) as string[],
    is_system: row.is_system === 1,
    created_at: row.created_at,
  };
}

function rowToLabel(row: LabelRow): Label {
  return {
    id: row.id,
    user_id: row.user_id,
    label_type_id: row.label_type_id,
    name: row.name,
    color: row.color,
    icon: row.icon,
    sort_order: row.sort_order,
    created_at: row.created_at,
  };
}

function rowToAssignment(row: AssignmentRow): LabelAssignment {
  return {
    label_id: row.label_id,
    entity_id: row.entity_id,
    entity_type: row.entity_type as EntityType,
    assigned_at: row.assigned_at,
  };
}

// ── label_types ─────────────────────────────────────────────────────────

export async function listLabelTypes(user_id: ID): Promise<LabelType[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<LabelTypeRow>(
    'SELECT * FROM label_types WHERE user_id = ? ORDER BY name ASC',
    user_id
  );
  return rows.map(rowToLabelType);
}

export async function getLabelTypeByName(
  user_id: ID,
  name: string
): Promise<LabelType | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<LabelTypeRow>(
    'SELECT * FROM label_types WHERE user_id = ? AND name = ?',
    user_id,
    name
  );
  return row ? rowToLabelType(row) : null;
}

export async function getLabelTypeById(id: ID): Promise<LabelType | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<LabelTypeRow>(
    'SELECT * FROM label_types WHERE id = ?',
    id
  );
  return row ? rowToLabelType(row) : null;
}

// ── labels ──────────────────────────────────────────────────────────────

export async function listLabelsByType(label_type_id: ID): Promise<Label[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<LabelRow>(
    'SELECT * FROM labels WHERE label_type_id = ? ORDER BY sort_order ASC, name COLLATE NOCASE ASC',
    label_type_id
  );
  return rows.map(rowToLabel);
}

export async function listAllLabels(user_id: ID): Promise<Label[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<LabelRow>(
    'SELECT * FROM labels WHERE user_id = ? ORDER BY sort_order ASC, name COLLATE NOCASE ASC',
    user_id
  );
  return rows.map(rowToLabel);
}

export async function getLabelById(id: ID): Promise<Label | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<LabelRow>(
    'SELECT * FROM labels WHERE id = ?',
    id
  );
  return row ? rowToLabel(row) : null;
}

export interface CreateLabelInput {
  user_id: ID;
  label_type_id: ID;
  name: string;
  color?: string | null;
  icon?: string | null;
}

export async function createLabel(input: CreateLabelInput): Promise<Label> {
  const db = await getDatabase();
  const id = newId();
  const created_at = new Date().toISOString();
  const next = await db.getFirstAsync<{ next_order: number }>(
    'SELECT COALESCE(MAX(sort_order), -1) + 1 AS next_order FROM labels WHERE label_type_id = ?',
    input.label_type_id
  );
  const sort_order = next?.next_order ?? 0;

  await db.runAsync(
    `INSERT INTO labels (id, user_id, label_type_id, name, color, icon, sort_order, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    input.user_id,
    input.label_type_id,
    input.name,
    input.color ?? null,
    input.icon ?? null,
    sort_order,
    created_at
  );

  return {
    id,
    user_id: input.user_id,
    label_type_id: input.label_type_id,
    name: input.name,
    color: input.color ?? null,
    icon: input.icon ?? null,
    sort_order,
    created_at,
  };
}

export interface UpdateLabelInput {
  id: ID;
  name?: string;
  color?: string | null;
}

export async function updateLabel(input: UpdateLabelInput): Promise<void> {
  const sets: string[] = [];
  const params: Array<string | null> = [];
  if (input.name !== undefined) {
    sets.push('name = ?');
    params.push(input.name);
  }
  if (input.color !== undefined) {
    sets.push('color = ?');
    params.push(input.color);
  }
  if (sets.length === 0) return;
  params.push(input.id);
  const db = await getDatabase();
  await db.runAsync(`UPDATE labels SET ${sets.join(', ')} WHERE id = ?`, params);
}

// CASCADE on label_assignments removes any references when a label is dropped.
export async function deleteLabel(id: ID): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM labels WHERE id = ?', id);
}

// ── label_assignments ──────────────────────────────────────────────────

export interface AssignedLabel extends Label {
  type_name: string;
}

// Bulk read for the dashboard. Returns a map keyed by entity_id; missing
// entries mean "no labels of any type assigned." Joins label_types so the
// caller can filter by type without a second round-trip.
export async function getAssignedLabelsByEntities(
  entity_ids: ID[],
  entity_type: EntityType
): Promise<Map<ID, AssignedLabel[]>> {
  const out = new Map<ID, AssignedLabel[]>();
  if (entity_ids.length === 0) return out;
  const db = await getDatabase();
  const placeholders = entity_ids.map(() => '?').join(',');
  const rows = await db.getAllAsync<LabelRow & { entity_id: string; type_name: string }>(
    `SELECT l.*, la.entity_id AS entity_id, lt.name AS type_name
     FROM label_assignments la
     JOIN labels l       ON l.id = la.label_id
     JOIN label_types lt ON lt.id = l.label_type_id
     WHERE la.entity_type = ?
       AND la.entity_id IN (${placeholders})
     ORDER BY lt.name ASC, l.sort_order ASC, l.name COLLATE NOCASE ASC`,
    entity_type,
    ...entity_ids
  );
  for (const r of rows) {
    const list = out.get(r.entity_id) ?? [];
    list.push({ ...rowToLabel(r), type_name: r.type_name });
    out.set(r.entity_id, list);
  }
  return out;
}

// Single-entity read used by detail/edit screens.
export async function getAssignedLabels(
  entity_id: ID,
  entity_type: EntityType
): Promise<AssignedLabel[]> {
  const map = await getAssignedLabelsByEntities([entity_id], entity_type);
  return map.get(entity_id) ?? [];
}

// Apply a planLabelToggle result. The DAO is responsible for the SQL; the
// pure planner is the single source of truth for the "allows_multiple"
// semantics so the rule is unit-testable.
export interface ApplyToggleInput {
  entity_id: ID;
  entity_type: EntityType;
  toAdd: ID[];     // label_ids to add
  toRemove: ID[];  // label_ids to remove
  skipTx?: boolean;
}

export async function applyAssignmentToggle(input: ApplyToggleInput): Promise<void> {
  const db = await getDatabase();
  const body = async () => {
    for (const labelId of input.toRemove) {
      await db.runAsync(
        'DELETE FROM label_assignments WHERE label_id = ? AND entity_id = ? AND entity_type = ?',
        labelId,
        input.entity_id,
        input.entity_type
      );
    }
    const assigned_at = new Date().toISOString();
    for (const labelId of input.toAdd) {
      await db.runAsync(
        `INSERT OR IGNORE INTO label_assignments (label_id, entity_id, entity_type, assigned_at)
         VALUES (?, ?, ?, ?)`,
        labelId,
        input.entity_id,
        input.entity_type,
        assigned_at
      );
    }
  };
  if (input.skipTx) {
    await body();
  } else {
    await db.withTransactionAsync(body);
  }
}

// Convenience for screens — toggle one chip on a single (entity, label_type)
// pair. Reads the label_type's allows_multiple rule and the entity's existing
// assignments under that type, runs the planner, and commits.
export async function toggleLabelAssignment(args: {
  entity_id: ID;
  entity_type: EntityType;
  label_type_id: ID;
  target_label_id: ID;
  allows_multiple: boolean;
}): Promise<void> {
  const db = await getDatabase();
  // Existing assignments of this type only — radio replacement must not
  // touch labels of other types.
  const rows = await db.getAllAsync<{ label_id: string }>(
    `SELECT la.label_id
     FROM label_assignments la
     JOIN labels l ON l.id = la.label_id
     WHERE la.entity_id = ?
       AND la.entity_type = ?
       AND l.label_type_id = ?`,
    args.entity_id,
    args.entity_type,
    args.label_type_id
  );
  const current = rows.map((r) => r.label_id);
  const plan = planLabelToggle({
    current,
    target: args.target_label_id,
    allowsMultiple: args.allows_multiple,
  });
  await applyAssignmentToggle({
    entity_id: args.entity_id,
    entity_type: args.entity_type,
    toAdd: plan.toAdd,
    toRemove: plan.toRemove,
  });
}

// Re-export so screens don't reach across modules.
export { rowToAssignment };
