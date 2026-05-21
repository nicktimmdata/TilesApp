// goalsDao — CRUD + lifecycle event writes + active-goal resolution.
//
// Mirrors dec-0014 item_properties cache pattern: every CRUD op opens one
// withTransactionAsync (unless caller passes skipTx) that (1) calls
// writePath.recordAction with skipTx=true AND a lifecycle_payload (emits one
// lifecycle row), (2) mutates the goals row directly. Goals table is a
// rebuildable cache atop goal_created/goal_updated/goal_archived events.
//
// Test seam (__setTestDb / __clearTestDb / db()) mirrors writePath.ts:9-23.
// Underscore-prefixed = test-only API.
//
// archived_at is NOT a column. Archive = DELETE row + emit goal_archived
// lifecycle. Past goals are reconstructable from the event log.

import type {
  Goal,
  GoalDirection,
  GoalLifecyclePayload,
  ID,
  JSONObject,
  Period,
} from '../types';
import { newId } from '../lib/id';
import { getDatabase } from './db';
import * as writePath from './writePath';

// ── Test seam ────────────────────────────────────────────────────────────────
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

// ── Input shapes ─────────────────────────────────────────────────────────────
export interface CreateGoalInput {
  item_id: ID;
  user_id: ID;
  name?: string | null;
  period: Period;
  target: number;
  direction: GoalDirection;
  starts_at?: string | null;
  ends_at?: string | null;
  is_default?: boolean;
  excused_mode_enabled?: boolean;
  skipTx?: boolean;
}

export interface UpdateGoalInput {
  goal_id: ID;
  user_id: ID;
  changes: Partial<
    Pick<
      Goal,
      | 'name'
      | 'period'
      | 'target'
      | 'direction'
      | 'starts_at'
      | 'ends_at'
      | 'is_default'
      | 'excused_mode_enabled'
    >
  >;
  skipTx?: boolean;
}

export interface ArchiveGoalInput {
  goal_id: ID;
  user_id: ID;
  skipTx?: boolean;
}

// ── DB row shape ─────────────────────────────────────────────────────────────
interface DbGoalRow {
  id: string;
  item_id: string;
  user_id: string;
  name: string | null;
  period: string;
  target: number;
  direction: string;
  starts_at: string | null;
  ends_at: string | null;
  is_default: number;
  excused_mode_enabled: number;
  created_at: string;
}

function rowToGoal(r: DbGoalRow): Goal {
  return {
    id: r.id,
    item_id: r.item_id,
    user_id: r.user_id,
    name: r.name,
    period: r.period as Period,
    target: r.target,
    direction: r.direction as GoalDirection,
    starts_at: r.starts_at,
    ends_at: r.ends_at,
    is_default: r.is_default === 1,
    excused_mode_enabled: r.excused_mode_enabled === 1,
    created_at: r.created_at,
  };
}

// ── CRUD ─────────────────────────────────────────────────────────────────────
export async function createGoal(input: CreateGoalInput): Promise<Goal> {
  const handle = await db();
  const goal: Goal = {
    id: newId(),
    item_id: input.item_id,
    user_id: input.user_id,
    name: input.name ?? null,
    period: input.period,
    target: input.target,
    direction: input.direction,
    starts_at: input.starts_at ?? null,
    ends_at: input.ends_at ?? null,
    is_default: input.is_default ?? false,
    excused_mode_enabled: input.excused_mode_enabled ?? false,
    created_at: new Date().toISOString(),
  };
  const payload: GoalLifecyclePayload = {
    action: 'goal_created',
    goal_id: goal.id,
    period: goal.period,
    target: goal.target,
    direction: goal.direction,
    starts_at: goal.starts_at,
    ends_at: goal.ends_at,
    is_default: goal.is_default,
    name: goal.name,
    excused_mode_enabled: goal.excused_mode_enabled,
  };
  const body = async () => {
    await writePath.recordAction({
      item_id: goal.item_id,
      user_id: goal.user_id,
      source: 'manual',
      lifecycle_payload: payload as unknown as JSONObject,
      skipTx: true,
    });
    await handle.runAsync(
      `INSERT INTO goals (id, item_id, user_id, name, period, target, direction, starts_at, ends_at, is_default, excused_mode_enabled, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      goal.id,
      goal.item_id,
      goal.user_id,
      goal.name,
      goal.period,
      goal.target,
      goal.direction,
      goal.starts_at,
      goal.ends_at,
      goal.is_default ? 1 : 0,
      goal.excused_mode_enabled ? 1 : 0,
      goal.created_at
    );
  };
  if (input.skipTx) await body();
  else await handle.withTransactionAsync(body);
  return goal;
}

export async function updateGoal(input: UpdateGoalInput): Promise<Goal> {
  const handle = await db();
  const existing = await handle.getFirstAsync<DbGoalRow>(
    `SELECT * FROM goals WHERE id = ?`,
    input.goal_id
  );
  if (!existing) throw new Error(`updateGoal: goal ${input.goal_id} not found`);

  const merged: Goal = {
    id: existing.id,
    item_id: existing.item_id,
    user_id: existing.user_id,
    name: input.changes.name ?? existing.name,
    period: (input.changes.period ?? existing.period) as Period,
    target: input.changes.target ?? existing.target,
    direction: (input.changes.direction ?? existing.direction) as GoalDirection,
    starts_at: input.changes.starts_at ?? existing.starts_at,
    ends_at: input.changes.ends_at ?? existing.ends_at,
    is_default: input.changes.is_default ?? existing.is_default === 1,
    excused_mode_enabled:
      input.changes.excused_mode_enabled ?? existing.excused_mode_enabled === 1,
    created_at: existing.created_at,
  };
  const payload: GoalLifecyclePayload = {
    action: 'goal_updated',
    goal_id: merged.id,
    changes: input.changes,
  };
  const body = async () => {
    await writePath.recordAction({
      item_id: merged.item_id,
      user_id: input.user_id,
      source: 'manual',
      lifecycle_payload: payload as unknown as JSONObject,
      skipTx: true,
    });
    await handle.runAsync(
      `UPDATE goals SET name=?, period=?, target=?, direction=?, starts_at=?, ends_at=?, is_default=?, excused_mode_enabled=? WHERE id=?`,
      merged.name,
      merged.period,
      merged.target,
      merged.direction,
      merged.starts_at,
      merged.ends_at,
      merged.is_default ? 1 : 0,
      merged.excused_mode_enabled ? 1 : 0,
      merged.id
    );
  };
  if (input.skipTx) await body();
  else await handle.withTransactionAsync(body);
  return merged;
}

export async function archiveGoal(input: ArchiveGoalInput): Promise<void> {
  const handle = await db();
  const existing = await handle.getFirstAsync<{ item_id: string }>(
    `SELECT item_id FROM goals WHERE id = ?`,
    input.goal_id
  );
  if (!existing) throw new Error(`archiveGoal: goal ${input.goal_id} not found`);
  const payload: GoalLifecyclePayload = {
    action: 'goal_archived',
    goal_id: input.goal_id,
  };
  const body = async () => {
    await writePath.recordAction({
      item_id: existing.item_id,
      user_id: input.user_id,
      source: 'manual',
      lifecycle_payload: payload as unknown as JSONObject,
      skipTx: true,
    });
    await handle.runAsync(`DELETE FROM goals WHERE id = ?`, input.goal_id);
  };
  if (input.skipTx) await body();
  else await handle.withTransactionAsync(body);
}

// ── Reads ────────────────────────────────────────────────────────────────────
export async function listGoalsForItem(item_id: ID): Promise<Goal[]> {
  const handle = await db();
  const rows = await handle.getAllAsync<DbGoalRow>(
    `SELECT * FROM goals WHERE item_id = ? ORDER BY created_at ASC`,
    item_id
  );
  return rows.map(rowToGoal);
}

// Active goal at `asof` (default = now):
//   1. Dated override: starts_at IS NULL OR starts_at <= now
//      AND ends_at IS NULL OR ends_at >= now
//      AND (starts_at IS NOT NULL OR ends_at IS NOT NULL)   ← excludes default
//      → most-recent created_at wins.
//   2. Else: is_default=1, most-recent created_at.
//   3. Else: null.
export async function getActiveGoal(
  item_id: ID,
  asof?: string
): Promise<Goal | null> {
  const handle = await db();
  const now = asof ?? new Date().toISOString();
  const overrideRow = await handle.getFirstAsync<DbGoalRow>(
    `SELECT * FROM goals
      WHERE item_id = ?
        AND (starts_at IS NULL OR starts_at <= ?)
        AND (ends_at   IS NULL OR ends_at   >= ?)
        AND (starts_at IS NOT NULL OR ends_at IS NOT NULL)
      ORDER BY created_at DESC LIMIT 1`,
    item_id,
    now,
    now
  );
  if (overrideRow) return rowToGoal(overrideRow);
  const defaultRow = await handle.getFirstAsync<DbGoalRow>(
    `SELECT * FROM goals WHERE item_id = ? AND is_default = 1 ORDER BY created_at DESC LIMIT 1`,
    item_id
  );
  return defaultRow ? rowToGoal(defaultRow) : null;
}
