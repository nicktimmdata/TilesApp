-- SQLite baseline schema (post-S6.5).
-- Ported from snowflake/migrations/001_init.sql on 2026-05-09. See snowflake/README.md port-back map.
-- Mirrors the Snowflake baseline 1:1 with these type swaps:
--   VARIANT -> TEXT (JSON stringified per CR6)
--   TIMESTAMP_NTZ -> TEXT (ISO 8601 UTC strings)
--   BOOLEAN -> INTEGER (0 or 1)
--   STRING -> TEXT
--   NUMBER -> REAL
-- These deltas are pre-applied (per the original Snowflake header):
--   - behavior_types extended with required_properties + optional_properties (B' name refs).
--   - B' tables added: property_defs, item_properties.
--   - items extended with T2 lineage cols: cloned_from_id, origin_id, is_template, tracking_depth.
--   - action_logs.metadata renamed to payload (TEXT json); event_type TEXT NOT NULL added; behavior nullable.
-- See dec-0014 for B' + write-path invariant.
-- See dec-0013 for derivations registry consumed by sqlite-smoke/queries/.
-- FK enforcement requires PRAGMA foreign_keys=ON at connection time; cycle detection is app-layer per CR3.

-- ============================================================================
-- ITEMS — universal entity (habit, task, list, container).
-- ============================================================================

CREATE TABLE items (
  id              TEXT PRIMARY KEY,
  user_id         TEXT NOT NULL,
  name            TEXT NOT NULL,
  notes           TEXT,
  behaviors       TEXT NOT NULL,             -- JSON array of behavior names; default applied in app code
  behavior_config TEXT NOT NULL,             -- JSON object keyed by behavior name
  is_archived     INTEGER NOT NULL DEFAULT 0,
  cloned_from_id  TEXT,                      -- T2 lineage: immediate source clone
  origin_id       TEXT,                      -- T2 lineage: root of lineage chain
  is_template     INTEGER NOT NULL DEFAULT 0,
  tracking_depth  INTEGER,                   -- 1=basic, 2=detailed, etc.; null = default
  created_at      TEXT NOT NULL,
  CONSTRAINT fk_items_cloned_from FOREIGN KEY (cloned_from_id) REFERENCES items(id),
  CONSTRAINT fk_items_origin      FOREIGN KEY (origin_id)      REFERENCES items(id)
);

-- ============================================================================
-- BEHAVIOR_TYPES — canonical behavior metadata, defaults, schemas, UI hints.
-- Extended with required_properties + optional_properties for B' name refs.
-- ============================================================================

CREATE TABLE behavior_types (
  id                   TEXT PRIMARY KEY,
  name                 TEXT NOT NULL UNIQUE,    -- 'loggable' | 'scheduled' | 'completable' | 'list' | 'alertable'
  description          TEXT,
  default_config       TEXT NOT NULL,
  schema_json          TEXT,                    -- JSON Schema; named schema_json to avoid keyword clash
  ui_schema            TEXT,
  required_properties  TEXT,                    -- JSON array of property_defs.name strings; B' ref by name
  optional_properties  TEXT,                    -- JSON array of property_defs.name strings
  created_at           TEXT NOT NULL
);

-- ============================================================================
-- ITEM_MEMBERSHIPS — directed graph edges; parent_id must reference a list-behavior item.
-- ============================================================================

CREATE TABLE item_memberships (
  id             TEXT PRIMARY KEY,
  parent_id      TEXT NOT NULL,
  child_id       TEXT NOT NULL,
  sort_order     INTEGER NOT NULL DEFAULT 0,
  display_config TEXT,                            -- list-context overrides for the child
  added_at       TEXT NOT NULL,
  CONSTRAINT fk_memberships_parent FOREIGN KEY (parent_id) REFERENCES items(id),
  CONSTRAINT fk_memberships_child  FOREIGN KEY (child_id)  REFERENCES items(id)
);

-- ============================================================================
-- GOALS — success criteria attached directly to one item.
-- ============================================================================

CREATE TABLE goals (
  id          TEXT PRIMARY KEY,
  item_id     TEXT NOT NULL,
  user_id     TEXT NOT NULL,
  name        TEXT,
  period      TEXT NOT NULL,                     -- 'day' | 'week' | 'month' | 'custom'
  target      REAL NOT NULL,
  direction   TEXT NOT NULL,                     -- 'higher' | 'lower'
  starts_at   TEXT,
  ends_at     TEXT,
  is_default  INTEGER NOT NULL DEFAULT 0,
  created_at  TEXT NOT NULL,
  CONSTRAINT fk_goals_item FOREIGN KEY (item_id) REFERENCES items(id)
);

-- ============================================================================
-- ACTION_LOGS — append-only domain events. State derives from this stream.
-- event_type is the generic vocab from dec-0014 (tap | field_set | status_change | lifecycle).
-- behavior is nullable because lifecycle events (e.g. clone) have no behavior context.
-- payload (TEXT json) replaces the SQLite metadata TEXT column.
-- ============================================================================

CREATE TABLE action_logs (
  id              TEXT PRIMARY KEY,
  item_id         TEXT NOT NULL,
  user_id         TEXT NOT NULL,
  actioned_at     TEXT NOT NULL,
  event_type      TEXT NOT NULL,                 -- 'tap' | 'field_set' | 'status_change' | 'lifecycle'
  behavior        TEXT,                          -- nullable; null for lifecycle events
  source          TEXT NOT NULL,                 -- 'manual' | 'nfc' | 'widget' | 'webhook' | 'email' | 'api'
  source_list_id  TEXT,                          -- analytics-only; nullable
  note            TEXT,
  payload         TEXT,
  CONSTRAINT fk_action_logs_item        FOREIGN KEY (item_id)        REFERENCES items(id),
  CONSTRAINT fk_action_logs_source_list FOREIGN KEY (source_list_id) REFERENCES items(id)
);

-- ============================================================================
-- PROPERTY_DEFS — B' global registry. Named keys behaviors reference.
-- type in {'text', 'number', 'date', 'json_array'} per dec-0014 + checklist note.
-- ============================================================================

CREATE TABLE property_defs (
  id              TEXT PRIMARY KEY,
  name            TEXT NOT NULL UNIQUE,           -- e.g. 'effort', 'severity', 'checklist'
  type            TEXT NOT NULL,                  -- 'text' | 'number' | 'date' | 'json_array'
  validation      TEXT,                           -- shape rules (e.g. min/max for number; bullet shape for json_array)
  allowed_values  TEXT,                           -- enumerated list when applicable; null otherwise
  is_system       INTEGER NOT NULL DEFAULT 0,     -- 1 for app-shipped (e.g. checklist); 0 for user-defined
  created_at      TEXT NOT NULL
);

-- ============================================================================
-- ITEM_PROPERTIES — B' per-item value cache. One row per (item, property_def).
-- Exactly one of value_text / value_num / value_date / value_json is populated;
-- the others are NULL. value_type column is redundant with property_defs.type, omitted.
-- ============================================================================

CREATE TABLE item_properties (
  item_id          TEXT NOT NULL,
  property_def_id  TEXT NOT NULL,
  value_text       TEXT,
  value_num        REAL,
  value_date       TEXT,
  value_json       TEXT,
  updated_at       TEXT NOT NULL,
  PRIMARY KEY (item_id, property_def_id),
  CONSTRAINT fk_item_props_item     FOREIGN KEY (item_id)         REFERENCES items(id),
  CONSTRAINT fk_item_props_def      FOREIGN KEY (property_def_id) REFERENCES property_defs(id)
);

-- ============================================================================
-- LABEL_TYPES — top of three-layer label pattern.
-- ============================================================================

CREATE TABLE label_types (
  id                TEXT PRIMARY KEY,
  user_id           TEXT NOT NULL,
  name              TEXT NOT NULL,                -- 'tag' | 'priority' | 'status' | etc.
  allows_multiple   INTEGER NOT NULL DEFAULT 1,
  applies_to        TEXT NOT NULL,                -- JSON array of entity types
  display_context   TEXT NOT NULL,                -- JSON array of UI surfaces
  is_system         INTEGER NOT NULL DEFAULT 0,
  created_at        TEXT NOT NULL
);

-- ============================================================================
-- LABELS — instances under a label type.
-- ============================================================================

CREATE TABLE labels (
  id             TEXT PRIMARY KEY,
  user_id        TEXT NOT NULL,
  label_type_id  TEXT NOT NULL,
  name           TEXT NOT NULL,
  color          TEXT,
  icon           TEXT,
  sort_order     INTEGER NOT NULL DEFAULT 0,
  created_at     TEXT NOT NULL,
  CONSTRAINT fk_labels_type FOREIGN KEY (label_type_id) REFERENCES label_types(id)
);

-- ============================================================================
-- LABEL_ASSIGNMENTS — many-to-many via (label_id, entity_id, entity_type).
-- entity_id is not FK'd because entity_type varies; validated app-side.
-- ============================================================================

CREATE TABLE label_assignments (
  label_id     TEXT NOT NULL,
  entity_id    TEXT NOT NULL,
  entity_type  TEXT NOT NULL,                     -- 'item' | 'goal' | 'view'
  assigned_at  TEXT NOT NULL,
  PRIMARY KEY (label_id, entity_id, entity_type),
  CONSTRAINT fk_label_assignments_label FOREIGN KEY (label_id) REFERENCES labels(id)
);

-- ============================================================================
-- NFC_TAGS — tag UID -> item mapping.
-- ============================================================================

CREATE TABLE nfc_tags (
  id          TEXT PRIMARY KEY,
  tag_uid     TEXT NOT NULL UNIQUE,
  item_id     TEXT,
  user_id     TEXT NOT NULL,
  label       TEXT,
  created_at  TEXT NOT NULL,
  CONSTRAINT fk_nfc_tags_item FOREIGN KEY (item_id) REFERENCES items(id)
);

-- ============================================================================
-- VIEWS — saved filter trees + display configs.
-- scope_id intentionally not FK'd because the target depends on scope_type.
-- ============================================================================

CREATE TABLE app_views (
  id              TEXT PRIMARY KEY,               -- table named app_views to mirror Snowflake (avoids VIEW keyword clash there)
  user_id         TEXT NOT NULL,
  name            TEXT NOT NULL,
  scope_type      TEXT NOT NULL,                  -- 'global' | 'list' | 'label'
  scope_id        TEXT,
  filter_config   TEXT NOT NULL,
  display_config  TEXT NOT NULL,
  is_system       INTEGER NOT NULL DEFAULT 0,
  is_pinned       INTEGER NOT NULL DEFAULT 0,
  sort_order      INTEGER NOT NULL DEFAULT 0,
  created_at      TEXT NOT NULL
);

-- ============================================================================
-- INDEXES — SQLite needs explicit indexes (no auto-clustering like Snowflake).
-- M1 read patterns:
--   - action_logs by (item_id, actioned_at DESC) — derivation views.
--   - item_memberships by parent_id — list rendering.
-- ============================================================================

CREATE INDEX idx_action_logs_item_actioned ON action_logs (item_id, actioned_at DESC);
CREATE INDEX idx_item_memberships_parent ON item_memberships (parent_id);
