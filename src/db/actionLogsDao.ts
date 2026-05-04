import type {
  ActionLog,
  BehaviorName,
  ID,
  JSONObject,
  SourceName,
} from '../types';
import { newId } from '../lib/id';
import { getDatabase } from './db';

interface ActionLogRow {
  id: string;
  item_id: string;
  user_id: string;
  actioned_at: string;
  behavior: string;
  source: string;
  source_list_id: string | null;
  note: string | null;
  metadata: string | null;
}

function rowToActionLog(row: ActionLogRow): ActionLog {
  return {
    id: row.id,
    item_id: row.item_id,
    user_id: row.user_id,
    actioned_at: row.actioned_at,
    behavior: row.behavior as BehaviorName,
    source: row.source as SourceName,
    source_list_id: row.source_list_id,
    note: row.note,
    metadata: row.metadata
      ? (JSON.parse(row.metadata) as JSONObject)
      : undefined,
  };
}

export interface LogActionInput {
  item_id: ID;
  user_id: ID;
  behavior: BehaviorName;
  source: SourceName;
  source_list_id?: ID | null;
  note?: string | null;
  metadata?: JSONObject;
  actioned_at?: string;
}

export async function logAction(input: LogActionInput): Promise<ActionLog> {
  const db = await getDatabase();
  const id = newId();
  const actioned_at = input.actioned_at ?? new Date().toISOString();
  const metadata = input.metadata ? JSON.stringify(input.metadata) : null;

  await db.runAsync(
    `INSERT INTO action_logs (id, item_id, user_id, actioned_at, behavior, source, source_list_id, note, metadata)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    id,
    input.item_id,
    input.user_id,
    actioned_at,
    input.behavior,
    input.source,
    input.source_list_id ?? null,
    input.note ?? null,
    metadata
  );

  return {
    id,
    item_id: input.item_id,
    user_id: input.user_id,
    actioned_at,
    behavior: input.behavior,
    source: input.source,
    source_list_id: input.source_list_id ?? null,
    note: input.note ?? null,
    metadata: input.metadata,
  };
}

// Total log count for one item — used by the QuickActionSheet stats line
// (CONTEXT.md gestures, decision 0006). One round-trip; the
// (item_id, actioned_at) index covers it.
export async function countByItemId(item_id: ID): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ n: number }>(
    'SELECT COUNT(*) AS n FROM action_logs WHERE item_id = ?',
    item_id
  );
  return row?.n ?? 0;
}

// Latest action per item, keyed by item_id. Items with no logs are absent.
// Uses the (item_id, actioned_at DESC) index from migration 001.
export async function getLatestActionByItemIds(
  item_ids: ID[]
): Promise<Map<ID, ActionLog>> {
  if (item_ids.length === 0) return new Map();
  const db = await getDatabase();
  const placeholders = item_ids.map(() => '?').join(',');
  const rows = await db.getAllAsync<ActionLogRow>(
    `SELECT a.* FROM action_logs a
     JOIN (
       SELECT item_id, MAX(actioned_at) AS max_at
       FROM action_logs
       WHERE item_id IN (${placeholders})
       GROUP BY item_id
     ) m ON m.item_id = a.item_id AND m.max_at = a.actioned_at`,
    ...item_ids
  );
  const out = new Map<ID, ActionLog>();
  for (const r of rows) out.set(r.item_id, rowToActionLog(r));
  return out;
}
