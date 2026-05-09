-- Derivation: list_aged_out(item_id) — did the cycle close untouched?
-- Ported from snowflake/queries/v_aged_out.sql on 2026-05-09. See snowflake/README.md port-back map.
-- A list with scheduled.recurrence is aged out for the prior cycle if there are no
-- action_logs against any of its children (per item_memberships) within that cycle window.
-- Initial cut: weekly cadence only; refines during agent runs.
-- TODO: Snowflake ARRAY_CONTAINS('list'::VARIANT, behaviors) became EXISTS over json_each.

DROP VIEW IF EXISTS v_aged_out;
CREATE VIEW v_aged_out AS
WITH prior_cycle AS (
  SELECT
    i.id AS list_id,
    date(CURRENT_TIMESTAMP, 'weekday 1', '-7 days', '-7 days') AS cycle_start,
    date(CURRENT_TIMESTAMP, 'weekday 1', '-7 days')            AS cycle_end
  FROM items i
  WHERE json_extract(i.behavior_config, '$.scheduled.recurrence.cadence') = 'weekly'
    AND EXISTS (SELECT 1 FROM json_each(i.behaviors) WHERE value = 'list')
),
child_activity AS (
  SELECT
    pc.list_id,
    COUNT(al.id) AS log_count
  FROM prior_cycle pc
  JOIN item_memberships im ON im.parent_id = pc.list_id
  LEFT JOIN action_logs al
    ON al.item_id = im.child_id
   AND al.actioned_at >= pc.cycle_start
   AND al.actioned_at <  pc.cycle_end
  GROUP BY pc.list_id
)
SELECT
  ca.list_id AS item_id,
  CASE WHEN ca.log_count = 0 THEN 1 ELSE 0 END AS aged_out,
  ca.log_count AS prior_cycle_log_count
FROM child_activity ca;
