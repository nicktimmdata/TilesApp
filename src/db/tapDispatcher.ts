import type {
  BehaviorName,
  ID,
  Item,
  JSONObject,
  RecordActionFieldInput,
  SourceName,
  TapDispatchResult,
  TapGesture,
} from '../types';
import { getDatabase } from './db';
import * as itemsDao from './itemsDao';
import * as handler from './materializationHandler';

// ±3% of interval. Wide enough to capture pre/post-slot taps, narrow
// enough to disambiguate adjacent same-day slots (e.g., 7am vs 12pm).
// Plan-text drift: an earlier plan draft said "10%"; the test-derived
// math (43.2 min for daily) corresponds to 3% — tests-as-spec wins.
const WINDOW_FRACTION = 0.03;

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

// ── Dispatch entry ──────────────────────────────────────────────────────────
export interface DispatchTapInput {
  item_id: ID;
  tap_timestamp: string; // ISO 8601
  gesture: TapGesture;
  user_id?: ID; // Pulled from item if omitted (test convenience).
  // Optional explicit source for the eventual recordAction. Default derived
  // from gesture: nfc→'nfc', widget→'widget', else 'manual'.
  source?: SourceName;
}

export async function dispatchTap(input: DispatchTapInput): Promise<TapDispatchResult> {
  const item = await itemsDao.getItemById(input.item_id);
  if (!item) {
    return { target_item_id: null, fields: [], reject_reason: 'item_not_found' };
  }

  // Precedence (NS-3 user mental model): completable > per-log-fields > countable.
  if (item.behaviors.includes('completable')) {
    return tapMatchCompletable(item, input);
  }
  if (item.behaviors.includes('per-log-fields')) {
    return tapMatchPerLogFields(item, input);
  }
  if (item.behaviors.includes('countable')) {
    return tapMatchCountable(item, input);
  }
  return { target_item_id: null, fields: [], reject_reason: 'no_behavior_handler' };
}

// ── completable branch ──────────────────────────────────────────────────────
// Recurring (has scheduled + rule_id + interval_ms in behavior_config.scheduled):
//   1. Find candidate slot near tap_timestamp via slots[] + recurrence.
//   2. If tap is within ±3% of interval around that slot AND the slot isn't
//      already completed, materialize that slot and return.
//   3. Otherwise, materialize the NEXT slot relative to tap_timestamp.
// Non-recurring:
//   Direct mark on the parent item itself (no materialization).
async function tapMatchCompletable(
  item: Item,
  input: DispatchTapInput
): Promise<TapDispatchResult> {
  const tapAtMs = Date.parse(input.tap_timestamp);
  const sched = (item.behavior_config?.scheduled as JSONObject | undefined) ?? null;
  const interval_ms = (sched?.interval_ms as number | undefined) ?? null;
  const rule_id = (sched?.rule_id as string | undefined) ?? null;
  const slotsRaw = (sched?.slots as string[] | undefined) ?? null;

  // ⚠️ KNOWN GAP (foundation audit 2026-05-31): in PRODUCTION isRecurring is
  // currently ALWAYS false. interval_ms / rule_id / slots are read from
  // behavior_config.scheduled, but NO production code seeds them — CreateItem
  // writes pd-recurrence (the RuleObj), which regen projects to
  // scheduled.recurrence, NOT to these flat keys. So recurring taps fall through
  // to "direct mark on parent" below and NO occurrence is ever materialized.
  // The materialization subsystem is exercised ONLY by tests that hand-seed
  // these keys (see tapDispatcher.test.ts). Wiring — derive these from
  // scheduled.recurrence at read time — is DEFERRED and tracked in backlog.
  // Do NOT read green dispatcher/materialization tests as proof this path runs.
  const isRecurring =
    item.behaviors.includes('scheduled') &&
    interval_ms != null &&
    rule_id != null &&
    slotsRaw != null &&
    slotsRaw.length > 0;

  if (!isRecurring) {
    // Direct mark on parent — no materialization, no slot.
    return {
      target_item_id: item.id,
      fields: completableFields(input),
      behavior: 'completable',
    };
  }

  // Backfill window: ±3% of the recurrence interval.
  // For a daily item (86_400_000ms) this yields ±2_592_000ms ≈ ±43 min.
  // Test coverage: 30min before → inside; 2hr after → outside.
  const window_ms = Math.round(interval_ms! * WINDOW_FRACTION);
  const candidate = nearestSlot(tapAtMs, slotsRaw!, interval_ms!);
  const candidateMs = Date.parse(candidate);
  const inWindow = Math.abs(tapAtMs - candidateMs) <= window_ms;

  // Choose the slot to bind to.
  let chosen_slot: string;
  if (inWindow && !(await slotCompleted(item.origin_id ?? item.id, rule_id!, candidate))) {
    chosen_slot = candidate;
  } else if (inWindow) {
    // Slot is already completed — skip past the candidate slot, not just past tap.
    // e.g. tap at 6:30am, candidate = today's 7am (completed) → tomorrow's 7am.
    chosen_slot = nextSlotAfter(candidateMs, slotsRaw!, interval_ms!);
  } else {
    // Tap was outside the window — bind to next slot after tap time.
    chosen_slot = nextSlotAfter(tapAtMs, slotsRaw!, interval_ms!);
  }

  const child_id = await handler.materializeIfNeeded({
    user_id: input.user_id ?? item.user_id,
    origin_id: item.origin_id ?? item.id,
    rule_id: rule_id!,
    original_slot: chosen_slot,
  });

  return {
    target_item_id: child_id,
    fields: completableFields(input),
    behavior: 'completable',
  };
}

function gestureToSource(input: DispatchTapInput): SourceName {
  return (
    input.source ??
    (input.gesture === 'nfc' ? 'nfc' : input.gesture === 'widget' ? 'widget' : 'manual')
  );
}

function completableFields(input: DispatchTapInput): RecordActionFieldInput[] {
  return [
    { property_def_id: 'pd-tap', value_text: gestureToSource(input) },
    { property_def_id: 'pd-actioned_at', value_date: input.tap_timestamp },
  ];
}

// Returns the slot (within today's slots[] expanded by interval_ms) that is
// numerically closest to tapAtMs. Slot strings are 'HH:MM' relative to tap day.
function nearestSlot(tapAtMs: number, slots: string[], _interval_ms: number): string {
  const tap = new Date(tapAtMs);
  const baseDay = new Date(Date.UTC(tap.getUTCFullYear(), tap.getUTCMonth(), tap.getUTCDate()));
  // Build candidate slots from -1 day, 0, +1 day, so we capture nearest slot
  // across day boundary (e.g. tap at 23:50 closest to 00:10 next day).
  const candidates: number[] = [];
  for (const dayOffset of [-1, 0, 1]) {
    const offsetDayMs = dayOffset * 86_400_000;
    for (const slot of slots) {
      const [h, m] = slot.split(':').map((n) => Number(n));
      const slotMs = baseDay.getTime() + offsetDayMs + h * 3_600_000 + m * 60_000;
      candidates.push(slotMs);
    }
  }
  candidates.sort((a, b) => Math.abs(a - tapAtMs) - Math.abs(b - tapAtMs));
  return new Date(candidates[0]).toISOString();
}

function nextSlotAfter(tapAtMs: number, slots: string[], _interval_ms: number): string {
  const tap = new Date(tapAtMs);
  const baseDay = new Date(Date.UTC(tap.getUTCFullYear(), tap.getUTCMonth(), tap.getUTCDate()));
  const candidates: number[] = [];
  for (const dayOffset of [0, 1, 2]) {
    const offsetDayMs = dayOffset * 86_400_000;
    for (const slot of slots) {
      const [h, m] = slot.split(':').map((n) => Number(n));
      const slotMs = baseDay.getTime() + offsetDayMs + h * 3_600_000 + m * 60_000;
      if (slotMs > tapAtMs) candidates.push(slotMs);
    }
  }
  if (candidates.length === 0) {
    throw new Error('nextSlotAfter: no slot found within +2 days');
  }
  return new Date(Math.min(...candidates)).toISOString();
}

// Has the child for (origin_id, rule_id, slot) recorded a pd-actioned_at?
async function slotCompleted(
  origin_id: ID,
  rule_id: string,
  slot: string
): Promise<boolean> {
  const handle = await dbHandle();
  const row = await handle.getFirstAsync<{ id: string }>(
    `SELECT al.id
       FROM action_logs al
       JOIN items child
         ON child.id = al.item_id
        AND child.kind = 'occurrence'
        AND child.origin_id = ?
        AND child.original_slot = ?
      WHERE al.event_type = 'field_set'
        AND al.property_def_id = 'pd-actioned_at'
      LIMIT 1`,
    origin_id,
    slot
  );
  // We also need the (origin_id, rule_id, slot) match — the child row alone
  // doesn't carry rule_id, but the lifecycle:cloned event does. For now the
  // slot uniqueness within (origin, rule) is enforced by handler; querying
  // by (origin_id, slot) alone covers the single-rule case (overwhelmingly
  // common). Stacked-rules same-slot is rare and acceptable to over-detect
  // here (treats one stacked rule's completion as gating the other's binding
  // window — conservative; UI-sprint can refine).
  void rule_id;
  return row != null;
}

// ── per-log-fields branch ──────────────────────────────────────────────────
// Tracker / habit items. Recurring variant has a daily range — taps outside
// the range are rejected so dogfood signal stays clean (you don't capture a
// "water at 3am" log into the wrong day's bucket). Non-recurring = always
// logs on parent.
async function tapMatchPerLogFields(
  item: Item,
  input: DispatchTapInput
): Promise<TapDispatchResult> {
  const sched = (item.behavior_config?.scheduled as JSONObject | undefined) ?? null;
  const range_start = (sched?.range_start as string | undefined) ?? null;
  const range_end = (sched?.range_end as string | undefined) ?? null;

  if (item.behaviors.includes('scheduled') && range_start && range_end) {
    const tapTime = new Date(input.tap_timestamp);
    const hours = tapTime.getUTCHours();
    const minutes = tapTime.getUTCMinutes();
    const tapMinutes = hours * 60 + minutes;
    const [sh, sm] = range_start.split(':').map(Number);
    const [eh, em] = range_end.split(':').map(Number);
    const startMin = sh * 60 + sm;
    const endMin = eh * 60 + em;
    const inRange =
      startMin <= endMin
        ? tapMinutes >= startMin && tapMinutes <= endMin
        : tapMinutes >= startMin || tapMinutes <= endMin; // wraps midnight
    if (!inRange) {
      return {
        target_item_id: null,
        fields: [],
        reject_reason: 'out_of_range',
      };
    }
  }

  return {
    target_item_id: item.id,
    fields: [
      { property_def_id: 'pd-tap', value_text: gestureToSource(input) },
      { property_def_id: 'pd-actioned_at', value_date: input.tap_timestamp },
    ],
    behavior: 'per-log-fields',
  };
}

// ── countable branch ───────────────────────────────────────────────────────
// Every tap = fresh tally event on parent. No slot-matching, no
// materialization. Caller's writePath.recordAction mints a fresh occurrence_id
// per call so each tap is its own row in action_logs.
async function tapMatchCountable(
  item: Item,
  input: DispatchTapInput
): Promise<TapDispatchResult> {
  return {
    target_item_id: item.id,
    fields: [
      { property_def_id: 'pd-tap', value_text: gestureToSource(input) },
      { property_def_id: 'pd-actioned_at', value_date: input.tap_timestamp },
    ],
    behavior: 'countable',
  };
}
