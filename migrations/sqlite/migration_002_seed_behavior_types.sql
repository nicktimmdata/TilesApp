-- Seed the six canonical behavior types. See CONTEXT.md §4 (behavior_types)
-- and decisions/0002. Hard-coded ids let app code reference these rows by
-- name without first round-tripping through a SELECT. default_config and
-- schema start empty; per-behavior config keys land in later sprints.

INSERT INTO behavior_types (id, name, description, default_config, schema, ui_schema, created_at) VALUES
  ('bt-list',            'list',            'Container for other items.',                    '{}', NULL, NULL, '2026-05-04T00:00:00.000Z'),
  ('bt-recurring_habit', 'recurring_habit', 'Tap to log; tracks streaks and frequency.',     '{}', NULL, NULL, '2026-05-04T00:00:00.000Z'),
  ('bt-checklist',       'checklist',       'Items to check off.',                           '{}', NULL, NULL, '2026-05-04T00:00:00.000Z'),
  ('bt-alertable',       'alertable',       'Fires a notification when stale.',              '{}', NULL, NULL, '2026-05-04T00:00:00.000Z'),
  ('bt-scheduled',       'scheduled',       'Date-bounded countdown to a moment.',           '{}', NULL, NULL, '2026-05-04T00:00:00.000Z'),
  ('bt-countable',       'countable',       'Numeric count modifier on another behavior.',   '{}', NULL, NULL, '2026-05-04T00:00:00.000Z');
