# M1-S6.13 Xb Scheduling — migration audit ledger

Pre-sprint grep of `pd-start_date` / `pd-end_date` / `pd-alert_at` across migrations/, src/, docs/.
Sprint-wrap pass re-greps to confirm every code ref migrated or intentionally retained.

## pd-start_date (code refs — must migrate)

- migrations/sqlite/migration_006_behaviors_reshape.sql:29 (UPDATE behavior_types optional_properties JSON)
- migrations/sqlite/migration_006_behaviors_reshape.sql:46 (INSERT bt-date-bounded required_properties JSON)
- migrations/sqlite/migration_008_seed_pd_regular.sql:29 (INSERT property_defs)
- src/db/behaviorConfigCache.ts:17 (PD_TO_BEHAVIOR_KEY)
- src/db/__tests__/migrationRoundTrip.test.ts:356 (expectedPds)
- src/db/__tests__/writePath.test.ts:84 (writePath test fixture)
- src/db/__tests__/writePath.test.ts:97 (writePath test assertion)

## pd-end_date (code refs — must migrate)

- migrations/sqlite/migration_006_behaviors_reshape.sql:29 (UPDATE behavior_types optional_properties)
- migrations/sqlite/migration_006_behaviors_reshape.sql:46 (INSERT bt-date-bounded required_properties)
- migrations/sqlite/migration_008_seed_pd_regular.sql:30 (INSERT property_defs)
- src/db/behaviorConfigCache.ts:18 (PD_TO_BEHAVIOR_KEY)
- src/db/__tests__/migrationRoundTrip.test.ts:357 (expectedPds)

## pd-alert_at (NO code refs — ADR-only drop)

- docs/decisions/0018-notification-trigger-architecture.md (lines 10, 17, 53, 99 — body text; reframed by 2026-05-19 amendment)

## docs/data-model.md (drift target — Phase 6)

- :121 (scheduled behavior optional_properties)
- :125 (date-bounded behavior required_properties)
- :202 (pd-start_date row)
- :203 (pd-end_date row)

---

## Phase 1 receipts (2026-05-19)

- ✅ migrations/sqlite/migration_006_behaviors_reshape.sql:29,46 — REPLACE() in mig 017 step 4 rewrites optional_properties + required_properties JSON in-place
- ✅ migrations/sqlite/migration_008_seed_pd_regular.sql:29,30 — DELETE in mig 017 step 5; new rows inserted step 1
- ✅ src/db/behaviorConfigCache.ts:17,18 — mapping swapped
- ✅ src/db/__tests__/migrationRoundTrip.test.ts:356,357 — expectedPds swapped, count 17→18
- ✅ src/db/__tests__/writePath.test.ts:84,97 — pd-start_date → pd-start_datetime, value_date → value_json shape
- ➕ src/db/__tests__/testDbHelper.ts — parallel `MIGRATION_FILES` array append (not in plan; discovered during impl)
- ➕ src/db/migrate.ts — explicit array append for mig 017

---

## Known suite baseline (post-mig-017)

`npx jest src/db` baseline = **166 / 167** as of commit `53e790a` (mig 017 lands).

**Known failing:** `src/db/__tests__/itemsDaoClone.test.ts:208`
- Test name: `itemsDao.clone › atomicity: no child row if bumpCloneCount throws (templates table dropped mid-clone)`
- Suite-only pollution; passes standalone (`npx jest src/db/__tests__/itemsDaoClone.test.ts` = 7/7).
- `--runInBand` does NOT fix — order-dependent state pollution, not parallel race.
- NOT a product bug per inspection — clone atomicity invariant intact; test harness fragility surfaced by mig 017's mutations to `property_defs` + `behavior_types`.

**For future Phase 2+ impl prompts:** baseline accepted as 166/167. **ANY OTHER red test in `src/db` after a code change = NEW regression. Halt + diagnose. Do NOT mis-classify NEW reds as "the known one" — verify by running the named test on a base SHA without your changes.**

**Follow-up tracking:** `docs/backlog.md` Needs-triage entry "Test pollution: `itemsDaoClone.test.ts:208` red in suite after mig 017" (added 2026-05-19; hypothesis + fix candidates documented there).

---

## Phase 6 receipts (2026-05-19)

- ✅ docs/decisions/0019-occurrence-as-item.md — Amendment 2026-05-19 (Slot[])
- ✅ docs/decisions/0018-notification-trigger-architecture.md — Amendment 2026-05-19 (drop pd-alert_at)
- ✅ docs/decisions/0014-item-property-storage-architecture.md — Amendment 2026-05-19 (pd taxonomy)
- ✅ docs/decisions/0024-capture-surfaces-sequencing.md — Amendment 2026-05-19 (threshold_hours scope shift)
- ✅ docs/data-model.md — §Properties + §Behaviors pd-*_datetime
- ✅ docs/ui-map.md — 5 Xb surfaces
- ✅ docs/sessions/M1-S6.14-prep.md — forward-plan note for threshold_hours

## Final audit pass (2026-05-19)

- ✅ src/ — clean (zero unintended refs for all three names)
- ✅ migrations/ — only mig 017 itself references the old names (in its UPDATE/DELETE statements — intentional)
- 📜 docs/sessions/conversation-xb-scheduling-impl/ — multiple refs (running.md + handoff.md), all historical/frozen paper-trail
- 📜 docs/sessions/M1-S6.13-prep.md — refs in pre-sprint resolution section, all historical/frozen
- 📜 docs/superpowers/plans/2026-05-19-m1-s6-13-xb-scheduling.md — multiple refs in this sprint's plan, all historical
- 📜 docs/superpowers/specs/ — 1 ref in older foundation-split spec, historical
- 📜 docs/decisions/ — refs in dec-0018 ADR body + amendment historical citations (intentional — body describes superseded pd-alert_at for future reader orientation; amendment section is the paper-trail)
- 📜 docs/data-model.md line 451 — S6.6 historical seed note "14 regular-kind system pds seeded (...pd-start_date, pd-end_date...)" accurately records what mig 008 seeded; mig 017 renamed; intentional historical citation
