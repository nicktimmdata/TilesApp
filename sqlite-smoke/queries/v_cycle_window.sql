-- Derivation: cycle_window(item_id, asof) — which scheduled cycle covers now.
-- Ported from snowflake/queries/v_cycle_window.sql on 2026-05-09. See snowflake/README.md port-back map.
-- For items with behavior_config.scheduled.recurrence (cron-like JSON), this returns the
-- (cycle_start, cycle_end) window containing CURRENT_TIMESTAMP. Initial cut: weekly only;
-- monthly/custom cadences extend during agent runs.
-- TODO: Snowflake DATE_TRUNC('week', ...) is Monday-start. SQLite weekday-modifier behavior:
--       date(t, 'weekday 1', '-7 days') yields the most-recent Monday at-or-before t.

DROP VIEW IF EXISTS v_cycle_window;
CREATE VIEW v_cycle_window AS
SELECT
  i.id AS item_id,
  json_extract(i.behavior_config, '$.scheduled.recurrence.cadence') AS cadence,
  CASE
    WHEN json_extract(i.behavior_config, '$.scheduled.recurrence.cadence') = 'weekly'
      THEN date(CURRENT_TIMESTAMP, 'weekday 1', '-7 days')
    WHEN json_extract(i.behavior_config, '$.scheduled.recurrence.cadence') = 'monthly'
      THEN date(CURRENT_TIMESTAMP, 'start of month')
    WHEN json_extract(i.behavior_config, '$.scheduled.recurrence.cadence') = 'daily'
      THEN date(CURRENT_TIMESTAMP, 'start of day')
    ELSE NULL
  END AS cycle_start,
  CASE
    WHEN json_extract(i.behavior_config, '$.scheduled.recurrence.cadence') = 'weekly'
      THEN date(CURRENT_TIMESTAMP, 'weekday 1', '-7 days', '+7 days')
    WHEN json_extract(i.behavior_config, '$.scheduled.recurrence.cadence') = 'monthly'
      THEN date(CURRENT_TIMESTAMP, 'start of month', '+1 month')
    WHEN json_extract(i.behavior_config, '$.scheduled.recurrence.cadence') = 'daily'
      THEN date(CURRENT_TIMESTAMP, 'start of day', '+1 day')
    ELSE NULL
  END AS cycle_end
FROM items i
WHERE json_extract(i.behavior_config, '$.scheduled.recurrence') IS NOT NULL;
