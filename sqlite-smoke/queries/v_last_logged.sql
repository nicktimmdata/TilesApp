-- Derivation: lastLogged(item_id) — most recent action_logs.actioned_at per item.
-- Ported from snowflake/queries/v_last_logged.sql on 2026-05-09. See snowflake/README.md port-back map.
-- Per dec-0013 derivations registry. Idempotent.

DROP VIEW IF EXISTS v_last_logged;
CREATE VIEW v_last_logged AS
SELECT
  item_id,
  MAX(actioned_at) AS last_logged_at
FROM action_logs
GROUP BY item_id;
