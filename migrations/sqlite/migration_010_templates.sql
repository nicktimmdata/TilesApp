-- M1-S6.7 templates side table.
-- Source: dec-0016 §key_locks (template intent migrated from items.is_template
-- flag to side table — Path B+C 2026-05-14); foundation-split spec §S6.7 row
-- (DAO line 80: "templatesDao (promote/demote, clone_count bump on
-- use-template + duplicate only — NOT on materialize_occurrence)").
--
-- Why a side table (vs items.is_template flag):
--   - Most items are NOT templates; an items column wastes width.
--   - Promote-to-template + demote-from-template = direct mutation on this
--     row, NOT event-sourced. NS-4 carve-out per dec-0020 framing (UI
--     artifact rather than domain event). Lineage of cloned children still
--     event-sourced via lifecycle:cloned writes (dec-0019).
--   - clone_count + last_cloned_at are aggregate cache fields rebuildable
--     from action_logs lifecycle:cloned events at any time.
--
-- Numbering: 010 (skipped 009 — reserved for S6.9 lt-scope label_type +
-- internal/external labels per foundation-split spec §S6.9 row).

CREATE TABLE templates (
  id              TEXT PRIMARY KEY,
  item_id         TEXT NOT NULL UNIQUE REFERENCES items(id) ON DELETE CASCADE,
  clone_count     INTEGER NOT NULL DEFAULT 0,
  last_cloned_at  TEXT,
  created_at      TEXT NOT NULL
);

CREATE INDEX idx_templates_last_cloned ON templates(last_cloned_at DESC);
