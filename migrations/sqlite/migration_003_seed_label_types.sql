-- Seed the three built-in label types and default labels. See decisions/0001
-- (label is a developer concept) and 0002 (default types and seeds).
-- Tags is intentionally empty — user vocabulary. Priority and Status carry
-- universal defaults that the user can rename / recolor / extend.
-- is_system is on the type, not the labels: the user can delete any of
-- Low/Medium/High or Open/Done if they want fewer values.

-- Colors are pulled from src/theme/tokens.ts (light mode) so chips render
-- in the design's palette by default.

INSERT INTO label_types (id, user_id, name, allows_multiple, applies_to, display_context, is_system, created_at) VALUES
  ('lt-tag',      'local-user', 'tag',      1, '["item","goal","view"]', '["card","filter_bar"]',          1, '2026-05-04T00:00:00.000Z'),
  ('lt-priority', 'local-user', 'priority', 0, '["item"]',                '["card","filter_bar"]',          1, '2026-05-04T00:00:00.000Z'),
  ('lt-status',   'local-user', 'status',   0, '["item"]',                '["filter_bar"]',                 1, '2026-05-04T00:00:00.000Z');

INSERT INTO labels (id, user_id, label_type_id, name, color, icon, sort_order, created_at) VALUES
  ('label-priority-low',    'local-user', 'lt-priority', 'Low',    '#6b8a3a', NULL, 0, '2026-05-04T00:00:00.000Z'),
  ('label-priority-medium', 'local-user', 'lt-priority', 'Medium', '#b8731a', NULL, 1, '2026-05-04T00:00:00.000Z'),
  ('label-priority-high',   'local-user', 'lt-priority', 'High',   '#b84a3e', NULL, 2, '2026-05-04T00:00:00.000Z'),
  ('label-status-open',     'local-user', 'lt-status',   'Open',   '#5a6b7d', NULL, 0, '2026-05-04T00:00:00.000Z'),
  ('label-status-done',     'local-user', 'lt-status',   'Done',   '#2a8c87', NULL, 1, '2026-05-04T00:00:00.000Z');
