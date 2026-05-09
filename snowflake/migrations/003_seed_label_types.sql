-- Seed the three built-in label types and default labels.
-- See decisions/0001 (label is a developer concept) and 0002 (default types and seeds).
-- Direct port from migrations/sqlite/migration_003_seed_label_types.sql; types swapped to Snowflake-native.

INSERT INTO label_types (id, user_id, name, allows_multiple, applies_to, display_context, is_system, created_at)
SELECT 'lt-tag',      'local-user', 'tag',      TRUE,  PARSE_JSON('["item","goal","view"]'), PARSE_JSON('["card","filter_bar"]'), TRUE, '2026-05-08T00:00:00.000Z'::TIMESTAMP_NTZ
UNION ALL SELECT 'lt-priority', 'local-user', 'priority', FALSE, PARSE_JSON('["item"]'), PARSE_JSON('["card","filter_bar"]'), TRUE, '2026-05-08T00:00:00.000Z'::TIMESTAMP_NTZ
UNION ALL SELECT 'lt-status',   'local-user', 'status',   FALSE, PARSE_JSON('["item"]'), PARSE_JSON('["filter_bar"]'),         TRUE, '2026-05-08T00:00:00.000Z'::TIMESTAMP_NTZ;

INSERT INTO labels (id, user_id, label_type_id, name, color, icon, sort_order, created_at)
SELECT 'label-priority-low',    'local-user', 'lt-priority', 'Low',    '#6b8a3a', NULL, 0, '2026-05-08T00:00:00.000Z'::TIMESTAMP_NTZ
UNION ALL SELECT 'label-priority-medium', 'local-user', 'lt-priority', 'Medium', '#b8731a', NULL, 1, '2026-05-08T00:00:00.000Z'::TIMESTAMP_NTZ
UNION ALL SELECT 'label-priority-high',   'local-user', 'lt-priority', 'High',   '#b84a3e', NULL, 2, '2026-05-08T00:00:00.000Z'::TIMESTAMP_NTZ
UNION ALL SELECT 'label-status-open',     'local-user', 'lt-status',   'Open',   '#5a6b7d', NULL, 0, '2026-05-08T00:00:00.000Z'::TIMESTAMP_NTZ
UNION ALL SELECT 'label-status-done',     'local-user', 'lt-status',   'Done',   '#2a8c87', NULL, 1, '2026-05-08T00:00:00.000Z'::TIMESTAMP_NTZ;
