-- Derivation: soft_due_hint(item_id) — "due soon" without a hard deadline.
-- Ported from snowflake/queries/v_soft_due_hint.sql on 2026-05-09. See snowflake/README.md port-back map.
-- For loggable items with a typical cadence (median gap between logs), returns
-- "due_soon = 1" when the time since lastLogged exceeds the median gap.
-- This is a heuristic, not a deadline — surface as a hint, not an alert.
-- TODO: SQLite has no MEDIAN aggregate. Approximated with AVG(gap_hours) here as a
--       first-cut heuristic; agent run can swap to a proper percentile via a window
--       function + ranking if scenarios prove the average skews. AVG vs MEDIAN
--       diverges when an item has wide-tail outliers (sleep gaps, vacations).
-- TODO: Snowflake DATEDIFF('hour', a, b) became (julianday(b) - julianday(a)) * 24.
--       julianday() yields a real day count; * 24 converts to hours.

DROP VIEW IF EXISTS v_soft_due_hint;
CREATE VIEW v_soft_due_hint AS
WITH gaps AS (
  SELECT
    item_id,
    (julianday(actioned_at) - julianday(LAG(actioned_at) OVER (PARTITION BY item_id ORDER BY actioned_at))) * 24 AS gap_hours
  FROM action_logs
  WHERE event_type = 'tap'
),
gap_stats AS (
  SELECT
    item_id,
    AVG(gap_hours) AS median_gap_hours    -- TODO: AVG used as median substitute (see file header).
  FROM gaps
  WHERE gap_hours IS NOT NULL
  GROUP BY item_id
)
SELECT
  ll.item_id,
  ll.last_logged_at,
  gs.median_gap_hours,
  (julianday(CURRENT_TIMESTAMP) - julianday(ll.last_logged_at)) * 24 AS hours_since_last,
  CASE
    WHEN gs.median_gap_hours IS NULL THEN 0
    WHEN (julianday(CURRENT_TIMESTAMP) - julianday(ll.last_logged_at)) * 24 > gs.median_gap_hours THEN 1
    ELSE 0
  END AS due_soon
FROM v_last_logged ll
LEFT JOIN gap_stats gs ON gs.item_id = ll.item_id;
