-- M1-S6.10 F5 — Practice Organizer dogfood seed.
-- Source: M1-S6.10-prep.md Resolved decision F5 (2026-05-17).
-- Validates uiSettingsResolver per-(surface × item) chain with two settings:
--   hide_completed_on_surface (list-level, keyed (list, widget))
--   accent_color              (item-level, keyed (member, widget))
-- Both resolve via DEFAULT_CHAIN ['item_object','item','object','default'].
-- completable_within_list seeded for future S7 in-list tap semantics; widget
-- stub does NOT exercise it this sprint (object_id=NULL — broad-scope item flag).
-- pd-checklist already seeded as a system pd in migration_008_seed_pd_regular
-- (type='json_array'); here we just write the field_set log + the materialized
-- item_properties row for "Practice Equipment Packed".

-- 1. Widget object (the surface).
INSERT INTO objects (id, type, name, user_id, created_at) VALUES
  ('obj-practice-widget', 'widget', 'Practice Widget', 'local-user', '2026-05-17T00:00:00.000Z');

-- 2. List + 7 members. All kind='regular' (default), original_slot NULL per
--    items_lineage CHECK. Recurrence rules / per-instance scheduling not seeded
--    — F5 is data + resolver wiring only, no tap-to-complete / materialization.
INSERT INTO items (id, user_id, name, behaviors, behavior_config, is_archived, created_at) VALUES
  ('it-practice-organizer', 'local-user', 'Practice Organizer',          '["list","scheduled"]',        '{}', 0, '2026-05-17T00:00:00.000Z'),
  ('it-saw-weird-thing',    'local-user', 'Saw That Weird Thing',        '["countable"]',               '{}', 0, '2026-05-17T00:00:00.000Z'),
  ('it-filled-tires',       'local-user', 'Filled Tires',                '["countable"]',               '{}', 0, '2026-05-17T00:00:00.000Z'),
  ('it-practice-plan',      'local-user', 'Practice Plan',               '["completable","scheduled"]', '{}', 0, '2026-05-17T00:00:00.000Z'),
  ('it-availability-email', 'local-user', 'Availability Reminder Email', '["completable","scheduled"]', '{}', 0, '2026-05-17T00:00:00.000Z'),
  ('it-equipment-packed',   'local-user', 'Practice Equipment Packed',   '["completable","scheduled"]', '{}', 0, '2026-05-17T00:00:00.000Z'),
  ('it-positive',           'local-user', 'Practice-Specific Positive',  '["countable"]',               '{}', 0, '2026-05-17T00:00:00.000Z'),
  ('it-negative',           'local-user', 'Practice-Specific Negative',  '["countable"]',               '{}', 0, '2026-05-17T00:00:00.000Z');

-- 3. Memberships (list → 7 children).
INSERT INTO item_memberships (id, parent_id, child_id, sort_order, added_at) VALUES
  ('mem-po-1', 'it-practice-organizer', 'it-saw-weird-thing',    0, '2026-05-17T00:00:00.000Z'),
  ('mem-po-2', 'it-practice-organizer', 'it-filled-tires',       1, '2026-05-17T00:00:00.000Z'),
  ('mem-po-3', 'it-practice-organizer', 'it-practice-plan',      2, '2026-05-17T00:00:00.000Z'),
  ('mem-po-4', 'it-practice-organizer', 'it-availability-email', 3, '2026-05-17T00:00:00.000Z'),
  ('mem-po-5', 'it-practice-organizer', 'it-equipment-packed',   4, '2026-05-17T00:00:00.000Z'),
  ('mem-po-6', 'it-practice-organizer', 'it-positive',           5, '2026-05-17T00:00:00.000Z'),
  ('mem-po-7', 'it-practice-organizer', 'it-negative',           6, '2026-05-17T00:00:00.000Z');

-- 4. lt-scope labels: 2 external, 5 internal. Drives F5 widget filter logic
--    + downstream completable_within_list flow.
INSERT INTO label_assignments (label_id, entity_id, entity_type, assigned_at) VALUES
  ('label-scope-external', 'it-saw-weird-thing',    'item', '2026-05-17T00:00:00.000Z'),
  ('label-scope-external', 'it-filled-tires',       'item', '2026-05-17T00:00:00.000Z'),
  ('label-scope-internal', 'it-practice-plan',      'item', '2026-05-17T00:00:00.000Z'),
  ('label-scope-internal', 'it-availability-email', 'item', '2026-05-17T00:00:00.000Z'),
  ('label-scope-internal', 'it-equipment-packed',   'item', '2026-05-17T00:00:00.000Z'),
  ('label-scope-internal', 'it-positive',           'item', '2026-05-17T00:00:00.000Z'),
  ('label-scope-internal', 'it-negative',           'item', '2026-05-17T00:00:00.000Z');

-- 5. object_settings (10 rows total).
--    hide_completed_on_surface (1) — list-level on widget surface.
--    accent_color              (7) — per-(member × widget) override.
--    completable_within_list   (2) — external items get in-list tap semantics.
--                                    object_id=NULL = broad item flag; future
--                                    list-context keying lands when consumer needs it.
INSERT INTO object_settings (id, key, value_text, value_num, value_json, item_id, object_id, created_at) VALUES
  ('os-po-hide-completed',  'hide_completed_on_surface', NULL,      1,    NULL, 'it-practice-organizer', 'obj-practice-widget', '2026-05-17T00:00:00.000Z'),
  ('os-po-accent-saw',      'accent_color',              '#a855f7', NULL, NULL, 'it-saw-weird-thing',    'obj-practice-widget', '2026-05-17T00:00:00.000Z'),
  ('os-po-accent-tires',    'accent_color',              '#3b82f6', NULL, NULL, 'it-filled-tires',       'obj-practice-widget', '2026-05-17T00:00:00.000Z'),
  ('os-po-accent-plan',     'accent_color',              '#22c55e', NULL, NULL, 'it-practice-plan',      'obj-practice-widget', '2026-05-17T00:00:00.000Z'),
  ('os-po-accent-email',    'accent_color',              '#eab308', NULL, NULL, 'it-availability-email', 'obj-practice-widget', '2026-05-17T00:00:00.000Z'),
  ('os-po-accent-packed',   'accent_color',              '#84cc16', NULL, NULL, 'it-equipment-packed',   'obj-practice-widget', '2026-05-17T00:00:00.000Z'),
  ('os-po-accent-positive', 'accent_color',              '#10b981', NULL, NULL, 'it-positive',           'obj-practice-widget', '2026-05-17T00:00:00.000Z'),
  ('os-po-accent-negative', 'accent_color',              '#ef4444', NULL, NULL, 'it-negative',           'obj-practice-widget', '2026-05-17T00:00:00.000Z'),
  ('os-po-cwl-saw',         'completable_within_list',   NULL,      1,    NULL, 'it-saw-weird-thing',    NULL,                  '2026-05-17T00:00:00.000Z'),
  ('os-po-cwl-tires',       'completable_within_list',   NULL,      1,    NULL, 'it-filled-tires',       NULL,                  '2026-05-17T00:00:00.000Z');

-- 6. pd-checklist value for "Practice Equipment Packed". Bullets are dogfood
--    placeholders; will swap on user input. Both action_log (event source) +
--    item_properties (read cache) per writePath contract.
INSERT INTO action_logs
  (id, item_id, user_id, actioned_at, created_at, event_type, behavior, source,
   occurrence_id, property_def_id, value_text, value_num, value_date, value_json, payload)
VALUES
  ('al-po-checklist-seed', 'it-equipment-packed', 'local-user',
   '2026-05-17T00:00:00.000Z', '2026-05-17T00:00:00.000Z',
   'field_set', NULL, 'seed',
   'occ-po-checklist-seed', 'pd-checklist',
   NULL, NULL, NULL, '["tent","cones","balls","water","first-aid kit"]', NULL);

INSERT INTO item_properties (item_id, property_def_id, value_text, value_num, value_date, value_json, updated_at) VALUES
  ('it-equipment-packed', 'pd-checklist', NULL, NULL, NULL,
   '["tent","cones","balls","water","first-aid kit"]', '2026-05-17T00:00:00.000Z');
