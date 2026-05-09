-- Snowflake baseline schema (post-S6.5).
-- Mirrors migrations/sqlite/migration_001_init.sql with these deltas applied upfront:
--   - behavior_types extended with required_properties + optional_properties (B′ name refs).
--   - B′ tables added: property_defs, item_properties.
--   - items extended with T2 lineage cols: cloned_from_id, origin_id, is_template, tracking_depth.
--   - action_logs.metadata renamed to payload (VARIANT); event_type STRING NOT NULL added; behavior nullable.
-- See dec-0014 for B′ + write-path invariant.
-- See dec-0013 for derivations registry consumed by snowflake/queries/.
-- FK declarations are informational in Snowflake (not enforced); cycle detection is app-layer per CR3.

-- ============================================================================
-- ITEMS — universal entity (habit, task, list, container).
-- ============================================================================

CREATE TABLE items (
  id              STRING PRIMARY KEY,
  user_id         STRING NOT NULL,
  name            STRING NOT NULL,
  notes           STRING,
  behaviors       VARIANT NOT NULL,           -- JSON array of behavior names; default applied in app code
  behavior_config VARIANT NOT NULL,           -- JSON object keyed by behavior name
  is_archived     BOOLEAN NOT NULL DEFAULT FALSE,
  cloned_from_id  STRING,                     -- T2 lineage: immediate source clone
  origin_id       STRING,                     -- T2 lineage: root of lineage chain
  is_template     BOOLEAN NOT NULL DEFAULT FALSE,
  tracking_depth  INTEGER,                    -- 1=basic, 2=detailed, etc.; null = default
  created_at      TIMESTAMP_NTZ NOT NULL,
  CONSTRAINT fk_items_cloned_from FOREIGN KEY (cloned_from_id) REFERENCES items(id),
  CONSTRAINT fk_items_origin      FOREIGN KEY (origin_id)      REFERENCES items(id)
);

-- ============================================================================
-- BEHAVIOR_TYPES — canonical behavior metadata, defaults, schemas, UI hints.
-- Extended with required_properties + optional_properties for B′ name refs.
-- ============================================================================

CREATE TABLE behavior_types (
  id                   STRING PRIMARY KEY,
  name                 STRING NOT NULL UNIQUE,    -- 'loggable' | 'scheduled' | 'completable' | 'list' | 'alertable'
  description          STRING,
  default_config       VARIANT NOT NULL,
  schema_json          VARIANT,                   -- JSON Schema; named schema_json to avoid keyword clash
  ui_schema            VARIANT,
  required_properties  VARIANT,                   -- JSON array of property_defs.name strings; B′ ref by name
  optional_properties  VARIANT,                   -- JSON array of property_defs.name strings
  created_at           TIMESTAMP_NTZ NOT NULL
);

-- ============================================================================
-- ITEM_MEMBERSHIPS — directed graph edges; parent_id must reference a list-behavior item.
-- ============================================================================

CREATE TABLE item_memberships (
  id             STRING PRIMARY KEY,
  parent_id      STRING NOT NULL,
  child_id       STRING NOT NULL,
  sort_order     INTEGER NOT NULL DEFAULT 0,
  display_config VARIANT,                          -- list-context overrides for the child
  added_at       TIMESTAMP_NTZ NOT NULL,
  CONSTRAINT fk_memberships_parent FOREIGN KEY (parent_id) REFERENCES items(id),
  CONSTRAINT fk_memberships_child  FOREIGN KEY (child_id)  REFERENCES items(id)
);

-- ============================================================================
-- GOALS — success criteria attached directly to one item.
-- ============================================================================

CREATE TABLE goals (
  id          STRING PRIMARY KEY,
  item_id     STRING NOT NULL,
  user_id     STRING NOT NULL,
  name        STRING,
  period      STRING NOT NULL,                    -- 'day' | 'week' | 'month' | 'custom'
  target      NUMBER NOT NULL,
  direction   STRING NOT NULL,                    -- 'higher' | 'lower'
  starts_at   TIMESTAMP_NTZ,
  ends_at     TIMESTAMP_NTZ,
  is_default  BOOLEAN NOT NULL DEFAULT FALSE,
  created_at  TIMESTAMP_NTZ NOT NULL,
  CONSTRAINT fk_goals_item FOREIGN KEY (item_id) REFERENCES items(id)
);

-- ============================================================================
-- ACTION_LOGS — append-only domain events. State derives from this stream.
-- event_type is the generic vocab from dec-0014 (tap | field_set | status_change | lifecycle).
-- behavior is nullable because lifecycle events (e.g. clone) have no behavior context.
-- payload (VARIANT) replaces the SQLite metadata TEXT column.
-- ============================================================================

CREATE TABLE action_logs (
  id              STRING PRIMARY KEY,
  item_id         STRING NOT NULL,
  user_id         STRING NOT NULL,
  actioned_at     TIMESTAMP_NTZ NOT NULL,
  event_type      STRING NOT NULL,                -- 'tap' | 'field_set' | 'status_change' | 'lifecycle'
  behavior        STRING,                         -- nullable; null for lifecycle events
  source          STRING NOT NULL,                -- 'manual' | 'nfc' | 'widget' | 'webhook' | 'email' | 'api'
  source_list_id  STRING,                         -- analytics-only; nullable
  note            STRING,
  payload         VARIANT,
  CONSTRAINT fk_action_logs_item        FOREIGN KEY (item_id)        REFERENCES items(id),
  CONSTRAINT fk_action_logs_source_list FOREIGN KEY (source_list_id) REFERENCES items(id)
);

-- ============================================================================
-- PROPERTY_DEFS — B′ global registry. Named keys behaviors reference.
-- type ∈ {'text', 'number', 'date', 'json_array'} per dec-0014 + checklist note.
-- ============================================================================

CREATE TABLE property_defs (
  id              STRING PRIMARY KEY,
  name            STRING NOT NULL UNIQUE,         -- e.g. 'effort', 'severity', 'checklist'
  type            STRING NOT NULL,                -- 'text' | 'number' | 'date' | 'json_array'
  validation      VARIANT,                        -- shape rules (e.g. min/max for number; bullet shape for json_array)
  allowed_values  VARIANT,                        -- enumerated list when applicable; null otherwise
  is_system       BOOLEAN NOT NULL DEFAULT FALSE, -- TRUE for app-shipped (e.g. checklist); FALSE for user-defined
  created_at      TIMESTAMP_NTZ NOT NULL
);

-- ============================================================================
-- ITEM_PROPERTIES — B′ per-item value cache. One row per (item, property_def).
-- Exactly one of value_text / value_num / value_date / value_json is populated;
-- the others are NULL. value_type column is redundant with property_defs.type, omitted.
-- ============================================================================

CREATE TABLE item_properties (
  item_id          STRING NOT NULL,
  property_def_id  STRING NOT NULL,
  value_text       STRING,
  value_num        NUMBER,
  value_date       TIMESTAMP_NTZ,
  value_json       VARIANT,
  updated_at       TIMESTAMP_NTZ NOT NULL,
  PRIMARY KEY (item_id, property_def_id),
  CONSTRAINT fk_item_props_item     FOREIGN KEY (item_id)         REFERENCES items(id),
  CONSTRAINT fk_item_props_def      FOREIGN KEY (property_def_id) REFERENCES property_defs(id)
);

-- ============================================================================
-- LABEL_TYPES — top of three-layer label pattern.
-- ============================================================================

CREATE TABLE label_types (
  id                STRING PRIMARY KEY,
  user_id           STRING NOT NULL,
  name              STRING NOT NULL,              -- 'tag' | 'priority' | 'status' | etc.
  allows_multiple   BOOLEAN NOT NULL DEFAULT TRUE,
  applies_to        VARIANT NOT NULL,             -- JSON array of entity types
  display_context   VARIANT NOT NULL,             -- JSON array of UI surfaces
  is_system         BOOLEAN NOT NULL DEFAULT FALSE,
  created_at        TIMESTAMP_NTZ NOT NULL
);

-- ============================================================================
-- LABELS — instances under a label type.
-- ============================================================================

CREATE TABLE labels (
  id             STRING PRIMARY KEY,
  user_id        STRING NOT NULL,
  label_type_id  STRING NOT NULL,
  name           STRING NOT NULL,
  color          STRING,
  icon           STRING,
  sort_order     INTEGER NOT NULL DEFAULT 0,
  created_at     TIMESTAMP_NTZ NOT NULL,
  CONSTRAINT fk_labels_type FOREIGN KEY (label_type_id) REFERENCES label_types(id)
);

-- ============================================================================
-- LABEL_ASSIGNMENTS — many-to-many via (label_id, entity_id, entity_type).
-- entity_id is not FK'd because entity_type varies; validated app-side.
-- ============================================================================

CREATE TABLE label_assignments (
  label_id     STRING NOT NULL,
  entity_id    STRING NOT NULL,
  entity_type  STRING NOT NULL,                   -- 'item' | 'goal' | 'view'
  assigned_at  TIMESTAMP_NTZ NOT NULL,
  PRIMARY KEY (label_id, entity_id, entity_type),
  CONSTRAINT fk_label_assignments_label FOREIGN KEY (label_id) REFERENCES labels(id)
);

-- ============================================================================
-- NFC_TAGS — tag UID -> item mapping.
-- ============================================================================

CREATE TABLE nfc_tags (
  id          STRING PRIMARY KEY,
  tag_uid     STRING NOT NULL UNIQUE,
  item_id     STRING,
  user_id     STRING NOT NULL,
  label       STRING,
  created_at  TIMESTAMP_NTZ NOT NULL,
  CONSTRAINT fk_nfc_tags_item FOREIGN KEY (item_id) REFERENCES items(id)
);

-- ============================================================================
-- VIEWS — saved filter trees + display configs.
-- scope_id intentionally not FK'd because the target depends on scope_type.
-- ============================================================================

CREATE TABLE app_views (
  id              STRING PRIMARY KEY,             -- table named app_views to avoid Snowflake VIEW keyword clash
  user_id         STRING NOT NULL,
  name            STRING NOT NULL,
  scope_type      STRING NOT NULL,                -- 'global' | 'list' | 'label'
  scope_id        STRING,
  filter_config   VARIANT NOT NULL,
  display_config  VARIANT NOT NULL,
  is_system       BOOLEAN NOT NULL DEFAULT FALSE,
  is_pinned       BOOLEAN NOT NULL DEFAULT FALSE,
  sort_order      INTEGER NOT NULL DEFAULT 0,
  created_at      TIMESTAMP_NTZ NOT NULL
);

-- ============================================================================
-- INDEXES — Snowflake auto-clusters by default; explicit clustering keys only
-- when query patterns clearly demand it. M1 read patterns:
--   - action_logs by (item_id, actioned_at DESC) — derivation views.
--   - item_memberships by parent_id — list rendering.
-- Add CLUSTER BY clauses post-pilot if a hot query proves it needed.
-- ============================================================================

ALTER TABLE action_logs       CLUSTER BY (item_id, actioned_at);
ALTER TABLE item_memberships  CLUSTER BY (parent_id);
