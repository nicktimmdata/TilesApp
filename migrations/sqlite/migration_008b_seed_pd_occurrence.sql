-- M1-S6.7 seed 6 occurrence-only system property_defs.
-- Source: foundation-split spec §S6.7 row (line 79); M1-S6.5-prep.md line 101
-- (post-smoke-test scope addition); dec-0019 (occurrence-as-item).
--
-- Filename note: prior plan drafts referenced `011_seed_pd_occurrence.sql`.
-- Renamed to `008b` at S6.7 plan dispatch — sibling pairing with S6.6's
-- `008_seed_pd_regular.sql` for grep clarity; 011 reserved for S6.9 people
-- primitive per foundation-split spec Amendments 2026-05-17 §S6.9.
--
-- Per occurrence-as-item reframe (ADR 0019 2026-05-14):
--   - allowed_kinds=["occurrence"] gates these pds to occurrence rows.
--   - defaulted_active_kinds=["occurrence"] auto-surfaces them in occurrence UI.
--
-- pd-tap: the "this slot was tapped" signal. value_text carries source
--   ("manual" | "nfc" | "widget" | ...). Recorded on every materialize via
--   tapDispatcher → writePath.recordAction (S6.7 wiring).
-- pd-scheduled_at: original slot datetime the occurrence represents.
--   Mirrors items.original_slot for fast pd-keyed queries.
-- pd-actioned_at: when the user actually did it (separate from pd-scheduled_at
--   for late/early backfill analytics).
-- pd-aura: free-text mood/context tag. Carry-over from per-log capture forms.
-- pd-severity: 0..5 numeric severity (skip/late/early/on-time/early-bonus
--   semantics decided at UI sprint).
-- pd-occurrence_color: optional per-occurrence color tag for calendar
--   surfaces (overrides parent's tracker_color if set).

INSERT INTO property_defs (id, name, type, validation, allowed_values, allowed_kinds, defaulted_active_kinds, is_system, created_at) VALUES
  ('pd-tap',              'tap',              'text',   NULL,                NULL, '["occurrence"]', '["occurrence"]', 1, '2026-05-17T00:00:00.000Z'),
  ('pd-scheduled_at',     'scheduled_at',     'date',   NULL,                NULL, '["occurrence"]', '["occurrence"]', 1, '2026-05-17T00:00:00.000Z'),
  ('pd-actioned_at',      'actioned_at',      'date',   NULL,                NULL, '["occurrence"]', '["occurrence"]', 1, '2026-05-17T00:00:00.000Z'),
  ('pd-aura',             'aura',             'text',   NULL,                NULL, '["occurrence"]', '["occurrence"]', 1, '2026-05-17T00:00:00.000Z'),
  ('pd-severity',         'severity',         'number', '{"min":0,"max":5}', NULL, '["occurrence"]', '["occurrence"]', 1, '2026-05-17T00:00:00.000Z'),
  ('pd-occurrence_color', 'occurrence_color', 'text',   NULL,                NULL, '["occurrence"]', '["occurrence"]', 1, '2026-05-17T00:00:00.000Z');
