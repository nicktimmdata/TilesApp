-- Replay action_logs to rebuild cache tables.
-- Ported from snowflake/queries/rebuild_from_logs.sql on 2026-05-09. See snowflake/README.md port-back map.
-- Validates the dec-0014 write-path invariant: drop cache, replay log, get same state.
-- Phase A: handles tap (no-op), field_set, lifecycle:cloned, status_change (archive).
-- Extend as agent runs surface new event payloads.
--
-- Snowflake had this as a CREATE PROCEDURE with rebuilt_count tracking via SQLROWCOUNT.
-- SQLite has no stored procedures. We translate the deterministic SQL body into a
-- BEGIN TRANSACTION / COMMIT block of plain statements.
--
-- TODO: express in better-sqlite3 wrapper — the row-count return value
--       ('rebuild_from_logs: applied N cache writes') is dropped here.
--       The wrapper script (sqlite-smoke/scripts/...) should run this file inside
--       a transaction, then SELECT changes() after each statement and aggregate.
--       Alternatively, query post-rebuild row counts (SELECT count(*) FROM ...) as a sanity check.
--
-- TODO: Snowflake MERGE became INSERT ... ON CONFLICT(item_id, property_def_id) DO UPDATE.
--       Source subquery filters to rn=1 (latest per (item, field)) before insert.
--
-- TODO: Snowflake UPDATE ... FROM (subquery) became UPDATE with correlated subquery /
--       UPDATE FROM (SQLite 3.33+ supports UPDATE-FROM). We use the modern UPDATE FROM.
--
-- TODO: QUALIFY became a wrapping subquery with WHERE rn = 1 (SQLite has no QUALIFY).

BEGIN TRANSACTION;

-- field_set: upsert item_properties from payload.
-- payload shape: {field: string, value_type: 'text'|'num'|'date'|'json', value_text/num/date/json: ...}
INSERT INTO item_properties (item_id, property_def_id, value_text, value_num, value_date, value_json, updated_at)
SELECT
  src.item_id,
  src.property_def_id,
  src.value_text,
  src.value_num,
  src.value_date,
  src.value_json,
  src.updated_at
FROM (
  SELECT
    al.item_id,
    pd.id AS property_def_id,
    json_extract(al.payload, '$.value_text') AS value_text,
    CAST(json_extract(al.payload, '$.value_num') AS REAL) AS value_num,
    json_extract(al.payload, '$.value_date') AS value_date,
    json_extract(al.payload, '$.value_json') AS value_json,
    al.actioned_at AS updated_at,
    ROW_NUMBER() OVER (
      PARTITION BY al.item_id, json_extract(al.payload, '$.field')
      ORDER BY al.actioned_at DESC
    ) AS rn
  FROM action_logs al
  JOIN property_defs pd ON pd.name = json_extract(al.payload, '$.field')
  WHERE al.event_type = 'field_set'
) src
WHERE src.rn = 1
ON CONFLICT(item_id, property_def_id) DO UPDATE SET
  value_text = excluded.value_text,
  value_num  = excluded.value_num,
  value_date = excluded.value_date,
  value_json = excluded.value_json,
  updated_at = excluded.updated_at;

-- lifecycle:cloned: set items.cloned_from_id + origin_id.
-- payload shape: {action: 'cloned', from: parent_id, origin: origin_id}
UPDATE items AS tgt
SET
  cloned_from_id = src.from_id,
  origin_id      = src.origin
FROM (
  SELECT
    al.item_id,
    json_extract(al.payload, '$.from')   AS from_id,
    json_extract(al.payload, '$.origin') AS origin,
    ROW_NUMBER() OVER (PARTITION BY al.item_id ORDER BY al.actioned_at) AS rn
  FROM action_logs al
  WHERE al.event_type = 'lifecycle' AND json_extract(al.payload, '$.action') = 'cloned'
) AS src
WHERE tgt.id = src.item_id AND src.rn = 1;

-- status_change: archive flag (extend other status changes as scenarios surface).
-- payload shape: {to: 'archived'|'active'|'done'|...}
UPDATE items AS tgt
SET is_archived = 1
FROM (
  SELECT item_id FROM (
    SELECT
      al.item_id,
      ROW_NUMBER() OVER (PARTITION BY al.item_id ORDER BY al.actioned_at DESC) AS rn,
      json_extract(al.payload, '$.to') AS to_status
    FROM action_logs al
    WHERE al.event_type = 'status_change'
  )
  WHERE rn = 1 AND to_status = 'archived'
) AS src
WHERE tgt.id = src.item_id;

COMMIT;
