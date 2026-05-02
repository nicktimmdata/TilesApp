-- TilesApp initial schema (10 tables).
-- See CONTEXT.md §4 for the design rationale.
-- JSON payloads are stored as TEXT; parsed/serialized at the DAO boundary.
-- Timestamps are ISO 8601 UTC strings, always set in application code.
-- Cycle detection on item_memberships is enforced in the DAO layer, not the DB.

-- Items: every habit, task, list, goal-container.
-- behaviors[] is the JSON-encoded list of trait names that drive logic.
CREATE TABLE items (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  notes TEXT,
  behaviors TEXT NOT NULL DEFAULT '[]',
  behavior_config TEXT NOT NULL DEFAULT '{}',
  is_archived INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

-- behavior_types: canonical metadata (defaults, JSON Schema, UI hints) for each behavior.
-- Per-item overrides live in items.behavior_config; merge resolves at read time.
CREATE TABLE behavior_types (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL UNIQUE,
  description TEXT,
  default_config TEXT NOT NULL DEFAULT '{}',
  schema TEXT,
  ui_schema TEXT,
  created_at TEXT NOT NULL
);

-- item_memberships: directed graph edges. parent_id must reference an item with 'list' behavior.
-- display_config holds list-context overrides for the rendered child.
CREATE TABLE item_memberships (
  id TEXT PRIMARY KEY,
  parent_id TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  child_id TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  display_config TEXT,
  added_at TEXT NOT NULL
);

-- goals: success criteria attached directly to one item.
-- Active-goal resolution happens in code at read time (see CONTEXT.md §4).
CREATE TABLE goals (
  id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  name TEXT,
  period TEXT NOT NULL,
  target REAL NOT NULL,
  direction TEXT NOT NULL,
  starts_at TEXT,
  ends_at TEXT,
  is_default INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

-- action_logs: immutable domain events. State derives from this stream.
-- source_list_id is analytics-only; deleting the list nulls it out without losing the log row.
CREATE TABLE action_logs (
  id TEXT PRIMARY KEY,
  item_id TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  user_id TEXT NOT NULL,
  actioned_at TEXT NOT NULL,
  behavior TEXT NOT NULL,
  source TEXT NOT NULL,
  source_list_id TEXT REFERENCES items(id) ON DELETE SET NULL,
  note TEXT,
  metadata TEXT
);

-- label_types: top of the three-layer label pattern.
CREATE TABLE label_types (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  allows_multiple INTEGER NOT NULL DEFAULT 1,
  applies_to TEXT NOT NULL DEFAULT '[]',
  display_context TEXT NOT NULL DEFAULT '[]',
  is_system INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

-- labels: instances of a label type ("Health" tag, "Critical" priority).
CREATE TABLE labels (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  label_type_id TEXT NOT NULL REFERENCES label_types(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  color TEXT,
  icon TEXT,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

-- label_assignments: many-to-many via (label_id, entity_id, entity_type).
-- entity_id is not FK'd because entity_type varies; validated in the DAO.
CREATE TABLE label_assignments (
  label_id TEXT NOT NULL REFERENCES labels(id) ON DELETE CASCADE,
  entity_id TEXT NOT NULL,
  entity_type TEXT NOT NULL,
  assigned_at TEXT NOT NULL,
  PRIMARY KEY (label_id, entity_id, entity_type)
);

-- nfc_tags: tag UID -> item mapping for scan-to-log.
CREATE TABLE nfc_tags (
  id TEXT PRIMARY KEY,
  tag_uid TEXT NOT NULL UNIQUE,
  item_id TEXT REFERENCES items(id) ON DELETE SET NULL,
  user_id TEXT NOT NULL,
  label TEXT,
  created_at TEXT NOT NULL
);

-- views: saved filter trees + display configs (smart lists).
-- scope_id intentionally not FK'd because the target depends on scope_type.
CREATE TABLE views (
  id TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  name TEXT NOT NULL,
  scope_type TEXT NOT NULL,
  scope_id TEXT,
  filter_config TEXT NOT NULL DEFAULT '{}',
  display_config TEXT NOT NULL DEFAULT '{}',
  is_system INTEGER NOT NULL DEFAULT 0,
  is_pinned INTEGER NOT NULL DEFAULT 0,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);

-- Indexes for the M1 query patterns (CONTEXT.md §7).
CREATE INDEX idx_action_logs_item_actioned ON action_logs(item_id, actioned_at DESC);
CREATE INDEX idx_item_memberships_parent   ON item_memberships(parent_id, sort_order);
CREATE INDEX idx_item_memberships_child    ON item_memberships(child_id);
CREATE INDEX idx_goals_item_period         ON goals(item_id, period);
CREATE INDEX idx_label_assignments_entity  ON label_assignments(entity_id, entity_type);
