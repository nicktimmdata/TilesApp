-- M1-S6.5 items lineage columns.
-- Source: ADR 0019 §key_locks + dec-0016 Amendment 2026-05-14 + M1-S6.5-prep.md.
--
-- Five new columns on items:
--   - kind                  enum {regular | occurrence}, NOT NULL DEFAULT 'regular'.
--                           Replaces is_template INTEGER (Path B+C lock 2026-05-14:
--                           template intent migrates to a templates side table that
--                           lands in S6.7).
--   - cloned_from_id        FK to items.id; immediate source clone OR parent of
--                           materialized occurrence (kind disambiguates).
--   - origin_id             FK to items.id; root of lineage chain OR parent
--                           definition of materialized occurrence.
--   - original_slot         ISO 8601 datetime — frozen rule-slot at materialization
--                           time. NULL for kind='regular', NOT NULL for
--                           kind='occurrence' (enforced by CHECK below).
--   - tracking_depth        nullable integer; 1=basic, 2=detailed, etc.
--
-- Three indexes for the M1 hot read paths (dashboard kind=regular; calendar
-- kind=occurrence AND origin_id=X; lineage aggregate id=X OR origin_id=X).
--
-- CHECK: kind ∈ {regular, occurrence} AND (kind='regular' AND original_slot IS
-- NULL) OR (kind='occurrence' AND original_slot IS NOT NULL).
-- NS-5 carve-out: structural identity invariant (per spec line 57), not
-- business-rule validation.
--
-- NO UNIQUE partial index on (origin_id, original_slot) — dropped 2026-05-16
-- per ADR 0019 Amendment (fragment grammar). Race-safety moves to the app-level
-- materialization handler in S6.7.

ALTER TABLE items ADD COLUMN cloned_from_id TEXT REFERENCES items(id);
ALTER TABLE items ADD COLUMN origin_id      TEXT REFERENCES items(id);
ALTER TABLE items ADD COLUMN original_slot  TEXT;
ALTER TABLE items ADD COLUMN tracking_depth INTEGER;
ALTER TABLE items ADD COLUMN kind           TEXT NOT NULL DEFAULT 'regular'
  CHECK (
    kind IN ('regular', 'occurrence')
    AND (
         (kind = 'regular'    AND original_slot IS NULL)
      OR (kind = 'occurrence' AND original_slot IS NOT NULL)
    )
  );

CREATE INDEX idx_items_kind        ON items(kind);
CREATE INDEX idx_items_kind_origin ON items(kind, origin_id);
CREATE INDEX idx_items_origin_id   ON items(origin_id);
