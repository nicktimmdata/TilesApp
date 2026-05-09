-- Seed system-defined property_defs.
-- Ported from snowflake/migrations/004_seed_property_defs.sql on 2026-05-09. See snowflake/README.md port-back map.
-- See dec-0014 Notes: checklist is a system property_def (type=json_array), not a behavior.
-- 'effort' and 'severity' are common open fields used across multiple behaviors;
-- seeded here as examples. Agents add use-case-specific defs in their own DB
-- as numbered migrations during execution.

INSERT INTO property_defs (id, name, type, validation, allowed_values, is_system, created_at)
SELECT 'pd-checklist',
       'checklist',
       'json_array',
       '{"shape":[{"id":"string","text":"string","checked":"boolean","sort_order":"integer","parent_id":"string|null"}]}',
       NULL,
       1,
       '2026-05-08T00:00:00.000Z'
UNION ALL SELECT 'pd-effort',
       'effort',
       'number',
       '{"min":1,"max":5}',
       NULL,
       1,
       '2026-05-08T00:00:00.000Z'
UNION ALL SELECT 'pd-severity',
       'severity',
       'number',
       '{"min":1,"max":10}',
       NULL,
       1,
       '2026-05-08T00:00:00.000Z'
UNION ALL SELECT 'pd-notes_freeform',
       'notes_freeform',
       'text',
       NULL,
       NULL,
       1,
       '2026-05-08T00:00:00.000Z';
