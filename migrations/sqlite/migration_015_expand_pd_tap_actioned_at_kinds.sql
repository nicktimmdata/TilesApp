-- M1-S6.10 F3 — expand pd-tap + pd-actioned_at allowed_kinds.
-- Source: M1-S6.10-prep.md Resolved decision F3 (2026-05-17, path (b)).
-- dec-0013 derivation read-bug fix: tapDispatcher writes pd-tap on parent
-- regular items in 3 branches (completable non-recurring, per-log-fields,
-- countable) but pre-migration allowed_kinds=["occurrence"] caused
-- effectiveProperty (src/derivations/effectiveProperty.ts:42-43) to filter
-- those writes out. Path (b) chosen over materialize-on-tap because per-log-
-- fields + countable have no occurrence model (dec-0019 lazy-materialization).
--
-- pd-aura / pd-severity / pd-occurrence_color / pd-scheduled_at stay
-- occurrence-only (genuinely occurrence-specific per 008b).
--
-- Semantic: "pd-tap = item was actioned regardless of kind." NS-1 (one pd
-- reusable across kinds; aligns w/ pd-complete shape from 014).

UPDATE property_defs
   SET allowed_kinds          = '["regular","occurrence"]',
       defaulted_active_kinds = '["regular","occurrence"]'
 WHERE id IN ('pd-tap', 'pd-actioned_at');
