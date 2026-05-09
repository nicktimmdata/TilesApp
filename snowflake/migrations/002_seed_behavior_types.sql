-- Seed the five anchor behavior types (post-S6.5).
-- See dec-0014 (B′ name refs) and conversation-deepdive-item-types-handoff (S6.5 reshape).
-- required_properties and optional_properties are JSON arrays of property_defs.name strings.
-- These reference property_defs that land in 004_seed_property_defs.sql.

INSERT INTO behavior_types (id, name, description, default_config, schema_json, ui_schema, required_properties, optional_properties, created_at)
SELECT 'bt-loggable',    'loggable',    'Tap to log; tracks streaks and frequency.',
       PARSE_JSON('{}'), NULL, NULL,
       PARSE_JSON('[]'), PARSE_JSON('[]'),
       '2026-05-08T00:00:00.000Z'::TIMESTAMP_NTZ
UNION ALL SELECT 'bt-scheduled',   'scheduled',   'Date-bounded; supports recurrence.',
       PARSE_JSON('{}'), NULL, NULL,
       PARSE_JSON('[]'), PARSE_JSON('[]'),
       '2026-05-08T00:00:00.000Z'::TIMESTAMP_NTZ
UNION ALL SELECT 'bt-completable', 'completable', 'Manual mark-done mechanic; bound completion via config.',
       PARSE_JSON('{}'), NULL, NULL,
       PARSE_JSON('[]'), PARSE_JSON('["abandoned_reason"]'),
       '2026-05-08T00:00:00.000Z'::TIMESTAMP_NTZ
UNION ALL SELECT 'bt-list',        'list',        'Container for other items; supports child_visibility.',
       PARSE_JSON('{}'), NULL, NULL,
       PARSE_JSON('[]'), PARSE_JSON('[]'),
       '2026-05-08T00:00:00.000Z'::TIMESTAMP_NTZ
UNION ALL SELECT 'bt-alertable',   'alertable',   'Fires a notification at threshold or schedule.',
       PARSE_JSON('{}'), NULL, NULL,
       PARSE_JSON('[]'), PARSE_JSON('[]'),
       '2026-05-08T00:00:00.000Z'::TIMESTAMP_NTZ;
