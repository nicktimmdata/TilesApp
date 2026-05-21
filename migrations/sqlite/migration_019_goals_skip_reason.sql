-- M1-S7 Goals: add excused_mode_enabled column to goals + seed pd-skip_reason.
--
-- excused_mode_enabled gates the "Excused" quick-action visibility per goal.
-- Default OFF — user opts in per goal via Goal Editor sheet (dec-0013 §Q4).
--
-- pd-skip_reason is occurrence-only (allowed_kinds=[occurrence]); field_set
-- value writes via writePath.recordAction on occurrence items, read by
-- currentStreak derivation when walking back periods.

-- 1. Add excused_mode_enabled to goals (SQLite ALTER ADD COLUMN is in-place;
--    no copy-and-swap needed since we're adding NOT NULL w/ DEFAULT).
ALTER TABLE goals ADD COLUMN excused_mode_enabled INTEGER NOT NULL DEFAULT 0;

-- 2. Seed pd-skip_reason (occurrence-only text pd; values 'wont_do' | 'excused').
INSERT INTO property_defs
  (id, name, type, validation, allowed_values, allowed_kinds, defaulted_active_kinds, is_system, parent_item_id, locked_to_parent, created_at)
VALUES
  ('pd-skip_reason', 'skip_reason', 'text', NULL, '["wont_do","excused"]', '["occurrence"]', '[]', 1, NULL, 0, '2026-05-20T00:00:00.000Z');
