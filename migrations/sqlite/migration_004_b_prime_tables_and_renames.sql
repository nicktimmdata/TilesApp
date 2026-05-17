-- M1-S6.5 schema foundation.
-- 1) Production rename: behavior_types.schema → schema_json.
--    Aligns production with sqlite-smoke/ baseline (Snowflake-keyword-safe).
--    Source: M1-S6.5-prep.md 2026-05-11 Light decision.
-- 2) Production rename: views → app_views.
--    Same rationale.
-- 3) Create property_defs (empty). System rows seed in S6.6 / S6.7 per spec
--    (regular-kind pds in S6.6, occurrence-only pds in S6.7). See dec-0014 +
--    ADR 0019 for the cardinality → allowed_kinds reframe.
-- 4) Create item_properties (empty). Per-item value cache for ALL field_set
--    events (storage unification per dec-0014 Amendment 2026-05-14).

-- ── 1. behavior_types.schema → schema_json ───────────────────────────────────
ALTER TABLE behavior_types RENAME COLUMN schema TO schema_json;

-- ── 2. views → app_views ─────────────────────────────────────────────────────
ALTER TABLE views RENAME TO app_views;

-- ── 3. property_defs ─────────────────────────────────────────────────────────
-- allowed_kinds: JSON array of items.kind values where this pd CAN be set.
-- defaulted_active_kinds: subset where the pd auto-appears in default UI.
CREATE TABLE property_defs (
  id                      TEXT PRIMARY KEY,
  name                    TEXT NOT NULL UNIQUE,
  type                    TEXT NOT NULL,
  validation              TEXT,
  allowed_values          TEXT,
  allowed_kinds           TEXT NOT NULL DEFAULT '[]',
  defaulted_active_kinds  TEXT NOT NULL DEFAULT '[]',
  is_system               INTEGER NOT NULL DEFAULT 0,
  created_at              TEXT NOT NULL
);

-- ── 4. item_properties ───────────────────────────────────────────────────────
-- Exactly one of value_text / value_num / value_date / value_json is populated
-- per row; the type is determined by the referenced property_defs.type.
CREATE TABLE item_properties (
  item_id          TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  property_def_id  TEXT NOT NULL REFERENCES property_defs(id) ON DELETE RESTRICT,
  value_text       TEXT,
  value_num        REAL,
  value_date       TEXT,
  value_json       TEXT,
  updated_at       TEXT NOT NULL,
  PRIMARY KEY (item_id, property_def_id)
);
