-- Derivation: lastLogged(item_id) — most recent action_logs.actioned_at per item.
-- Per dec-0013 derivations registry. Idempotent.

CREATE OR REPLACE VIEW v_last_logged AS
SELECT
  item_id,
  MAX(actioned_at) AS last_logged_at
FROM action_logs
GROUP BY item_id;
