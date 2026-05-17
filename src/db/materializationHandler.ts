import type { ID } from '../types';
import { getDatabase } from './db';
import * as itemsDao from './itemsDao';

// ── Test seam ───────────────────────────────────────────────────────────────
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

// ── Global queue (dec-0023 §key_locks "Queue scope = global") ───────────────
// Single Promise-chain serializer across ALL origins. Per-origin parallel
// queues FORECLOSED for M1 (single-user local-first, zero contention to
// localize). Sequential processing per JS event-loop — each enqueue()d fn
// awaits the prior chain link before proceeding.
//
// Errors propagate per-call but do NOT break the chain (.catch swallows after
// rethrow so subsequent enqueues remain serialized).
let queue: Promise<unknown> = Promise.resolve();

function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const next = queue.then(fn, fn); // run regardless of prior failure
  // Keep the chain serialized but swallow errors on the shared variable so a
  // single failure doesn't poison subsequent enqueues. Callers still get the
  // rejection via the returned promise.
  queue = next.then(
    () => undefined,
    () => undefined
  );
  return next;
}

// Test-only: drop the in-flight chain. Use in test teardown to avoid cross-
// test contamination of pending materialize calls.
export function __resetQueue(): void {
  queue = Promise.resolve();
}

// ── Idempotency scan (dec-0023 §key_locks "Idempotency check = event-log scan") ──
//
// Conceptual idempotency key = (origin_id, rule_id, original_slot) triplet —
// it's what defines "a slot." Persisted + scanned key = (rule_id, slot) pair
// by design: dec-0023 locks the lifecycle:cloned payload as {mode, rule_id,
// original_slot} (line 17) + the index on the same pair (line 14). origin_id
// is intentionally NOT in payload/index because:
//   1. rule_ids are UUID v4 fragment ids minted per pd-recurrence array
//      element (dec-0019 amendment 2026-05-16) — unique per origin by birth.
//   2. Global Promise-chain queue is the race guard (dec-0023 line 12). No
//      DB-level constraint backstop needed; serialization is the primitive.
//   3. Origin traceback always available via items.origin_id on the returned
//      child row — no need to re-derive from the event.
// The triplet language in dec-0023 §key_locks line 11 describes the
// conceptual discriminator, not a SQL filter spec.
async function scanForExistingMaterialization(
  rule_id: string,
  original_slot: string
): Promise<ID | null> {
  const handle = await dbHandle();
  // The scan target is the lifecycle:cloned event itself (not the child item)
  // — we look for the durable record per dec-0023, then return its item_id.
  const row = await handle.getFirstAsync<{ item_id: string }>(
    `SELECT item_id FROM action_logs
      WHERE event_type = 'lifecycle'
        AND json_extract(payload, '$.mode') = 'materialize_occurrence'
        AND json_extract(payload, '$.rule_id') = ?
        AND json_extract(payload, '$.original_slot') = ?
      LIMIT 1`,
    rule_id,
    original_slot
  );
  return row ? row.item_id : null;
}

export interface MaterializeIfNeededInput {
  user_id: ID;
  origin_id: ID;
  rule_id: string;
  original_slot: string; // ISO 8601 datetime; the frozen rule-slot.
}

// Returns the occurrence child item_id for (origin_id, rule_id, original_slot).
// Creates one if it doesn't exist; returns existing one if it does.
//
// Atomicity: scan → maybe-INSERT lives inside the global queue's critical
// section. Concurrent callers see consistent state because all enqueue on the
// same chain (JS event-loop = single-threaded).
//
// The child INSERT + lifecycle:cloned event write happen inside writePath's
// SQLite transaction (transitively via itemsDao.clone); the queue serializes
// the *scan→maybe-clone* sequence so two concurrent callers never both pass
// the scan-miss check.
export async function materializeIfNeeded(
  input: MaterializeIfNeededInput
): Promise<ID> {
  return enqueue(async () => {
    const existing = await scanForExistingMaterialization(
      input.rule_id,
      input.original_slot
    );
    if (existing) return existing;

    const child = await itemsDao.clone(input.origin_id, 'materialize_occurrence', {
      user_id: input.user_id,
      original_slot: input.original_slot,
      rule_id: input.rule_id,
    });
    return child.id;
  });
}
