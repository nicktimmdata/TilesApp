-- Derivation: currentPeriodCount(item_id, period) — taps in current calendar period.
-- Ported from snowflake/queries/v_period_count.sql on 2026-05-09. See snowflake/README.md port-back map.
-- Per dec-0013 derivations registry. SQLite uses date() modifiers for boundary alignment.
-- 'custom' periods deferred until a goal/scenario actually needs them.
-- TODO: Snowflake DATE_TRUNC('week', ...) defaults to ISO week (Monday). SQLite's
--       date(t, 'weekday 0', '-7 days') yields the most-recent Sunday; for Monday-start
--       weeks use date(t, 'weekday 1', '-7 days'). Using Monday-start to match Snowflake default.

DROP VIEW IF EXISTS v_period_count;
CREATE VIEW v_period_count AS
SELECT
  item_id,
  'day' AS period,
  COUNT(*) AS period_count,
  date(CURRENT_TIMESTAMP, 'start of day') AS period_start
FROM action_logs
WHERE behavior = 'loggable'
  AND event_type = 'tap'
  AND date(actioned_at, 'start of day') = date(CURRENT_TIMESTAMP, 'start of day')
GROUP BY item_id

UNION ALL SELECT
  item_id,
  'week' AS period,
  COUNT(*) AS period_count,
  date(CURRENT_TIMESTAMP, 'weekday 1', '-7 days') AS period_start
FROM action_logs
WHERE behavior = 'loggable'
  AND event_type = 'tap'
  AND date(actioned_at, 'weekday 1', '-7 days') = date(CURRENT_TIMESTAMP, 'weekday 1', '-7 days')
GROUP BY item_id

UNION ALL SELECT
  item_id,
  'month' AS period,
  COUNT(*) AS period_count,
  date(CURRENT_TIMESTAMP, 'start of month') AS period_start
FROM action_logs
WHERE behavior = 'loggable'
  AND event_type = 'tap'
  AND date(actioned_at, 'start of month') = date(CURRENT_TIMESTAMP, 'start of month')
GROUP BY item_id;
