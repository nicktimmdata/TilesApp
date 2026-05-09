-- Derivation: list_aged_out(item_id) — did the cycle close untouched?
-- A list with scheduled.recurrence is aged out for the prior cycle if there are no
-- action_logs against any of its children (per item_memberships) within that cycle window.
-- Initial cut: weekly cadence only; refines during agent runs.

CREATE OR REPLACE VIEW v_aged_out AS
WITH prior_cycle AS (
  SELECT
    i.id AS list_id,
    DATEADD('week', -1, DATE_TRUNC('week', CURRENT_TIMESTAMP())) AS cycle_start,
    DATE_TRUNC('week', CURRENT_TIMESTAMP())                     AS cycle_end
  FROM items i
  WHERE i.behavior_config:scheduled:recurrence:cadence::STRING = 'weekly'
    AND ARRAY_CONTAINS('list'::VARIANT, i.behaviors)
),
child_activity AS (
  SELECT
    pc.list_id,
    COUNT(*) AS log_count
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
  CASE WHEN ca.log_count = 0 THEN TRUE ELSE FALSE END AS aged_out,
  ca.log_count AS prior_cycle_log_count
FROM child_activity ca;
