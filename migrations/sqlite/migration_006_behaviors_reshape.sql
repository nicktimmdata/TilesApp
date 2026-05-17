-- M1-S6.6 behavior_types reshape.
-- Source: dec-0017 lock #5 (8-behavior catalog; loggable dropped); Window B
-- story 24 review 2026-05-12 (`list` BLOCKED on brainstorm-queue entry
-- "List behavior — full management surface" — seed 7 rows, not 8).
-- Sources: M1-S6.5-prep.md §"Behavior catalog reshape"; foundation-split spec
-- §S6.6 row.
--
-- 1) DROP the retired seeds (recurring_habit + checklist; loggable was
--    never seeded in 002, so no DELETE needed for it). Also drop `list` —
--    it's BLOCKED on the brainstorm-queue entry and will be re-seeded by a
--    future migration once the management-surface design lands.
-- 2) ADD required_properties + optional_properties JSON-array TEXT cols per
--    dec-0014 B′ (each behavior declares which pds it consumes).
-- 3) INSERT the 7 post-reshape behaviors (list blocked).

-- ── 1. Drop retired seeds ────────────────────────────────────────────────────
DELETE FROM behavior_types WHERE name IN ('recurring_habit', 'checklist', 'list');

-- ── 2. New columns ───────────────────────────────────────────────────────────
ALTER TABLE behavior_types ADD COLUMN required_properties TEXT NOT NULL DEFAULT '[]';
ALTER TABLE behavior_types ADD COLUMN optional_properties TEXT NOT NULL DEFAULT '[]';

-- ── 3. Insert post-reshape catalog (7 rows) ──────────────────────────────────
-- `scheduled` is already seeded by migration 002 — re-stating its row would
-- collide on the UNIQUE(name) constraint. UPDATE preserves the existing
-- `bt-scheduled` id; same for `alertable` and `countable`.
UPDATE behavior_types
   SET required_properties = '["pd-recurrence"]',
       optional_properties = '["pd-cadence","pd-start_date","pd-end_date","pd-recurs_with_parent"]'
 WHERE name = 'scheduled';

UPDATE behavior_types
   SET required_properties = '[]',
       optional_properties = '["pd-late_threshold_min","pd-early_threshold_min"]'
 WHERE name = 'alertable';

UPDATE behavior_types
   SET required_properties = '[]',
       optional_properties = '[]'
 WHERE name = 'countable';

-- The four new behaviors join the table. IDs follow `bt-<name>` convention
-- (note the dashes — TEXT column, no SQL constraint on hyphens).
INSERT INTO behavior_types (id, name, description, default_config, schema_json, ui_schema, required_properties, optional_properties, created_at) VALUES
  ('bt-completable',     'completable',     'Item carries a completion state; mark-done is the dispatch.',                  '{}', NULL, NULL, '[]',                                                                             '[]',                                                                          '2026-05-16T00:00:00.000Z'),
  ('bt-date-bounded',    'date-bounded',    'Item is gated by start / end dates; presence is the canonical signal.',        '{}', NULL, NULL, '["pd-start_date","pd-end_date"]',                                                '[]',                                                                          '2026-05-16T00:00:00.000Z'),
  ('bt-count-bounded',   'count-bounded',   'Item is gated by a target count; presence is the canonical signal.',           '{}', NULL, NULL, '["pd-count_target"]',                                                            '[]',                                                                          '2026-05-16T00:00:00.000Z'),
  ('bt-per-log-fields',  'per-log-fields',  'Item advertises a per-event capture form; carries optional tracker/habit pds.', '{}', NULL, NULL, '[]',                                                                             '["pd-tracked_properties","pd-is_adhoc","pd-auto_extension_rule","pd-tracker_color"]', '2026-05-16T00:00:00.000Z');
