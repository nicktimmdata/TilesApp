-- M1-S6.13 Xb Scheduling: pd-*_date taxonomy collapse to pd-*_datetime (json_object shape).
--
-- Per ADR 0019 (RuleObj.slots Slot[] amendment 2026-05-19) + dec-0014 amendment
-- 2026-05-19. value shape across all 3 datetime pds: {at: ISO 8601, token?: string}.
--
-- Pre-launch sprint: no production data yet, but mig 002/006/008 seeded
-- pd-start_date + pd-end_date + behavior_types JSON references. This mig
-- reshapes forward (CR5 append-only) — old migrations re-run identically on
-- fresh DBs, this one corrects state.

-- 1. Insert the three new json_object pds.
INSERT INTO property_defs (id, name, type, validation, allowed_values, allowed_kinds, defaulted_active_kinds, is_system, created_at) VALUES
  ('pd-start_datetime', 'start_datetime', 'json_object', '{"shape":"{at:ISO,token?:string}"}', NULL, '["regular"]', '["regular"]', 1, '2026-05-19T00:00:00.000Z'),
  ('pd-end_datetime',   'end_datetime',   'json_object', '{"shape":"{at:ISO,token?:string}"}', NULL, '["regular"]', '["regular"]', 1, '2026-05-19T00:00:00.000Z'),
  ('pd-due_datetime',   'due_datetime',   'json_object', '{"shape":"{at:ISO,token?:string}"}', NULL, '["regular"]', '["regular"]', 1, '2026-05-19T00:00:00.000Z');

-- 2. Backfill action_logs rows (no-op pre-launch but spec-correct).
UPDATE action_logs
   SET property_def_id = 'pd-start_datetime',
       value_json      = json_object('at', value_date || 'T00:00:00.000Z'),
       value_date      = NULL
 WHERE property_def_id = 'pd-start_date'
   AND value_date IS NOT NULL;

UPDATE action_logs
   SET property_def_id = 'pd-end_datetime',
       value_json      = json_object('at', value_date || 'T00:00:00.000Z'),
       value_date      = NULL
 WHERE property_def_id = 'pd-end_date'
   AND value_date IS NOT NULL;

-- 3. Backfill item_properties rows.
UPDATE item_properties
   SET property_def_id = 'pd-start_datetime',
       value_json      = json_object('at', value_date || 'T00:00:00.000Z'),
       value_date      = NULL
 WHERE property_def_id = 'pd-start_date'
   AND value_date IS NOT NULL;

UPDATE item_properties
   SET property_def_id = 'pd-end_datetime',
       value_json      = json_object('at', value_date || 'T00:00:00.000Z'),
       value_date      = NULL
 WHERE property_def_id = 'pd-end_date'
   AND value_date IS NOT NULL;

-- 4. Rewrite behavior_types.optional_properties + required_properties JSON cells.
UPDATE behavior_types
   SET optional_properties = REPLACE(optional_properties, 'pd-start_date', 'pd-start_datetime');
UPDATE behavior_types
   SET optional_properties = REPLACE(optional_properties, 'pd-end_date',   'pd-end_datetime');
UPDATE behavior_types
   SET required_properties = REPLACE(required_properties, 'pd-start_date', 'pd-start_datetime');
UPDATE behavior_types
   SET required_properties = REPLACE(required_properties, 'pd-end_date',   'pd-end_datetime');

-- 5. Drop the old date pds.
DELETE FROM property_defs WHERE id IN ('pd-start_date', 'pd-end_date');
