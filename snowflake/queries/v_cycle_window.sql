-- Derivation: cycle_window(item_id, asof) — which scheduled cycle covers now.
-- For items with behavior_config.scheduled.recurrence (cron-like JSON), this returns the
-- (cycle_start, cycle_end) window containing CURRENT_TIMESTAMP. Initial cut: weekly only;
-- monthly/custom cadences extend during agent runs.

CREATE OR REPLACE VIEW v_cycle_window AS
SELECT
  i.id AS item_id,
  i.behavior_config:scheduled:recurrence:cadence::STRING AS cadence,
  CASE
    WHEN i.behavior_config:scheduled:recurrence:cadence::STRING = 'weekly'
      THEN DATE_TRUNC('week', CURRENT_TIMESTAMP())
    WHEN i.behavior_config:scheduled:recurrence:cadence::STRING = 'monthly'
      THEN DATE_TRUNC('month', CURRENT_TIMESTAMP())
    WHEN i.behavior_config:scheduled:recurrence:cadence::STRING = 'daily'
      THEN DATE_TRUNC('day', CURRENT_TIMESTAMP())
    ELSE NULL
  END AS cycle_start,
  CASE
    WHEN i.behavior_config:scheduled:recurrence:cadence::STRING = 'weekly'
      THEN DATEADD('week', 1, DATE_TRUNC('week', CURRENT_TIMESTAMP()))
    WHEN i.behavior_config:scheduled:recurrence:cadence::STRING = 'monthly'
      THEN DATEADD('month', 1, DATE_TRUNC('month', CURRENT_TIMESTAMP()))
    WHEN i.behavior_config:scheduled:recurrence:cadence::STRING = 'daily'
      THEN DATEADD('day', 1, DATE_TRUNC('day', CURRENT_TIMESTAMP()))
    ELSE NULL
  END AS cycle_end
FROM items i
WHERE i.behavior_config:scheduled:recurrence IS NOT NULL;
