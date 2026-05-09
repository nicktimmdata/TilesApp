-- Derivation: done(item_id) — three contributors per dec-0013 + deepdive.
-- Ported from snowflake/queries/v_done.sql on 2026-05-09. See snowflake/README.md port-back map.
-- (1) Manual completable: latest status_change event with payload.to = 'done'.
-- (2) Date-bound: behavior_config.scheduled.ends_at < CURRENT_TIMESTAMP.
-- (3) Count-bound: COUNT(loggable taps) >= behavior_config.completable.count_target.
-- For "as-of historical" queries, parameterize via DAO function in a follow-up if scenarios demand it.
-- TODO: Snowflake ARRAY_AGG ... WITHIN GROUP (ORDER BY ...) became json_group_array with subquery ordering.
--       SQLite json_group_array does not support an inline ORDER BY; we pre-order in a subquery.

DROP VIEW IF EXISTS v_done;
CREATE VIEW v_done AS
WITH manual_done AS (
  SELECT
    al.item_id,
    MAX(al.actioned_at) AS done_at,
    'manual' AS done_via
  FROM action_logs al
  WHERE al.event_type = 'status_change'
    AND json_extract(al.payload, '$.to') = 'done'
  GROUP BY al.item_id
),
date_bound AS (
  SELECT
    i.id AS item_id,
    json_extract(i.behavior_config, '$.scheduled.ends_at') AS done_at,
    'date_bound' AS done_via
  FROM items i
  WHERE json_extract(i.behavior_config, '$.scheduled.ends_at') IS NOT NULL
    AND json_extract(i.behavior_config, '$.scheduled.ends_at') < CURRENT_TIMESTAMP
),
count_bound AS (
  SELECT
    i.id AS item_id,
    MAX(al.actioned_at) AS done_at,
    'count_bound' AS done_via
  FROM items i
  JOIN action_logs al
    ON al.item_id = i.id
   AND al.behavior = 'loggable'
   AND al.event_type = 'tap'
  WHERE json_extract(i.behavior_config, '$.completable.count_target') IS NOT NULL
  GROUP BY i.id, json_extract(i.behavior_config, '$.completable.count_target')
  HAVING COUNT(*) >= CAST(json_extract(i.behavior_config, '$.completable.count_target') AS INTEGER)
),
all_contributors AS (
  SELECT * FROM manual_done
  UNION ALL SELECT * FROM date_bound
  UNION ALL SELECT * FROM count_bound
),
ordered AS (
  SELECT item_id, done_at, done_via
  FROM all_contributors
  ORDER BY item_id, done_at
)
SELECT
  item_id,
  1 AS is_done,
  MIN(done_at) AS done_at,                  -- earliest contributor wins
  json_group_array(done_via) AS done_via_chain
FROM ordered
GROUP BY item_id;
