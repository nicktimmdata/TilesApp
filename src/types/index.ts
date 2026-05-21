// Shared TypeScript types for TilesApp.
// Mirrors the SQLite schema in migrations/001_init.sql and the design in CONTEXT.md §4.

export type ID = string;

// Post-S6.6 reshape catalog. `recurring_habit`, `checklist`, `loggable` dropped
// (dec-0017 lock #5 + dec-0014 R'). `list` not yet seeded — blocked on
// brainstorm-queue "List behavior — full management surface" entry; left in
// the union as a forward-compatible label so consumers (item types, picker)
// can name it even before the row exists.
export type BehaviorName =
  | 'scheduled'
  | 'completable'
  | 'list'
  | 'alertable'
  | 'countable'
  | 'date-bounded'
  | 'count-bounded'
  | 'per-log-fields';

export type SourceName = 'manual' | 'nfc' | 'widget' | 'webhook' | 'email' | 'api';
export type EntityType = 'item' | 'goal' | 'view';
export type GoalDirection = 'higher' | 'lower';
export type Period = 'day' | 'week' | 'month';

// Generic JSON object — TEXT columns in SQLite, parsed at the DAO boundary.
export type JSONValue = string | number | boolean | null | JSONObject | JSONArray;
export interface JSONObject { [k: string]: JSONValue }
export interface JSONArray extends Array<JSONValue> {}

// Central item entity. The five lineage fields (kind, cloned_from_id,
// origin_id, original_slot, tracking_depth) are S6.5 additions per ADR 0019 /
// dec-0016. Writes for kind='occurrence' and the lineage cols land S6.7 with
// the materialization handler; S6.5 writes continue to default kind='regular'.
export interface Item {
  id: ID;
  user_id: ID;
  name: string;
  notes?: string | null;
  behaviors: BehaviorName[];
  behavior_config: JSONObject;
  is_archived: boolean;
  kind: ItemKind;
  cloned_from_id?: ID | null;
  origin_id?: ID | null;
  original_slot?: string | null;
  tracking_depth?: number | null;
  created_at: string;
}

// behavior_types row — central metadata + property contract.
// `required_properties` / `optional_properties` declare which pds the
// behavior consumes (dec-0014 B′). Both arrays of property_def names.
export interface BehaviorType {
  id: ID;
  name: BehaviorName;
  description?: string | null;
  default_config: JSONObject;
  schema_json?: JSONObject;
  ui_schema?: JSONObject;
  required_properties: string[];
  optional_properties: string[];
  created_at: string;
}

// dec-0019 / ADR 0019 reframe: every item is exactly one of these two.
// `template` is NOT in the enum — template intent migrates to a side table
// (lands S6.7).
export type ItemKind = 'regular' | 'occurrence';

export type PropertyDefType = 'text' | 'number' | 'date' | 'json_array';

// Global property registry. One row per (name, parent_item_id). Behaviors
// reference these by name via behavior_types.required_properties /
// optional_properties. Per dec-0025: parent_item_id = NULL for system /
// shared pds, populated for user-created scoped pds. locked_to_parent gates
// visibility to the shared pool.
export interface PropertyDef {
  id: ID;
  name: string;
  type: PropertyDefType;
  validation?: JSONObject | null;
  allowed_values?: JSONValue[] | null;
  allowed_kinds: ItemKind[];
  defaulted_active_kinds: ItemKind[];
  is_system: boolean;
  parent_item_id?: ID | null;
  locked_to_parent: boolean;
  created_at: string;
}

// Per-item value cache (one row per item × property_def). Derived from
// action_logs field_set events — rebuildable by replaying the log. Read-only
// surface in S6.5; writes land in S6.6 under the uniform write path.
// Exactly one of value_text / value_num / value_date / value_json is populated
// per row; which one is determined by the referenced property_def.type.
export interface ItemProperty {
  item_id: ID;
  property_def_id: ID;
  value_text?: string | null;
  value_num?: number | null;
  value_date?: string | null;
  value_json?: JSONValue | null;
  updated_at: string;
}

// Item membership (graph edge). parent_id must be an item with 'list' behavior.
export interface ItemMembership {
  id: ID;
  parent_id: ID;
  child_id: ID;
  sort_order: number;
  display_config?: JSONObject;
  added_at: string;
}

// Goals: one row per goal, many per item allowed.
// excused_mode_enabled added by migration_019 (M1-S7).
// archived_at is NOT a column — encoded via goal_archived lifecycle event
// replay; included here for consumers that derive it from the log.
export interface Goal {
  id: ID;
  item_id: ID;
  user_id: ID;
  name: string | null;
  period: Period;
  target: number;
  direction: GoalDirection;
  starts_at: string | null;
  ends_at: string | null;
  is_default: boolean;
  excused_mode_enabled: boolean;
  created_at: string;
  archived_at?: string | null;
}

// Lifecycle event payload union for goal_* actions. Stored in action_logs.payload (TEXT/JSON).
export type GoalLifecyclePayload =
  | {
      action: 'goal_created';
      goal_id: ID;
      period: Period;
      target: number;
      direction: GoalDirection;
      starts_at: string | null;
      ends_at: string | null;
      is_default: boolean;
      name: string | null;
      excused_mode_enabled: boolean;
      source_details?: Record<string, unknown>;
    }
  | {
      action: 'goal_updated';
      goal_id: ID;
      changes: Partial<Pick<Goal,
        'name' | 'period' | 'target' | 'direction' | 'starts_at' | 'ends_at' |
        'is_default' | 'excused_mode_enabled'>>;
      source_details?: Record<string, unknown>;
    }
  | {
      action: 'goal_archived';
      goal_id: ID;
      source_details?: Record<string, unknown>;
    };

// Skip reasons for per-occurrence skip_reason (pd-skip_reason, mig_019).
export type SkipReason = 'wont_do' | 'excused' | null;

// Event type discriminator post-migration 007.
// `field_set` rows carry a property_def_id + exactly one value_* column.
// `lifecycle` rows carry payload + no value cols.
export type EventType = 'field_set' | 'lifecycle';

// Immutable domain event (action_logs row) — S6.6 shape per migration 007.
// `behavior` nullable because lifecycle:label_assigned has no driving
// behavior. `property_def_id` nullable for lifecycle rows. Exactly one of
// value_text/value_num/value_date/value_json populated on field_set rows;
// all null on lifecycle.
export interface ActionLog {
  id: ID;
  item_id: ID;
  user_id: ID;
  actioned_at: string;
  created_at: string;
  event_type: EventType;
  behavior?: BehaviorName | null;
  source: SourceName;
  occurrence_id: ID;
  property_def_id?: ID | null;
  value_text?: string | null;
  value_num?: number | null;
  value_date?: string | null;
  value_json?: JSONValue | null;
  payload?: JSONObject | null;
}

// recordAction() input — one user action = one occurrence_id = N field rows.
// `fields` may be empty (a pure lifecycle event); writePath handles the
// distinction internally.
export interface RecordActionFieldInput {
  property_def_id: ID;
  value_text?: string | null;
  value_num?: number | null;
  value_date?: string | null;
  value_json?: JSONValue | null;
}

export interface RecordActionInput {
  item_id: ID;
  user_id: ID;
  source: SourceName;
  behavior?: BehaviorName | null;
  actioned_at?: string;
  fields?: RecordActionFieldInput[];
  // lifecycle-only: when present, writePath emits ONE lifecycle row with this
  // payload and no field_set rows (ignores fields[]).
  lifecycle_payload?: JSONObject;
  // When true, recordAction skips its internal withTransactionAsync wrapper.
  // Use when the caller already holds an outer transaction (e.g. itemsDao.clone).
  skipTx?: boolean;
}

export interface RecordActionResult {
  occurrence_id: ID;
  log_ids: ID[];
}

// ── M1-S6.7 lineage + materialization + dispatcher types ────────────────────

// Templates side table row (migration 010). Promote-to-template + clone_count
// bump are direct mutations on this row (NS-4 carve-out — UI artifact rather
// than domain event); lineage of cloned children still flows through
// lifecycle:cloned in action_logs.
export interface TemplateRow {
  id: ID;
  item_id: ID;
  clone_count: number;
  last_cloned_at?: string | null;
  created_at: string;
}

// lifecycle:cloned.mode enum (dec-0016 §key_locks; dec-0019 amendment 2026-05-14
// added 'materialize_occurrence'). Payload shape varies per mode.
export type CloneMode = 'use-template' | 'duplicate' | 'materialize_occurrence';

// Payload of a lifecycle:cloned action_logs row. `rule_id` + `original_slot`
// present iff mode='materialize_occurrence'. `source_item_id` present iff
// mode∈{use-template,duplicate}.
export interface LifecycleClonedPayload extends JSONObject {
  mode: CloneMode;
  rule_id: string | null;
  original_slot: string | null;
  source_item_id: ID | null;
}

// Other lifecycle payloads covered by rebuild canary phase 2 (Task 15).
export interface LifecycleArchivedPayload extends JSONObject {
  reason: 'user_initiated' | null;
}

export interface LifecycleLabelAssignedPayload extends JSONObject {
  label_id: ID;
  assignment_id: ID;
  // 'attached' = new edge, 'detached' = edge removed.
  direction: 'attached' | 'detached';
}

// Tap gesture context (CONTEXT.md §"Interaction model"). Drives dispatcher
// branch via behavior composition.
export type TapGesture =
  | 'right_half_tap'
  | 'nfc'
  | 'log_button'
  | 'widget'
  | 'webhook'
  | 'api';

// dispatchTap return. `target_item_id=null` AND `reject_reason` set =
// dispatcher decided not to record (e.g. per-log-fields outside range).
// Caller never calls writePath.recordAction in that case; surfaces the
// reason to the user in S6.10+ UI sprints.
export interface TapDispatchResult {
  target_item_id: ID | null;
  fields: RecordActionFieldInput[];
  // Optional lifecycle_payload returned for callers that need to emit
  // a lifecycle row (e.g. on first materialize). dispatcher does NOT call
  // writePath itself — caller composes the RecordActionInput.
  lifecycle_payload?: LifecycleClonedPayload;
  // Suggested behavior tag for the action_logs row.
  behavior?: BehaviorName | null;
  // When target_item_id=null, why? "out_of_range" | "no_behavior_handler" | ...
  reject_reason?: string;
}

// Cascade modes for deleteItem + editAncestor (foundation-split §Amendments
// 2026-05-17 §S6.7 amendment). past/stats independent axes on delete.
export interface CascadeDeleteOptions {
  // past: keep past materialized occurrences (default) OR drop them.
  past: 'keep' | 'drop';
  // stats: preserve action_logs of past occurrences (default) OR drop them.
  // Only meaningful when past='drop'; otherwise stats unused.
  stats: 'preserve' | 'drop';
}

// Cascade modes for editAncestor — edit fans out to descendants.
// forward = only future-dated occurrences (default per delete-forward lock)
// all     = past + future
// none    = only the ancestor itself
export type CascadeMode = 'forward' | 'all' | 'none';

export interface CascadeEditOptions {
  cascade: CascadeMode;
  // ISO 8601 datetime — boundary for 'forward'. Default = now().
  cutoff?: string;
}

// Labels: three-layer pattern (type -> instance -> assignment).
export interface LabelType {
  id: ID;
  user_id: ID;
  name: string;
  allows_multiple: boolean;
  applies_to: EntityType[];
  display_context: string[];
  is_system: boolean;
  created_at: string;
}

export interface Label {
  id: ID;
  user_id: ID;
  label_type_id: ID;
  name: string;
  color?: string | null;
  icon?: string | null;
  sort_order?: number;
  created_at: string;
}

export interface LabelAssignment {
  label_id: ID;
  entity_id: ID;
  entity_type: EntityType;
  assigned_at: string;
}

// Saved views (filters + display config).
export interface ViewRecord {
  id: ID;
  user_id: ID;
  name: string;
  scope_type: 'global' | 'list' | 'label';
  scope_id?: ID | null;
  filter_config: JSONObject;
  display_config: JSONObject;
  is_system: boolean;
  is_pinned: boolean;
  sort_order: number;
  created_at: string;
}

// NFC tags.
export interface NFCTag {
  id: ID;
  tag_uid: string;
  item_id?: ID | null;
  user_id: ID;
  label?: string | null;
  created_at: string;
}

// ── M1-S6.9 dec-0022 people primitive ───────────────────────────────────────

// 2-axis role enum.
//   Permission axis: owner > editor > logger > viewer
//   Semantic axis:   subject (item is ABOUT this person)
//                    actor   (this person performs the activity)
// Multi-role per (item, person) via multi-row in item_people.
export type RoleName =
  | 'owner'
  | 'editor'
  | 'logger'
  | 'viewer'
  | 'subject'
  | 'actor';

// people row — identity primitive (NOT a label_type, NOT an items-variant per
// inv-002). Seed includes 'person-self' (display_name='Me', is_self=1).
export interface Person {
  id: ID;
  display_name: string;
  color?: string | null;
  user_id?: ID | null;
  is_self: boolean;
  created_at: string;
}

// item_people junction. PK = (item_id, person_id, role) — multi-row encoding
// of multi-role-per-(item, person).
export interface ItemPerson {
  item_id: ID;
  person_id: ID;
  role: RoleName;
  created_at: string;
}

// ── M1-S6.9 dec-0020 UI object storage ──────────────────────────────────────

// objects row — surfaces / modes / dashboards / arrangements.
// `type` is free-text by lock (e.g. 'dashboard' | 'mode' | 'scheme').
// Direct-mutation per inv-001 carve-out — NOT event-sourced.
export interface ObjectRow {
  id: ID;
  type: string;
  name: string;
  user_id?: ID | null;
  created_at: string;
}

// object_settings row — per-(scope) UI overrides.
// Scope = which of item_id / object_id is non-null.
// Exactly one of value_text / value_num / value_json is populated per row
// (DAO-enforced, NOT a DB CHECK — NS-5).
export interface ObjectSetting {
  id: ID;
  key: string;
  value_text?: string | null;
  value_num?: number | null;
  value_json?: JSONValue | null;
  item_id?: ID | null;
  object_id?: ID | null;
  created_at: string;
}

// ── M1-S6.9 lt-scope label seed (migration_009) ─────────────────────────────

// Typed alias for the seeded scope label IDs. dec-0016 T4 visibility cascade
// vocabulary: 'label-scope-internal' = default; 'label-scope-external' = opt-in.
export type ScopeLabelId = 'label-scope-internal' | 'label-scope-external';

// ── M1-S6.13 Xb Scheduling types ─────────────────────────────────────────────

// Slot grammar per ADR 0019 amendment 2026-05-19.
// `specific` = HH:MM time of day; `anytime` = no specific slot, no reminders.
// `reminder_offset_min` is M1-S8 territory (pd-alert_offset); Xb renders the
// chip but does not persist offset.
export type Slot =
  | { kind: 'specific'; hhmm: string; reminder_offset_min?: number }
  | { kind: 'anytime' };

// RuleObj fragment grammar per dec-0019 amendment 2026-05-16 + 2026-05-19.
// Each fragment has a stable uuid id; slots[] amends string[] to Slot[].
export interface RuleObj {
  id: string;
  freq: 'daily' | 'weekly' | 'monthly' | 'custom';
  interval?: number;
  byday?: string[];
  bymonthday?: number[];
  until?: string | null;
  count?: number | null;
  slots: Slot[];
}

// Datetime value shape across pd-start_datetime / pd-end_datetime / pd-due_datetime.
// `at` = ISO 8601 UTC. `token` = optional quick-pick provenance ('tonight',
// 'today', 'in15', etc.); display layer may re-resolve when relative.
export interface DatetimeValue {
  at: string;
  token?: string;
}

// ── M1-S6.14 Xc Quantity/Intent types ───────────────────────────────────────

// 5 custom-field types per dec-0025 Amendment 2026-05-19 (Build-a-Tracker.html
// v2 FIELD_TYPES). Storage maps to typed value_* cols per dec-0014.
export type CustomFieldType =
  | 'scale'      // value_num clamped to {min..max}
  | 'number'     // value_num; optional unit/precision
  | 'text'       // value_text single-line (multiline reserved)
  | 'multitag'   // value_json (json_array of option strings)
  | 'yesno';     // value_num 0|1

export type CustomFieldConfig =
  | { type: 'scale'; min: number; max: number }
  | { type: 'number'; unit?: string; precision?: number }
  | { type: 'text'; multiline?: boolean }
  | { type: 'multitag'; options: string[] }
  | { type: 'yesno' };

// Resolved log-field surface for a per-log-fields item. Built from
// behavior_config['per-log-fields'].tracked_properties + per-pd config.
// Source: 'system' for global pds (pd-notes etc.); 'scoped' for user-created
// locked_to_parent=true pds; 'shared' for flipped pds (post-Xc).
export interface LogFieldDef {
  property_def_id: ID;
  name: string;
  fieldType: CustomFieldType;
  config: CustomFieldConfig;
  required: boolean;
  source: 'system' | 'scoped' | 'shared';
}
