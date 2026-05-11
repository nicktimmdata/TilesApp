# Conversation handoff: type-behavior-from-stories

Wrapped: 2026-05-07 (temp)
Running doc: `docs/sessions/conversation-type-behavior-from-stories.md`
Side-quest of: `docs/sessions/conversation-deepdive-item-types/running.md`

---

## What's done

- **Walked all 26 walkable user-stories** (from `docs/user-stories.md`; 4 stories marked `*(planned — M1-S7/8/9/10)*` deferred). Consolidated matrix in running doc `## Drafts` covers all 26 rows w/ Type / Behaviors / Properties / Derivations / Notes.
- **Window B did 3 sub-walks** (post-exposure 2nd-opinion reads of stories 1-13, 14-19, 20-26). Preserved as `-windowA.md` / `-windowB.md` / `-windowC.md`. His syntheses preserved as `-synthesis.md` (compromised post-hoc) + `-windowB-synthesis.md`.
- **Paired row-by-row synthesis written:** `conversation-type-behavior-from-stories-paired-synthesis.md` — per-story convergent/divergent/lean reconciliation + cross-cutting locked-leans + 7 still-open Qs. Authoritative input for S6.5-prep + decision 0013.
- **Dogfood lessons captured** (running doc State block) for parallel-windows workflow. Shared-matrix model = failure pattern; per-window sub-doc is the fix; never delete parallel-walk evidence; synthesis only valid w/ 2 truly independent walks.
- **Started 4-category walk-through** w/ user (1 story per turn, format locked). Stories 1, 2 presented in target format (chat history only — re-derivable from paired-synthesis).

## What's next

- Resume 4-category walk at **story 3** in locked format. 24 stories left (3-26).
- Source per row = paired-synthesis doc. Pace = 1 story per turn for user comment.
- During walk, surface decisions → S6.5-prep + decision 0013 + (maybe) new ADRs per drift flags.
- After walk done: route findings into canonical homes per Output Placement table; write M1-S6.5-prep scope; flip decision 0013 to `accepted`.

## Files touched

- `docs/sessions/conversation-type-behavior-from-stories.md` — running doc; State + format spec + walk progress + index links to all sub-docs.
- `docs/sessions/conversation-type-behavior-from-stories-paired-synthesis.md` — NEW. Authoritative per-story reconciliation + cross-cutting leans.
- `docs/sessions/conversation-type-behavior-from-stories-windowA.md` / `-windowB.md` / `-windowC.md` — Window B's 3 sub-walks (preserved as 2nd-opinion artifacts).
- `docs/sessions/conversation-type-behavior-from-stories-synthesis.md` — older single-walk synthesis (caveat'd as compromised, kept for record).
- `docs/sessions/conversation-type-behavior-from-stories-windowB-synthesis.md` — Window B's own synthesis of his B-range walk.

## Files to read first (next agent)

1. **This handoff doc.**
2. **`conversation-type-behavior-from-stories-paired-synthesis.md`** — single source of truth for per-story leans + cross-cutting decisions + open Qs.
3. **`conversation-type-behavior-from-stories.md`** — State block has format spec + walk progress + dogfood lessons; matrix in `## Drafts` for raw rows.
4. **`docs/user-stories.md`** — story source (authoritative narrative; all H2 stories indexed in running doc walk).
5. **`docs/decisions/0013-*.md`** (derivations registry) — locked-leans feed formal entries here on resume.

## Key locked conventions / decisions

- **Cluster A** — `date-bounded` + `count-bounded` = separate composable behaviors (S6.5 adds 2 new entries to behavior_types).
- **Cluster D** — per-log metadata schema = `behavior_config.log_fields[]` JSON (4 field types: `scale`, `number`, `tag`, `text`). Storage choice = JSON-first per Critical Rule 10.
- **`action_logs` migration (single coordinated):** add `event_at` (separate from `created_at`), `is_backfilled`, `event_type` (purchase / usage / pause_start / pause_end / excused / generic), `quantity`, `list_id`.
- **`scheduled` config-only extensions** (no new behaviors): `allow_early_completion` boolean, multi-slot grammar (`slots[]` w/ weekday-keyed times), RRULE-rich recurrence (every-N-days, weekday-subset, monthly-nth-weekday), EXDATE exceptions, per-instance override storage.
- **No new behaviors for** project / lifetime / module / pause / stockable — all are composition + derivation + schema. Confirms behavior anchor list stable: `loggable`, `scheduled`, `completable`, `list`, `alertable`, `countable` (status TBD), + 2 new (`date-bounded`, `count-bounded`).
- **Pause = event-sourced rows** in `action_logs` (event_type: pause_start / pause_end / excused), NOT field-on-item. Aligns Critical Rule 4.
- **NFC = relation** in `nfc_tags` table, NOT behavior. Archived-with-tag → orphan path.
- **5 day-states:** `hit` / `miss` / `excused` / `paused` / `non-day` (non-day covers off-cycle + EXDATE + instance-skip).
- **Two propagation modes:** implicit-inheritance (story 9 list deadline → soft member-deadline) vs display-only-hint (story 24 project deadline → header-only). Differentiator candidate: `list.reusable_template` flag.
- **Auto-archive on completion** — new lifecycle rule, cross-cutting (stories 20, 21, 22, 24).
- **Module = convention** — Tracked Item w/ pre-configured `behavior_config.log_fields[]` + tag-for-view-template lookup. No new schema.

## Out of scope (queued separate)

- **Backlog M2+** items (route via `/pm-backlog-add` after walk done): modules catalog UI, multi-day backfill week grid, kiosk mode, people/assignee primitive, Gantt rendering, cross-project rollup, recipe richness, doctor-readable export, correlation analytics, list-as-template vs list-as-instance, recurring-slot meal-plan module, shopping-mode + global-item search, reward/star primitive, widget surface (D3 mixed-board), multi-user/profile primitive.
- **7 still-open Qs** (per paired-synthesis "Open questions still genuinely TBD" section): label-seeding at first launch; list-as-loggable; story 9 deadline-inheritance UX; allow_early default policy; series-split (clone vs versioned); count-bounded "continue past target" flag; `tag` field type single-vs-multi.
- **M1-S6.5 implementation phase** — consumes this conversation's outputs (matrix → 4 canonical homes + behavior_types seed migration + `src/derivations/` scaffold).

## Drift flags surfaced

- **`docs/data-model.md`** — schema additions: 5 new `action_logs` columns; 2 new behaviors (`date-bounded`, `count-bounded`); `behavior_config.log_fields[]` shape spec; per-instance override storage shape (`(item_id, occurrence_date, override_payload)`); optional `nfc_tags.registered_at`; label-value seeding decision (first-launch).
- **`docs/ui-map.md`** — row-render branch (`list` = nav vs arm); 5 user presets on "+" form; 4 per-behavior reporting modules in Item Detail composition (history / calendar / goal-report / task-progress); armable row 3-state UI (rest / armed / pulse); 5-state history strip; aggregate-window selector on lifetime-tracker headers; multi-slot schedule editor surface.
- **`docs/decisions/0013-*.md`** — accept + extend w/ surfaced derivations: type-label, last-logged, streak, count, current_state, done, list-aged-out, current_stock, last_purchased_at, days_since_purchase, list-context-on-log, slot_satisfaction, next_slot, history_state (5-state), effective_rule_at_date, effective_slot_for_occurrence, is_skipped_instance, parent-aggregates-from-children, soft_due_hint, auto_complete, dual-progress, resolution_outcome.
- **`docs/decisions/` (candidate new ADRs):** (a) Cluster A — date-bounded + count-bounded as separate composable behaviors; (b) `action_logs` schema migration plan; (c) NFC = relation not behavior; (d) Module = convention not new schema; (e) Pause = event-sourced rows.
- **`docs/backlog.md`** — M2+ items list above (route via `/pm-backlog-add` post-walk).
- **`docs/NORTHSTAR.md`** — no clear tensions. Cluster A composition aligns NS-1 (reusable & modular). Event-sourced pause aligns NS-4 (state from events). Module convention aligns NS-2 (earn complexity). No NS update needed.

## Suggested startup prompt for new chat

> Resume conversation `type-behavior-from-stories`. Read this handoff + `conversation-type-behavior-from-stories-paired-synthesis.md` first; then running doc State for format spec. We're mid 4-category walk-through (Type / Behaviors / Properties / Derivations + S6.5 flag) of all 26 stories. Resume at **story 3** in the locked format (story description + synthesized findings + 4-category mapping + S6.5 work item), 1 story per turn for comment. After walk completes, route findings into M1-S6.5-prep, decision 0013, and drift flags surfaced in handoff.
