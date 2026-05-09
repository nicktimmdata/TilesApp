-- Derivation: currentPeriodCount(item_id, period) — taps in current calendar period.
-- Per dec-0013 derivations registry. Snowflake DATE_TRUNC handles boundary alignment.
-- 'custom' periods deferred until a goal/scenario actually needs them.

CREATE OR REPLACE VIEW v_period_count AS
SELECT
  item_id,
  'day' AS period,
  COUNT(*) AS period_count,
  DATE_TRUNC('day', CURRENT_TIMESTAMP()) AS period_start
FROM action_logs
WHERE behavior = 'loggable'
  AND event_type = 'tap'
  AND DATE_TRUNC('day', actioned_at) = DATE_TRUNC('day', CURRENT_TIMESTAMP())
GROUP BY item_id

UNION ALL SELECT
  item_id,
  'week' AS period,
  COUNT(*) AS period_count,
  DATE_TRUNC('week', CURRENT_TIMESTAMP()) AS period_start
FROM action_logs
WHERE behavior = 'loggable'
  AND event_type = 'tap'
  AND DATE_TRUNC('week', actioned_at) = DATE_TRUNC('week', CURRENT_TIMESTAMP())
GROUP BY item_id

UNION ALL SELECT
  item_id,
  'month' AS period,
  COUNT(*) AS period_count,
  DATE_TRUNC('month', CURRENT_TIMESTAMP()) AS period_start
FROM action_logs
WHERE behavior = 'loggable'
  AND event_type = 'tap'
  AND DATE_TRUNC('month', actioned_at) = DATE_TRUNC('month', CURRENT_TIMESTAMP())
GROUP BY item_id;
