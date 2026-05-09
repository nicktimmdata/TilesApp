-- Derivation: done(item_id) — three contributors per dec-0013 + deepdive.
-- (1) Manual completable: latest status_change event with payload.to = 'done'.
-- (2) Date-bound: behavior_config.scheduled.ends_at < CURRENT_TIMESTAMP.
-- (3) Count-bound: COUNT(loggable taps) >= behavior_config.completable.count_target.
-- For "as-of historical" queries, parameterize via UDF in a follow-up if scenarios demand it.

CREATE OR REPLACE VIEW v_done AS
WITH manual_done AS (
  SELECT
    al.item_id,
    MAX(al.actioned_at) AS done_at,
    'manual' AS done_via
  FROM action_logs al
  WHERE al.event_type = 'status_change'
    AND al.payload:to::STRING = 'done'
  GROUP BY al.item_id
),
date_bound AS (
  SELECT
    i.id AS item_id,
    i.behavior_config:scheduled:ends_at::TIMESTAMP_NTZ AS done_at,
    'date_bound' AS done_via
  FROM items i
  WHERE i.behavior_config:scheduled:ends_at IS NOT NULL
    AND i.behavior_config:scheduled:ends_at::TIMESTAMP_NTZ < CURRENT_TIMESTAMP()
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
  WHERE i.behavior_config:completable:count_target IS NOT NULL
  GROUP BY i.id, i.behavior_config:completable:count_target
  HAVING COUNT(*) >= i.behavior_config:completable:count_target::INTEGER
),
all_contributors AS (
  SELECT * FROM manual_done
  UNION ALL SELECT * FROM date_bound
  UNION ALL SELECT * FROM count_bound
)
SELECT
  item_id,
  TRUE AS is_done,
  MIN(done_at) AS done_at,                  -- earliest contributor wins
  ARRAY_AGG(done_via) WITHIN GROUP (ORDER BY done_at) AS done_via_chain
FROM all_contributors
GROUP BY item_id;
