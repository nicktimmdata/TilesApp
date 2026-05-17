-- M1-S6.7 composite index on action_logs for materialize_occurrence
-- idempotency scan.
-- Source: dec-0023 §key_locks line "Index requirement on action_logs for
-- O(log n) scan: composite index on (event_type, json_extract(payload,
-- '$.mode'), json_extract(payload, '$.rule_id'), json_extract(payload,
-- '$.original_slot')) via expression index OR generated-column-backed
-- equivalent."
--
-- Choice: expression index. Both better-sqlite3 11.x + expo-sqlite 16.x
-- ship SQLite 3.40+ which supports json_extract() in CREATE INDEX directly.
-- Generated-column path would add 3 cols to the wide action_logs row for
-- no scan-cost advantage — rejected.
--
-- Scan predicate (materializationHandler.scanForExistingMaterialization):
--   SELECT item_id FROM action_logs
--    WHERE event_type = 'lifecycle'
--      AND json_extract(payload, '$.mode') = 'materialize_occurrence'
--      AND json_extract(payload, '$.rule_id') = ?
--      AND json_extract(payload, '$.original_slot') = ?
--    LIMIT 1
--
-- The index covers all four predicates left-to-right. Lookups are O(log n).

CREATE INDEX idx_action_logs_materialize_idem
  ON action_logs(
    event_type,
    json_extract(payload, '$.mode'),
    json_extract(payload, '$.rule_id'),
    json_extract(payload, '$.original_slot')
  );
