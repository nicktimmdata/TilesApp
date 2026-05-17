// Shared TypeScript types for TilesApp.
// Mirrors the SQLite schema in migrations/001_init.sql and the design in CONTEXT.md §4.

export type ID = string;

export type BehaviorName =
  | 'list'
  | 'recurring_habit'
  | 'checklist'
  | 'alertable'
  | 'scheduled'
  | 'countable';

export type SourceName = 'manual' | 'nfc' | 'widget' | 'webhook' | 'email' | 'api';
export type EntityType = 'item' | 'goal' | 'view';
export type GoalDirection = 'higher' | 'lower';
export type GoalPeriod = 'day' | 'week' | 'month' | 'custom';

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

// Behavior type metadata stored centrally.
// `schema_json` mirrors the column rename in migration_004
// (was `schema` — Snowflake-keyword-collision dodge per M1-S6.5-prep.md Light decision).
export interface BehaviorType {
  id: ID;
  name: BehaviorName;
  description?: string | null;
  default_config: JSONObject;
  schema_json?: JSONObject;
  ui_schema?: JSONObject;
  created_at: string;
}

// dec-0019 / ADR 0019 reframe: every item is exactly one of these two.
// `template` is NOT in the enum — template intent migrates to a side table
// (lands S6.7).
export type ItemKind = 'regular' | 'occurrence';

export type PropertyDefType = 'text' | 'number' | 'date' | 'json_array';

// Global property registry. One row per named property. Behaviors reference
// these by name via behavior_types.required_properties / optional_properties.
export interface PropertyDef {
  id: ID;
  name: string;
  type: PropertyDefType;
  validation?: JSONObject | null;
  allowed_values?: JSONValue[] | null;
  allowed_kinds: ItemKind[];
  defaulted_active_kinds: ItemKind[];
  is_system: boolean;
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
export interface Goal {
  id: ID;
  item_id: ID;
  user_id: ID;
  name?: string | null;
  period: GoalPeriod;
  target: number;
  direction: GoalDirection;
  starts_at?: string | null;
  ends_at?: string | null;
  is_default: boolean;
  created_at: string;
}

// Immutable domain event.
export interface ActionLog {
  id: ID;
  item_id: ID;
  user_id: ID;
  actioned_at: string;
  behavior: BehaviorName;
  source: SourceName;
  source_list_id?: ID | null;
  note?: string | null;
  metadata?: JSONObject;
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
