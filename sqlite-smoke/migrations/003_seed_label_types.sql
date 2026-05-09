-- Seed the three built-in label types and default labels.
-- Ported from snowflake/migrations/003_seed_label_types.sql on 2026-05-09. See snowflake/README.md port-back map.
-- See decisions/0001 (label is a developer concept) and 0002 (default types and seeds).

INSERT INTO label_types (id, user_id, name, allows_multiple, applies_to, display_context, is_system, created_at)
SELECT 'lt-tag',      'local-user', 'tag',      1, '["item","goal","view"]', '["card","filter_bar"]', 1, '2026-05-08T00:00:00.000Z'
UNION ALL SELECT 'lt-priority', 'local-user', 'priority', 0, '["item"]', '["card","filter_bar"]', 1, '2026-05-08T00:00:00.000Z'
UNION ALL SELECT 'lt-status',   'local-user', 'status',   0, '["item"]', '["filter_bar"]',         1, '2026-05-08T00:00:00.000Z';

INSERT INTO labels (id, user_id, label_type_id, name, color, icon, sort_order, created_at)
SELECT 'label-priority-low',    'local-user', 'lt-priority', 'Low',    '#6b8a3a', NULL, 0, '2026-05-08T00:00:00.000Z'
UNION ALL SELECT 'label-priority-medium', 'local-user', 'lt-priority', 'Medium', '#b8731a', NULL, 1, '2026-05-08T00:00:00.000Z'
UNION ALL SELECT 'label-priority-high',   'local-user', 'lt-priority', 'High',   '#b84a3e', NULL, 2, '2026-05-08T00:00:00.000Z'
UNION ALL SELECT 'label-status-open',     'local-user', 'lt-status',   'Open',   '#5a6b7d', NULL, 0, '2026-05-08T00:00:00.000Z'
UNION ALL SELECT 'label-status-done',     'local-user', 'lt-status',   'Done',   '#2a8c87', NULL, 1, '2026-05-08T00:00:00.000Z';
