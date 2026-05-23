import type { ActionLog, BehaviorName, EventType, ID, JSONObject, JSONValue, SourceName } from '../types';
import { getDatabase } from './db';

// Post-S6.6 action_logs DAO — READ helpers only. Writes go through
// src/db/writePath.ts (recordAction), which inlines the INSERT and the
// item_properties upsert in one transaction.

interface ActionLogRow {
  id: string;
  item_id: string;
  user_id: string;
  actioned_at: string;
  created_at: string;
  event_type: string;
  behavior: string | null;
  source: string;
  occurrence_id: string;
  property_def_id: string | null;
  value_text: string | null;
  value_num: number | null;
  value_date: string | null;
  value_json: string | null;
  payload: string | null;
}

function rowToActionLog(row: ActionLogRow): ActionLog {
  return {
    id: row.id,
    item_id: row.item_id,
    user_id: row.user_id,
    actioned_at: row.actioned_at,
    created_at: row.created_at,
    event_type: row.event_type as EventType,
    behavior: row.behavior as BehaviorName | null,
    source: row.source as SourceName,
    occurrence_id: row.occurrence_id,
    property_def_id: row.property_def_id,
    value_text: row.value_text,
    value_num: row.value_num,
    value_date: row.value_date,
    value_json: row.value_json ? (JSON.parse(row.value_json) as JSONValue) : null,
    payload: row.payload ? (JSON.parse(row.payload) as JSONObject) : null,
  };
}

// ── Test seam ────────────────────────────────────────────────────────────────
// Production: db handle resolves via getDatabase(). Tests: inject a
// better-sqlite3 adapter via __setTestDb() so read helpers hit the same
// in-memory DB writePath wrote to. Underscore-prefixed = test-only API.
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

// Total log count for one item — used by the QuickActionSheet stats line
// (CONTEXT.md gestures, decision 0006). The (item_id, actioned_at) index
// covers it.
export async function countByItemId(item_id: ID): Promise<number> {
  const handle = await db();
  const row = await handle.getFirstAsync<{ n: number }>(
    'SELECT COUNT(*) AS n FROM action_logs WHERE item_id = ?',
    item_id
  );
  return row?.n ?? 0;
}

// Latest action per item, keyed by item_id. Items with no logs are absent.
// Uses the (item_id, actioned_at) index. event_type is not filtered — the
// latest row of ANY type is returned (consumer interprets).
export async function getLatestActionByItemIds(
  item_ids: ID[]
): Promise<Map<ID, ActionLog>> {
  if (item_ids.length === 0) return new Map();
  const handle = await db();
  const placeholders = item_ids.map(() => '?').join(',');
  const rows = await handle.getAllAsync<ActionLogRow>(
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

export interface RecentLogRow extends ActionLog {
  item_name: string | null;
  pd_name: string | null;
}

// Recent logs joined with item name + property_def name for the debug
// Activity Log surface (GlobalSettings → Activity log). DESC by created_at
// so newest is first.
export async function listRecentLogs(limit = 50): Promise<RecentLogRow[]> {
  const handle = await db();
  const rows = await handle.getAllAsync<ActionLogRow & { item_name: string | null; pd_name: string | null }>(
    `SELECT a.*, i.name AS item_name, p.name AS pd_name FROM action_logs a
     LEFT JOIN items i ON i.id = a.item_id
     LEFT JOIN property_defs p ON p.id = a.property_def_id
     ORDER BY a.created_at DESC
     LIMIT ?`,
    limit
  );
  return rows.map((r) => ({ ...rowToActionLog(r), item_name: r.item_name, pd_name: r.pd_name }));
}

// Per-item paginated history feed — used by ItemHistory screen. Joins
// property_defs for field_set rendering; item_name is redundant (one item)
// but keeps the row shape compatible with the RecentLogRow formatter so
// ItemHistory and Activity Log share one render path. DESC by actioned_at.
export async function listByItem(
  item_id: ID,
  options: { limit?: number; offset?: number } = {}
): Promise<RecentLogRow[]> {
  const limit = options.limit ?? 200;
  const offset = options.offset ?? 0;
  const handle = await db();
  const rows = await handle.getAllAsync<ActionLogRow & { item_name: string | null; pd_name: string | null }>(
    `SELECT a.*, i.name AS item_name, p.name AS pd_name FROM action_logs a
     LEFT JOIN items i ON i.id = a.item_id
     LEFT JOIN property_defs p ON p.id = a.property_def_id
     WHERE a.item_id = ?
     ORDER BY a.actioned_at DESC
     LIMIT ? OFFSET ?`,
    item_id,
    limit,
    offset
  );
  return rows.map((r) => ({ ...rowToActionLog(r), item_name: r.item_name, pd_name: r.pd_name }));
}

// All field_set rows in actioned_at ASC order — used by the rebuild canary
// (replay logs into item_properties cache). NOT a hot path — fine for full
// scans at canary time.
export async function listFieldSetRows(): Promise<ActionLog[]> {
  const handle = await db();
  const rows = await handle.getAllAsync<ActionLogRow>(
    `SELECT * FROM action_logs WHERE event_type = 'field_set' ORDER BY actioned_at ASC`
  );
  return rows.map(rowToActionLog);
}
