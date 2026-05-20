import type {
  RecordActionInput,
  RecordActionResult,
} from '../types';
import { newId } from '../lib/id';
import { getDatabase } from './db';
import { isProjectingPd, regenBehaviorConfig } from './behaviorConfigCache';

// ── Test seam ────────────────────────────────────────────────────────────────
// Production: writePath uses the singleton expo-sqlite DB via getDatabase().
// Tests: inject a better-sqlite3 adapter via __setTestDb() before calling.
// Underscore-prefixed = test-only API.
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

// Canonical write entry: every "I did this" action funnels through here.
//
// Contract (dec-0014 R' + storage unification 2026-05-14):
//   - One call = one occurrence_id (uuid v4).
//   - Each `fields` entry mints one action_logs row with event_type='field_set'
//     and exactly one of value_text/value_num/value_date/value_json populated.
//   - Each field_set row also upserts (item_id, property_def_id) into
//     item_properties — the cache is rebuildable from logs (rebuild canary
//     phase 1).
//   - If `lifecycle_payload` is set, writePath emits ONE lifecycle row with
//     payload set, NO field_set rows, and IGNORES the fields[] array.
//   - Empty `fields` + no `lifecycle_payload` = zero rows written.
//
// `pd-tap` injection (S6.5-prep line 109 "ALWAYS including a pd-tap row") is
// NOT implemented in S6.6 — pd-tap is occurrence-only and lands in S6.7's
// 008b_seed_pd_occurrence.sql alongside the materialization handler. S6.6's
// write-path SHAPE supports the future injection without further DAO change.
//
// SQL is inlined here (not delegated to actionLogsDao / itemPropertiesDao
// helpers) so writes are a single, atomic transaction against ONE injected
// handle — keeping the test seam to one module and the production
// transaction boundary tight.
export async function recordAction(
  input: RecordActionInput
): Promise<RecordActionResult> {
  const now = new Date().toISOString();
  const actioned_at = input.actioned_at ?? now;
  const occurrence_id = newId();
  const log_ids: string[] = [];

  const handle = await db();

  const body = async () => {
    if (input.lifecycle_payload !== undefined) {
      // Lifecycle branch — one row, payload set, no value cols, no upsert.
      const id = newId();
      log_ids.push(id);
      await handle.runAsync(
        `INSERT INTO action_logs
           (id, item_id, user_id, actioned_at, created_at, event_type, behavior,
            source, occurrence_id, property_def_id, value_text, value_num,
            value_date, value_json, payload)
         VALUES (?, ?, ?, ?, ?, 'lifecycle', ?, ?, ?, NULL, NULL, NULL, NULL, NULL, ?)`,
        id,
        input.item_id,
        input.user_id,
        actioned_at,
        now,
        input.behavior ?? null,
        input.source,
        occurrence_id,
        JSON.stringify(input.lifecycle_payload)
      );
      return;
    }

    // field_set branch — one INSERT + one UPSERT per field.
    const fields = input.fields ?? [];
    for (const f of fields) {
      const id = newId();
      log_ids.push(id);
      const value_json =
        f.value_json === undefined || f.value_json === null
          ? null
          : JSON.stringify(f.value_json);

      await handle.runAsync(
        `INSERT INTO action_logs
           (id, item_id, user_id, actioned_at, created_at, event_type, behavior,
            source, occurrence_id, property_def_id, value_text, value_num,
            value_date, value_json, payload)
         VALUES (?, ?, ?, ?, ?, 'field_set', ?, ?, ?, ?, ?, ?, ?, ?, NULL)`,
        id,
        input.item_id,
        input.user_id,
        actioned_at,
        now,
        input.behavior ?? null,
        input.source,
        occurrence_id,
        f.property_def_id,
        f.value_text ?? null,
        f.value_num ?? null,
        f.value_date ?? null,
        value_json
      );

      await handle.runAsync(
        `INSERT INTO item_properties
           (item_id, property_def_id, value_text, value_num, value_date, value_json, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)
         ON CONFLICT(item_id, property_def_id) DO UPDATE SET
           value_text = excluded.value_text,
           value_num  = excluded.value_num,
           value_date = excluded.value_date,
           value_json = excluded.value_json,
           updated_at = excluded.updated_at`,
        input.item_id,
        f.property_def_id,
        f.value_text ?? null,
        f.value_num ?? null,
        f.value_date ?? null,
        value_json,
        actioned_at
      );
    }

    // R4 chokepoint (NS-5 "constraints in code"): rebuild behavior_config
    // from the freshly-projected item_properties rows. Reads the rows just
    // upserted above, so it MUST run inside this transaction body — last
    // statement, after all field upserts. Guard NARROWED to PD-mapped fields
    // only — pd-tap / pd-actioned_at and other non-projecting writes must
    // not fire regen, otherwise legacy direct behavior_config seeds get
    // clobbered to '{}' (regenBehaviorConfig has no skip-if-unchanged).
    if (fields.some(f => isProjectingPd(f.property_def_id))) {
      await regenBehaviorConfig(input.item_id);
    }
  };

  if (input.skipTx) {
    await body();
  } else {
    await handle.withTransactionAsync(body);
  }

  return { occurrence_id, log_ids };
}
