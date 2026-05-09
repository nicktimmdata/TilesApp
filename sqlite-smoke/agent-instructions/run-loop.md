# Smoke-test agent run loop

You are running a smoke test of the post-S6.5 TilesApp data model against one user-story-driven use case in your own SQLite `.db` file.

## Inputs

- **Your DB file:** `sqlite-smoke/dbs/tiles_<usecase>.db` — already provisioned with all migrations + views applied via `sqlite-smoke/scripts/setup_db.ps1`.
- **Use case file:** `snowflake/use-cases/<usecase>.md` — plain-language input from the user. Read this verbatim. (Re-used in place from the Snowflake harness; content is sandbox-independent.)
- **Run log destination:** `sqlite-smoke/runs/<usecase>-run.md` — write outcomes here as you go.

## Spec references (read once for context)

- `docs/superpowers/specs/2026-05-09-sqlite-smoke-test-design.md` — design doc.
- `docs/decisions/0014-item-property-storage-architecture.md` — B′ tables, write-path invariant, generic event_type vocab.
- `docs/decisions/0013-derivations-registry.md` — derivation views you have available.
- `sqlite-smoke/migrations/001_init.sql` — your baseline schema.
- `sqlite-smoke/README.md` §SQLite-vs-Snowflake translation notes — known TODOs (notably MEDIAN→AVG in v_soft_due_hint).

## Loop

For each scenario in the use case file, in order:

1. **Read the user's plain-language guidance for this scenario** (Setup, Insert intent, Question).
2. **Translate the Insert intent to SQL.** Write the inserts in DAO write order:
   - Create any missing `property_defs` row first (if a new property surfaces).
   - Insert/update `items` row.
   - Insert any required `behavior_types.required_properties` references already seeded — if one is missing, that's friction; append a migration in your DB.
   - Insert `action_logs` row(s) capturing the user's action(s). **Per dec-0014 write-path invariant: every state change requires an event.** Do not write to `item_properties` directly without a matching `field_set` event in `action_logs`. Do not write to `items.is_archived` or lineage cols without a matching `lifecycle` or `status_change` event.
   - The `rebuild_from_logs.sql` script will materialize the cache from your events when you run the smoke test at end of run.
3. **Execute the inserts** via `sqlite3 ./sqlite-smoke/dbs/tiles_<usecase>.db "..."` against your DB (or pipe a multi-statement script via `Get-Content -Raw <file> | sqlite3 -bail -batch <db>`). Use `PRAGMA foreign_keys=ON;` at the start of each session.
4. **Write the SQL query that answers the user's Question.** Use derivation views (`v_last_logged`, `v_done`, `v_goal_met`, etc.) where they fit; write ad-hoc SQL when they don't.
5. **Run the query.** Record output.
6. **Classify outcome:**
   - **Pass** — answer is clean, model held up.
   - **Awkward** — answer obtainable but query gymnastics required. Note the gymnastics in the run log.
   - **Blocked** — model can't answer; schema bend needed.
7. **If Blocked: append a migration in your DB** (`sqlite-smoke/migrations/005_<usecase>_<delta>.sql` or higher numbered file in your local copy — apply with `Get-Content -Raw <file> | sqlite3 -bail -batch <db>`). Retry the scenario. Increment your bend count.
8. **Give-up rule.** If a scenario requires a 4th migration to land, mark `Abandoned (3-bend limit)` in run log. Describe the third bend's shape. Move to the next scenario. Do not skip ahead until current scenario reaches Pass / Awkward / Blocked / Abandoned.
9. **Log everything** to `sqlite-smoke/runs/<usecase>-run.md` per the run log format below.

After the last scenario:

10. **Run the rebuild-from-log smoke test** (validates write-path invariant):
    ```powershell
    Get-Content -Raw ./sqlite-smoke/queries/smoke_test_rebuild.sql | sqlite3 -bail -batch ./sqlite-smoke/dbs/tiles_<usecase>.db
    # ^ snapshots cache, deletes from cache tables, nulls items lineage.
    Get-Content -Raw ./sqlite-smoke/queries/rebuild_from_logs.sql   | sqlite3 -bail -batch ./sqlite-smoke/dbs/tiles_<usecase>.db
    # ^ replays action_logs into cache (self-contained BEGIN/COMMIT block; transactional).
    # Now run the diff queries from the bottom of smoke_test_rebuild.sql:
    sqlite3 -bail -batch ./sqlite-smoke/dbs/tiles_<usecase>.db @"
    SELECT * FROM _snap_item_properties EXCEPT SELECT * FROM item_properties;
    SELECT * FROM item_properties EXCEPT SELECT * FROM _snap_item_properties;
    SELECT * FROM _snap_label_assignments EXCEPT SELECT * FROM label_assignments;
    SELECT * FROM label_assignments EXCEPT SELECT * FROM _snap_label_assignments;
    SELECT * FROM _snap_items_lineage EXCEPT SELECT id, cloned_from_id, origin_id, is_template, tracking_depth, is_archived FROM items;
    "@
    # Each diff query should return zero rows.
    ```
11. **Log the rebuild result** in run log. If any diff returned non-zero rows, that's a bug — describe the diff and stop (do not move on).

## Run log format

````markdown
# Run log: <usecase>

**DB:** sqlite-smoke/dbs/tiles_<usecase>.db
**Started:** <ISO timestamp>
**Use case file:** snowflake/use-cases/<usecase>.md

## Scenario 1 — <label>

**Outcome:** Pass | Awkward | Blocked | Abandoned

**Insert SQL:**
```sql
INSERT INTO ...
```

**Query SQL (answers user's Question):**
```sql
SELECT ...
```

**Result:**
```
<query output>
```

**Notes:** <any awkwardness, model bend taken, retry count>

**Bends applied this scenario:** 0 | 1 | 2 | 3 (Abandoned at 3+)

---

## Scenario 2 ...
````

## Important rules

- **Pure isolation.** Do not coordinate with other agents during your run. If you hit friction another agent might also hit, push through independently. Compare phase will dedupe.
- **Append-only migrations.** Never edit a migration after applying it. Add a new numbered file.
- **Write-path invariant is non-negotiable.** Every cache write must trace back to an `action_logs` event. The rebuild smoke test catches violations.
- **Document every bend.** A schema migration you appended is a finding. Future you (and the coordinator) needs the why.
- **`PRAGMA foreign_keys=ON`** at the start of every `sqlite3` session you open. The apply scripts already do this; ad-hoc CLI sessions need it manually.
