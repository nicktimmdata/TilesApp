-- M1-S6.6 seed 14 regular-kind system property_defs.
-- Source: M1-S6.5-prep.md line 101 (post-smoke-test scope addition row for
-- migration 008); foundation-split spec §S6.6 row.
--
-- Per occurrence-as-item reframe (ADR 0019 2026-05-14):
--   - `cardinality` column DROPPED in migration 004 — replaced by
--     allowed_kinds JSON + defaulted_active_kinds JSON.
--   - This file seeds regular-kind pds only; occurrence-only pds (pd-tap,
--     pd-scheduled_at, pd-actioned_at, pd-aura, pd-severity, pd-occurrence_color)
--     seed in S6.7's 011_seed_pd_occurrence.sql (split-convention decided at
--     S6.6 plan dispatch: separate file numbered 011 to keep 008 single-purpose
--     for regular kind).
--
-- `pd-bound` DROPPED entirely (Window B story 22 review 2026-05-12) — presence
-- of date-bounded / count-bounded in items.behaviors[] is the canonical signal.
--
-- `pd-recurrence` shape per ADR 0019 Amendment 2026-05-16 — json_array of
-- RuleObj fragments. Single-rule case writes `[{rule}]`; each fragment has a
-- stable uuid id inside value_json.
--
-- `pd-auto_extension_rule` default = strict (Window B story 20 review 2026-05-12).

INSERT INTO property_defs (id, name, type, validation, allowed_values, allowed_kinds, defaulted_active_kinds, is_system, created_at) VALUES
  ('pd-notes',                 'notes',                 'text',       NULL,                                                NULL,                                            '["regular","occurrence"]', '["regular","occurrence"]', 1, '2026-05-16T00:00:00.000Z'),
  ('pd-checklist',             'checklist',             'json_array', '{"shape":"bullet"}',                                NULL,                                            '["regular","occurrence"]', '["regular"]',              1, '2026-05-16T00:00:00.000Z'),
  ('pd-recurs_with_parent',    'recurs_with_parent',    'number',     '{"min":0,"max":1}',                                 NULL,                                            '["regular"]',              '["regular"]',              1, '2026-05-16T00:00:00.000Z'),
  ('pd-recurrence',            'recurrence',            'json_array', '{"shape":"array<RuleObj>","empty_means_no_recurrence":true}', NULL,                                 '["regular"]',              '["regular"]',              1, '2026-05-16T00:00:00.000Z'),
  ('pd-cadence',               'cadence',               'text',       NULL,                                                NULL,                                            '["regular"]',              '["regular"]',              1, '2026-05-16T00:00:00.000Z'),
  ('pd-start_date',            'start_date',            'date',       NULL,                                                NULL,                                            '["regular"]',              '["regular"]',              1, '2026-05-16T00:00:00.000Z'),
  ('pd-end_date',              'end_date',              'date',       NULL,                                                NULL,                                            '["regular"]',              '["regular"]',              1, '2026-05-16T00:00:00.000Z'),
  ('pd-late_threshold_min',    'late_threshold_min',    'number',     '{"min":0}',                                         NULL,                                            '["regular"]',              '["regular"]',              1, '2026-05-16T00:00:00.000Z'),
  ('pd-early_threshold_min',   'early_threshold_min',   'number',     '{"min":0}',                                         NULL,                                            '["regular"]',              '["regular"]',              1, '2026-05-16T00:00:00.000Z'),
  ('pd-count_target',          'count_target',          'number',     '{"min":0}',                                         NULL,                                            '["regular"]',              '["regular"]',              1, '2026-05-16T00:00:00.000Z'),
  ('pd-tracked_properties',    'tracked_properties',    'json_array', NULL,                                                NULL,                                            '["regular"]',              '["regular"]',              1, '2026-05-16T00:00:00.000Z'),
  ('pd-is_adhoc',              'is_adhoc',              'number',     '{"min":0,"max":1}',                                 NULL,                                            '["regular"]',              '["regular"]',              1, '2026-05-16T00:00:00.000Z'),
  ('pd-auto_extension_rule',   'auto_extension_rule',   'text',       NULL,                                                '["strict","user_confirm","fixed"]',             '["regular"]',              '["regular"]',              1, '2026-05-16T00:00:00.000Z'),
  ('pd-tracker_color',         'tracker_color',         'text',       NULL,                                                NULL,                                            '["regular"]',              '["regular"]',              1, '2026-05-16T00:00:00.000Z');
