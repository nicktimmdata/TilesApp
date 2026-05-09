-- Smoke test: snapshot cache, truncate, rebuild, diff. Zero rows from each diff = invariant holds.
-- Run this AFTER inserting all scenario data for a use case.
-- Usage:
--   1. Run snapshot statements.
--   2. Run truncate / null-out statements.
--   3. CALL rebuild_from_logs();
--   4. Run diff queries; each should return zero rows.

-- ============================================================================
-- 1. SNAPSHOT (run before rebuild).
-- ============================================================================

CREATE OR REPLACE TABLE _snap_item_properties AS SELECT * FROM item_properties;
CREATE OR REPLACE TABLE _snap_label_assignments AS SELECT * FROM label_assignments;
CREATE OR REPLACE TABLE _snap_items_lineage AS
  SELECT id, cloned_from_id, origin_id, is_template, tracking_depth, is_archived FROM items;

-- ============================================================================
-- 2. TRUNCATE / NULL-OUT (clears cache so rebuild has work to do).
-- ============================================================================

TRUNCATE TABLE item_properties;
TRUNCATE TABLE label_assignments;
UPDATE items SET cloned_from_id = NULL, origin_id = NULL, is_template = FALSE, tracking_depth = NULL, is_archived = FALSE;

-- ============================================================================
-- 3. REBUILD (run separately).
--    CALL rebuild_from_logs();
-- ============================================================================

-- ============================================================================
-- 4. DIFFS (each should return 0 rows; non-zero rows = write-path skipped logging an event).
-- ============================================================================

-- item_properties: pre minus post
SELECT 'pre_minus_post.item_properties' AS diff_set, *
FROM (SELECT * FROM _snap_item_properties EXCEPT SELECT * FROM item_properties);

-- item_properties: post minus pre
SELECT 'post_minus_pre.item_properties' AS diff_set, *
FROM (SELECT * FROM item_properties EXCEPT SELECT * FROM _snap_item_properties);

-- label_assignments
SELECT 'pre_minus_post.label_assignments' AS diff_set, *
FROM (SELECT * FROM _snap_label_assignments EXCEPT SELECT * FROM label_assignments);
SELECT 'post_minus_pre.label_assignments' AS diff_set, *
FROM (SELECT * FROM label_assignments EXCEPT SELECT * FROM _snap_label_assignments);

-- items lineage
SELECT 'pre_minus_post.items_lineage' AS diff_set,
       sni.id AS pre_id, sni.cloned_from_id AS pre_cfid, sni.origin_id AS pre_oid,
       i.id AS post_id, i.cloned_from_id AS post_cfid, i.origin_id AS post_oid
FROM _snap_items_lineage sni
LEFT JOIN items i ON i.id = sni.id
WHERE sni.cloned_from_id IS DISTINCT FROM i.cloned_from_id
   OR sni.origin_id      IS DISTINCT FROM i.origin_id
   OR sni.is_template    IS DISTINCT FROM i.is_template
   OR sni.tracking_depth IS DISTINCT FROM i.tracking_depth
   OR sni.is_archived    IS DISTINCT FROM i.is_archived;
