-- Smoke test: snapshot cache, truncate, rebuild, diff. Zero rows from each diff = invariant holds.
-- Ported from snowflake/queries/smoke_test_rebuild.sql on 2026-05-09. See snowflake/README.md port-back map.
-- Run this AFTER inserting all scenario data for a use case.
-- Usage:
--   1. Run snapshot statements.
--   2. Run truncate / null-out statements.
--   3. Run rebuild_from_logs.sql (apply transactionally; no procedure call needed in SQLite).
--   4. Run diff queries; each should return zero rows.
--
-- TODO: Snowflake CREATE OR REPLACE TABLE became DROP TABLE IF EXISTS + CREATE TABLE AS.
-- TODO: Snowflake TRUNCATE TABLE became DELETE FROM (SQLite truncate-optimization handles this internally).
-- TODO: Snowflake IS DISTINCT FROM became SQLite's IS NOT (null-aware compare).

-- ============================================================================
-- 1. SNAPSHOT (run before rebuild).
-- ============================================================================

DROP TABLE IF EXISTS _snap_item_properties;
CREATE TABLE _snap_item_properties AS SELECT * FROM item_properties;

DROP TABLE IF EXISTS _snap_label_assignments;
CREATE TABLE _snap_label_assignments AS SELECT * FROM label_assignments;

DROP TABLE IF EXISTS _snap_items_lineage;
CREATE TABLE _snap_items_lineage AS
  SELECT id, cloned_from_id, origin_id, is_template, tracking_depth, is_archived FROM items;

-- ============================================================================
-- 2. TRUNCATE / NULL-OUT (clears cache so rebuild has work to do).
-- ============================================================================

DELETE FROM item_properties;
DELETE FROM label_assignments;
UPDATE items SET cloned_from_id = NULL, origin_id = NULL, is_template = 0, tracking_depth = NULL, is_archived = 0;

-- ============================================================================
-- 3. REBUILD (run sqlite-smoke/queries/rebuild_from_logs.sql separately).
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
WHERE sni.cloned_from_id IS NOT i.cloned_from_id
   OR sni.origin_id      IS NOT i.origin_id
   OR sni.is_template    IS NOT i.is_template
   OR sni.tracking_depth IS NOT i.tracking_depth
   OR sni.is_archived    IS NOT i.is_archived;
