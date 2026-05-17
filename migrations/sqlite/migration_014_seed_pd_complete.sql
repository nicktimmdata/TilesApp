-- M1-S6.9 — seed pd-complete property_def.
-- Shape locked in M1-S6.9-prep.md Light decisions 2026-05-17:
--   type='number' matches migration_008 precedent for boolean pds
--     (pd-recurs_with_parent, pd-is_adhoc).
--   validation={min:0,max:1}.
--   allowed_kinds=['regular','occurrence'] — occurrence inclusion supports
--     done.ts:23 effectiveProperty origin-walk on occurrences.
--   defaulted_active_kinds=['regular'] — occurrence-side complete is opt-in.
--   is_system=1.
-- done.ts:24–28 reads both value_text==='true' (legacy local-seed branch,
-- dead-on-read after this migration) and value_num===1 (canonical).
-- Cleanup of dead branch deferred (harmless).

INSERT INTO property_defs (id, name, type, validation, allowed_values, allowed_kinds, defaulted_active_kinds, is_system, created_at) VALUES
  ('pd-complete', 'complete', 'number', '{"min":0,"max":1}', NULL, '["regular","occurrence"]', '["regular"]', 1, '2026-05-17T00:00:00.000Z');
