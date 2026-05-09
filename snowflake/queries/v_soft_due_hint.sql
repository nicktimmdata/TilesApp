-- Derivation: soft_due_hint(item_id) — "due soon" without a hard deadline.
-- For loggable items with a typical cadence (median gap between logs), returns
-- "due_soon = TRUE" when the time since lastLogged exceeds the median gap.
-- This is a heuristic, not a deadline — surface as a hint, not an alert.

CREATE OR REPLACE VIEW v_soft_due_hint AS
WITH gap_stats AS (
  SELECT
    item_id,
    MEDIAN(DATEDIFF('hour', LAG(actioned_at) OVER (PARTITION BY item_id ORDER BY actioned_at), actioned_at)) AS median_gap_hours
  FROM action_logs
  WHERE event_type = 'tap'
  GROUP BY item_id
)
SELECT
  ll.item_id,
  ll.last_logged_at,
  gs.median_gap_hours,
  DATEDIFF('hour', ll.last_logged_at, CURRENT_TIMESTAMP()) AS hours_since_last,
  CASE
    WHEN gs.median_gap_hours IS NULL THEN FALSE
    WHEN DATEDIFF('hour', ll.last_logged_at, CURRENT_TIMESTAMP()) > gs.median_gap_hours THEN TRUE
    ELSE FALSE
  END AS due_soon
FROM v_last_logged ll
LEFT JOIN gap_stats gs ON gs.item_id = ll.item_id;
