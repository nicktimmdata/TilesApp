-- M1-S6.9 dec-0022 — people + item_people identity primitive (M1 = data only).
-- people = WHO (identity, color, optional user_id link); labels = HOW DISPLAYED.
-- 6-role enum on 2 axes:
--   permission: {owner, editor, logger, viewer}
--   semantic:   {subject, actor}
-- One person × one item × one role per row; multi-role via multi-row.
-- CHECK at DB layer = NS-5 carve-out per dec-0016 items.kind precedent
-- (foreign-key-style enum guard, not business rule).
-- 'person-self' seed = hardcoded local identity; user_id NULL pre-auth.
-- M1 scope: identity + role declaration ONLY. Permissions enforcement,
-- UI, smart-defaults, backfill = M2 family-mode (dec-0022 leaves open).

CREATE TABLE people (
  id            TEXT NOT NULL PRIMARY KEY,
  display_name  TEXT NOT NULL,
  color         TEXT,
  user_id       TEXT,
  is_self       INTEGER NOT NULL DEFAULT 0,
  created_at    TEXT NOT NULL
);

CREATE TABLE item_people (
  item_id     TEXT NOT NULL REFERENCES items(id) ON DELETE CASCADE,
  person_id   TEXT NOT NULL REFERENCES people(id) ON DELETE CASCADE,
  role        TEXT NOT NULL CHECK(role IN ('owner','editor','logger','viewer','subject','actor')),
  created_at  TEXT NOT NULL,
  PRIMARY KEY (item_id, person_id, role)
);

CREATE INDEX idx_item_people_person ON item_people(person_id, role);

INSERT INTO people (id, display_name, color, user_id, is_self, created_at) VALUES
  ('person-self', 'Me', NULL, NULL, 1, '2026-05-17T00:00:00.000Z');
