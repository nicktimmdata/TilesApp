-- M1-S6.6 action_logs DROP+CREATE.
-- Source: dec-0014 Resolved refinements + Amendment 2026-05-12 (event_type
-- collapsed to {field_set, lifecycle}); dec-0014 Amendment 2026-05-14
-- (payload extended to field_set rows w/ nested namespace); ADR 0019 Amendment
-- 2026-05-16 (`pd-recurrence` json_array — stored via this table's value_json);
-- M1-S6.5-prep.md §"New schema work" line 100; foundation-split spec §S6.6.
--
-- Pre-launch — no data preservation per spec line 100. DROP TABLE wipes any
-- legacy 001-shape rows.
--
-- New columns vs 001:
--   - created_at       — when the row was written (vs actioned_at = when the
--                        user did the thing). Difference signals a backfill.
--   - event_type       — enum {field_set, lifecycle} via CHECK.
--   - occurrence_id    — NOT NULL; minted per recordAction() call; correlates
--                        all rows for one user action (dec-0018 canonical
--                        event-correlation field).
--   - property_def_id  — FK to property_defs(id); nullable (lifecycle rows
--                        carry no pd). REFERENCES property_defs ON DELETE
--                        RESTRICT mirrors item_properties.
--   - value_text/num/date/json — typed value columns per dec-0014 B′. Exactly
--                        one populated per field_set row; all NULL on
--                        lifecycle.
--   - payload          — TEXT, nested namespaced JSON shape
--                        {source_details, history, <future_ns>} (2026-05-14
--                        lock). Empty = NULL. Lifecycle rows carry their
--                        action enum + per-action keys here.
-- behavior / source / source_list_id rebalanced — behavior now NULLABLE
-- because lifecycle:label_assigned carries no driving behavior; source still
-- present; source_list_id moved into payload.source_details to keep the
-- main row narrow.

DROP TABLE IF EXISTS action_logs;

CREATE TABLE action_logs (
  id              TEXT PRIMARY KEY,
  item_id         TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  user_id         TEXT NOT NULL,
  actioned_at     TEXT NOT NULL,
  created_at      TEXT NOT NULL,
  event_type      TEXT NOT NULL CHECK (event_type IN ('field_set', 'lifecycle')),
  behavior        TEXT,
  source          TEXT NOT NULL,
  occurrence_id   TEXT NOT NULL,
  property_def_id TEXT REFERENCES property_defs(id) ON DELETE RESTRICT,
  value_text      TEXT,
  value_num       REAL,
  value_date      TEXT,
  value_json      TEXT,
  payload         TEXT
);

CREATE INDEX idx_action_logs_item_pd_actioned ON action_logs(item_id, property_def_id, actioned_at);
CREATE INDEX idx_action_logs_occurrence_pd ON action_logs(occurrence_id, property_def_id);
CREATE INDEX idx_action_logs_item_actioned ON action_logs(item_id, actioned_at);
