-- M1-S6.9 — seed lt-scope label_type + internal/external labels.
-- dec-0016 T4 walk: behavior_config.list.child_visibility drives a "scope"
-- label_axis default at member-add (internal = default; external = opt-in).
-- Views filter via label_assignments JOIN, NOT by reading child_visibility
-- directly. Mirrors migration_003_seed_label_types.sql shape.

INSERT INTO label_types (id, user_id, name, allows_multiple, applies_to, display_context, is_system, created_at) VALUES
  ('lt-scope', 'local-user', 'scope', 0, '["item"]', '["filter_bar"]', 1, '2026-05-17T00:00:00.000Z');

INSERT INTO labels (id, user_id, label_type_id, name, color, icon, sort_order, created_at) VALUES
  ('label-scope-internal', 'local-user', 'lt-scope', 'Internal', NULL, NULL, 0, '2026-05-17T00:00:00.000Z'),
  ('label-scope-external', 'local-user', 'lt-scope', 'External', NULL, NULL, 1, '2026-05-17T00:00:00.000Z');
