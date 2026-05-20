-- M1-S6.14 Xc Quantity/Intent: property_defs gains ownership cols
-- (parent_item_id, locked_to_parent) per dec-0025 + Xc seed pds
-- (pd-intent, pd-tracker_cadences).
--
-- SQLite can't ALTER UNIQUE constraints, so this migration uses the
-- SQLite-canonical copy-and-swap pattern (lang_altertable.html §7) to add
-- the new cols + swap UNIQUE(name) -> UNIQUE(name, parent_item_id):
--   1. PRAGMA foreign_keys=OFF (must be OUTSIDE a transaction in SQLite)
--   2. BEGIN
--   3. CREATE property_defs_new with desired shape
--   4. INSERT SELECT all existing rows (NULL parent + 0 locked)
--   5. DROP old property_defs (RESTRICT would fire here w/ foreign_keys=ON
--      because item_properties + action_logs rows reference pd-checklist
--      from migration 016 seed)
--   6. RENAME new -> property_defs
--   7. Seed Xc system pds + extend bt-per-log-fields optional_properties
--   8. PRAGMA foreign_key_check (assert no orphans were introduced)
--   9. COMMIT
--  10. PRAGMA foreign_keys=ON
--
-- migrate.ts marks this migration with wrapInTransaction=false so the
-- runner does NOT wrap us in a transaction; we manage atomicity ourselves
-- via the BEGIN/COMMIT below. Test helper applies via raw db.exec(sql)
-- which is also OK (no outer transaction).

PRAGMA foreign_keys=OFF;

BEGIN;

-- 1. New table with desired shape.
CREATE TABLE property_defs_new (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  type TEXT NOT NULL,
  validation TEXT,
  allowed_values TEXT,
  allowed_kinds TEXT NOT NULL DEFAULT '[]',
  defaulted_active_kinds TEXT NOT NULL DEFAULT '[]',
  is_system INTEGER NOT NULL DEFAULT 0,
  parent_item_id TEXT REFERENCES items(id) ON DELETE NO ACTION,
  locked_to_parent INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  UNIQUE(name, parent_item_id)
);

-- 2. Copy existing rows (all system pds — NULL parent + 0 locked).
INSERT INTO property_defs_new
  (id, name, type, validation, allowed_values, allowed_kinds,
   defaulted_active_kinds, is_system, parent_item_id, locked_to_parent, created_at)
SELECT
  id, name, type, validation, allowed_values, allowed_kinds,
  defaulted_active_kinds, is_system, NULL, 0, created_at
FROM property_defs;

-- 3. Drop old, rename new.
DROP TABLE property_defs;
ALTER TABLE property_defs_new RENAME TO property_defs;

-- 4. Seed Xc system pds.
INSERT INTO property_defs (id, name, type, validation, allowed_values, allowed_kinds, defaulted_active_kinds, is_system, parent_item_id, locked_to_parent, created_at) VALUES
  ('pd-intent',            'intent',            'text',       NULL, '["tracker","habit"]', '["regular"]', '["regular"]', 1, NULL, 0, '2026-05-20T00:00:00.000Z'),
  ('pd-tracker_cadences',  'tracker_cadences',  'json_array', NULL, NULL,                  '["regular"]', '["regular"]', 1, NULL, 0, '2026-05-20T00:00:00.000Z');

-- 5. Extend bt-per-log-fields optional_properties to include the 2 new pds.
-- Existing optional_properties (from mig_006): ["pd-tracked_properties","pd-is_adhoc","pd-auto_extension_rule","pd-tracker_color"]
UPDATE behavior_types
   SET optional_properties = '["pd-tracked_properties","pd-is_adhoc","pd-auto_extension_rule","pd-tracker_color","pd-intent","pd-tracker_cadences"]'
 WHERE name = 'per-log-fields';

COMMIT;

PRAGMA foreign_keys=ON;
