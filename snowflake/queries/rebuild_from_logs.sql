-- Stored procedure: rebuild_from_logs() — replay action_logs to rebuild cache tables.
-- Validates the dec-0014 write-path invariant: drop cache, replay log, get same state.
-- Phase A: handles tap (no-op), field_set, lifecycle:cloned, status_change (archive).
-- Extend as agent runs surface new event payloads.

CREATE OR REPLACE PROCEDURE rebuild_from_logs()
RETURNS STRING
LANGUAGE SQL
AS
$$
DECLARE
  rebuilt_count INTEGER DEFAULT 0;
BEGIN
  -- field_set: upsert item_properties from payload.
  -- payload shape: {field: string, value_type: 'text'|'num'|'date'|'json', value_text/num/date/json: ...}
  MERGE INTO item_properties tgt
  USING (
    SELECT
      al.item_id,
      pd.id AS property_def_id,
      al.payload:value_text::STRING AS value_text,
      al.payload:value_num::NUMBER AS value_num,
      al.payload:value_date::TIMESTAMP_NTZ AS value_date,
      al.payload:value_json AS value_json,
      al.actioned_at AS updated_at,
      ROW_NUMBER() OVER (
        PARTITION BY al.item_id, al.payload:field::STRING
        ORDER BY al.actioned_at DESC
      ) AS rn
    FROM action_logs al
    JOIN property_defs pd ON pd.name = al.payload:field::STRING
    WHERE al.event_type = 'field_set'
  ) src
  ON tgt.item_id = src.item_id AND tgt.property_def_id = src.property_def_id
  WHEN MATCHED AND src.rn = 1 THEN UPDATE SET
    value_text = src.value_text,
    value_num  = src.value_num,
    value_date = src.value_date,
    value_json = src.value_json,
    updated_at = src.updated_at
  WHEN NOT MATCHED AND src.rn = 1 THEN INSERT (item_id, property_def_id, value_text, value_num, value_date, value_json, updated_at)
    VALUES (src.item_id, src.property_def_id, src.value_text, src.value_num, src.value_date, src.value_json, src.updated_at);

  rebuilt_count := rebuilt_count + SQLROWCOUNT;

  -- lifecycle:cloned: set items.cloned_from_id + origin_id.
  -- payload shape: {action: 'cloned', from: parent_id, origin: origin_id}
  UPDATE items tgt
  SET
    cloned_from_id = src.from_id,
    origin_id      = src.origin
  FROM (
    SELECT
      al.item_id,
      al.payload:from::STRING AS from_id,
      al.payload:origin::STRING AS origin,
      ROW_NUMBER() OVER (PARTITION BY al.item_id ORDER BY al.actioned_at) AS rn
    FROM action_logs al
    WHERE al.event_type = 'lifecycle' AND al.payload:action::STRING = 'cloned'
  ) src
  WHERE tgt.id = src.item_id AND src.rn = 1;

  rebuilt_count := rebuilt_count + SQLROWCOUNT;

  -- status_change: archive flag (extend other status changes as scenarios surface).
  -- payload shape: {to: 'archived'|'active'|'done'|...}
  UPDATE items tgt
  SET is_archived = TRUE
  FROM (
    SELECT al.item_id
    FROM action_logs al
    WHERE al.event_type = 'status_change'
      AND al.payload:to::STRING = 'archived'
    QUALIFY ROW_NUMBER() OVER (PARTITION BY al.item_id ORDER BY al.actioned_at DESC) = 1
  ) src
  WHERE tgt.id = src.item_id;

  rebuilt_count := rebuilt_count + SQLROWCOUNT;

  RETURN 'rebuild_from_logs: applied ' || rebuilt_count || ' cache writes';
END;
$$;
