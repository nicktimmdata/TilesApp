-- M1-S6.9 dec-0020 — UI object storage.
-- objects + object_settings = direct-mutation, NOT event-sourced
-- (inv-001 carve-out; CLAUDE.md Critical Rule 14).
-- object_settings.item_id + object_id are NULL-able; scope = which is set.
-- ON DELETE CASCADE on both FKs per M1-S6.9-prep.md Light decision
-- 2026-05-17: hard-delete of items OR objects atomically removes dependent
-- overrides. Soft-delete (is_archived=1) does NOT fire FK — overrides
-- persist for archived items so re-unarchive restores them.
-- objects.type is free-text (no CHECK constraint, no seed) per dec-0020 lock.

CREATE TABLE objects (
  id          TEXT PRIMARY KEY NOT NULL,
  type        TEXT NOT NULL,
  name        TEXT NOT NULL,
  user_id     TEXT,
  created_at  TEXT NOT NULL
);

CREATE TABLE object_settings (
  id          TEXT PRIMARY KEY NOT NULL,
  key         TEXT NOT NULL,
  value_text  TEXT,
  value_num   REAL,
  value_json  TEXT,
  item_id     TEXT REFERENCES items(id) ON DELETE CASCADE,
  object_id   TEXT REFERENCES objects(id) ON DELETE CASCADE,
  created_at  TEXT NOT NULL
);

CREATE INDEX idx_object_settings_key_item_object
  ON object_settings(key, item_id, object_id);

CREATE INDEX idx_object_settings_item ON object_settings(item_id);
CREATE INDEX idx_object_settings_object ON object_settings(object_id);
