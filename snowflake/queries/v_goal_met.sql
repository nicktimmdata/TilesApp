-- Derivation: goalMet(item_id, period) — active goal joined w/ current period count.
-- Per dec-0013 + CONTEXT.md §4 active-goal resolution.

CREATE OR REPLACE VIEW v_goal_met AS
WITH active_goals AS (
  SELECT
    g.item_id,
    g.period,
    g.target,
    g.direction,
    g.id AS goal_id,
    g.name AS goal_name,
    ROW_NUMBER() OVER (
      PARTITION BY g.item_id, g.period
      ORDER BY
        CASE WHEN g.direction = 'higher' THEN g.target END DESC NULLS LAST,
        CASE WHEN g.direction = 'lower'  THEN g.target END ASC  NULLS LAST
    ) AS rn
  FROM goals g
  WHERE (g.starts_at IS NULL OR g.starts_at <= CURRENT_TIMESTAMP())
    AND (g.ends_at   IS NULL OR g.ends_at   >  CURRENT_TIMESTAMP())
)
SELECT
  ag.item_id,
  ag.period,
  ag.goal_id,
  ag.goal_name,
  ag.target,
  ag.direction,
  COALESCE(pc.period_count, 0) AS period_count,
  CASE
    WHEN ag.direction = 'higher' AND COALESCE(pc.period_count, 0) >= ag.target THEN TRUE
    WHEN ag.direction = 'lower'  AND COALESCE(pc.period_count, 0) <= ag.target THEN TRUE
    ELSE FALSE
  END AS goal_met
FROM active_goals ag
LEFT JOIN v_period_count pc
  ON pc.item_id = ag.item_id AND pc.period = ag.period
WHERE ag.rn = 1;
