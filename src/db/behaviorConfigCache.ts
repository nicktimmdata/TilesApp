import type { ID, JSONObject, JSONValue } from '../types';
import { getDatabase } from './db';

// Regenerate items.behavior_config (denormalized read cache) from
// item_properties. Per dec-0014 R' (CONTEXT.md §4) behavior_config STAYS as a
// column on items but mutable behavior keys are not mutated directly — the
// canonical values live in pd-* property defs, and the column rebuilds from
// them on demand (or at boot).
//
// Mapping table is dev-controlled — adding a new behavior key requires
// editing PD_TO_BEHAVIOR_KEY below. No catalog table in M1.

// Predicate over PD_TO_BEHAVIOR_KEY. Exported so writePath.recordAction's R4
// chokepoint can narrow its regen guard to writes that actually project into
// behavior_config — non-PD-mapped fields (pd-tap, pd-actioned_at, etc.) must
// NOT trigger regen because regenBehaviorConfig has no skip-if-unchanged and
// would clobber any legacy direct behavior_config seed with '{}'.
export function isProjectingPd(property_def_id: string): boolean {
  return property_def_id in PD_TO_BEHAVIOR_KEY;
}

const PD_TO_BEHAVIOR_KEY: Record<string, { behavior: string; key: string }> = {
  // scheduled
  'pd-recurrence':     { behavior: 'scheduled', key: 'recurrence' },
  'pd-cadence':        { behavior: 'scheduled', key: 'cadence' },
  'pd-start_datetime': { behavior: 'scheduled', key: 'start_datetime' },
  'pd-end_datetime':   { behavior: 'scheduled', key: 'end_datetime' },
  // completable (deadline lives on completable per dec-0024 Xb — To-Do entry)
  'pd-due_datetime':   { behavior: 'completable', key: 'due_datetime' },
  // alertable
  'pd-late_threshold_min':  { behavior: 'alertable', key: 'late_threshold_min' },
  'pd-early_threshold_min': { behavior: 'alertable', key: 'early_threshold_min' },
  // count-bounded
  'pd-count_target': { behavior: 'count-bounded', key: 'count_target' },
  // per-log-fields
  'pd-tracked_properties':  { behavior: 'per-log-fields', key: 'tracked_properties' },
  'pd-is_adhoc':            { behavior: 'per-log-fields', key: 'is_adhoc' },
  'pd-auto_extension_rule': { behavior: 'per-log-fields', key: 'auto_extension_rule' },
  'pd-tracker_color':       { behavior: 'per-log-fields', key: 'tracker_color' },
  'pd-intent':              { behavior: 'per-log-fields', key: 'intent' },
  'pd-tracker_cadences':    { behavior: 'per-log-fields', key: 'tracker_cadences' },
  // date-bounded — start_datetime / end_datetime may also surface as date-bounded
  // keys; resolved by which behavior is present on items.behaviors[]. See
  // resolution rule above.
};

// ── Test seam ────────────────────────────────────────────────────────────────
// Production: regen uses the singleton expo-sqlite DB via getDatabase().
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

interface ItemBehaviorsRow {
  behaviors: string;
}

interface ItemPropertyRow {
  property_def_id: string;
  value_text: string | null;
  value_num: number | null;
  value_date: string | null;
  value_json: string | null;
}

function rowToTypedValue(row: ItemPropertyRow): JSONValue {
  if (row.value_text !== null) return row.value_text;
  if (row.value_num !== null) return row.value_num;
  if (row.value_date !== null) return row.value_date;
  if (row.value_json !== null) return JSON.parse(row.value_json) as JSONValue;
  return null;
}

export async function regenBehaviorConfig(item_id: ID): Promise<void> {
  const handle = await db();

  const itemRow = await handle.getFirstAsync<ItemBehaviorsRow>(
    'SELECT behaviors FROM items WHERE id = ?',
    item_id
  );
  if (!itemRow) return;
  const behaviors = new Set(JSON.parse(itemRow.behaviors) as string[]);

  const propRows = await handle.getAllAsync<ItemPropertyRow>(
    `SELECT property_def_id, value_text, value_num, value_date, value_json
       FROM item_properties WHERE item_id = ?`,
    item_id
  );

  const config: JSONObject = {};
  for (const prop of propRows) {
    const mapping = PD_TO_BEHAVIOR_KEY[prop.property_def_id];
    if (!mapping) continue;
    if (!behaviors.has(mapping.behavior)) continue;
    if (!config[mapping.behavior] || typeof config[mapping.behavior] !== 'object') {
      config[mapping.behavior] = {};
    }
    (config[mapping.behavior] as JSONObject)[mapping.key] = rowToTypedValue(prop);
  }

  await handle.runAsync(
    'UPDATE items SET behavior_config = ? WHERE id = ?',
    JSON.stringify(config),
    item_id
  );
}
