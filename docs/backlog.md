# TilesApp — Backlog

Carried-forward concerns: needs-triage captures, open design decisions, edge cases to watch, tunables, and build-when triggers.

**Sections (4):**
1. **Needs triage** — vetted past brainstorm, not yet refined into Build-when / Edge case / Tunable. Entries here are starter-shape — refine via `/pm-backlog-explore`.
2. **Build-when items** — accepted deliverables. `Trigger:` may be a sharp condition (`when clone UI lands`), a milestone (`post-M1`), or a soft queue marker (`anytime`, `next-capacity`) for accepted-but-unscheduled work.
3. **Edge cases to watch** — symptoms / corner cases worth remembering. Passive watch list, not TODOs.
4. **Tunables** — parameters / thresholds to revisit.

> **Significant design decisions live in `docs/decisions/`**, not here. Mushy "this might be a decision" framings live in `docs/brainstorm-queue.md`. The backlog holds *deliverables and symptoms*, not architectural choices awaiting resolution.

**When to scan this file:** at the start of each sprint. Each entry has
a **Trigger** line that says when it becomes relevant. If a sprint is
about to touch a topic listed here, surface the entry in the sprint plan.

**Writers:** `/pm-backlog-add` (any section, via section selector) · `/pm-backlog-explore` (refine Needs-triage entries; promote between sections). Skill required for new entries; direct edits OK for typo / restructure / cleanup of existing entries.

**Pin field (Needs-triage only):** entries in the Needs-triage section can have a `**Pinned:** YYYY-MM-DD` body line — pin = "refine this next." Surfaces in `/pm-in-flight` Pinned section. Stripped on promotion out of Needs-triage. Build-when / Edge case / Tunable entries don't carry pin (they have explicit Trigger lines). See `docs/workflow.md` "Pinning entries" for full semantics.

---

## Needs triage

### `bt-list` seed/spec mismatch — behavior_types row deleted, never restored

**Surfaced:** 2026-07-26 from conversation-consolidation audit (`list-surface-coverage` close-out).

`migration_006_behaviors_reshape.sql:17` runs `DELETE FROM behavior_types WHERE name IN ('recurring_habit', 'checklist', 'list')` and the post-reshape catalog never re-inserts `list`. But [dec-0017](decisions/0017-user-facing-creation-taxonomy.md) locks an 8-behavior catalog *including* `list`, and `src/lib/pickerPresets.ts:23` still writes `behaviors: ['list']`. Unverified whether anything breaks at runtime — `behavior_types` has no non-test reader in `src/` today. Action: decide whether the catalog row is restored (new migration, append-only) or dec-0017's catalog is amended to drop it.

Pointers: `migrations/sqlite/migration_006_behaviors_reshape.sql:17`; `docs/decisions/0017-user-facing-creation-taxonomy.md`; `src/lib/pickerPresets.ts:23`.

---

### Derivations-registry catalog + one end-to-end data-flow trace

**Surfaced:** 2026-07-26 from conversation-consolidation audit (`app-dev-data-flow-tour` close-out).

`src/derivations/` holds 14 modules with no README and no canonical doc describing the registry shape — the largest documentation gap in the data layer. Separately, nothing stitches the layers into a single readable `tap → writePath → derivation → render` trace; `CONTEXT.md` covers migrations/schema, `docs/ui-map.md` covers surfaces, but the seam narrative between them exists nowhere. Action: one derivations catalog blurb for `docs/data-model.md` + one end-to-end trace doc. Safe to write any time — `src/db` (2026-05-31) and `src/derivations` (2026-05-23) are frozen; recent commits are UI-only.

Pointers: `src/derivations/` (14 modules); `docs/decisions/0013-derivations-registry.md`; `docs/data-model.md:496-511`.

---

### ADR for pm-render-companion architecture

**Surfaced:** 2026-07-26 from conversation-consolidation audit (`pm-sprint-start-mock-render-bake` close-out).

The render-companion architecture (scale-based dispatch, consent gate, dual-write to repo + Drive, 5-state promotion) was deliberately left un-ADR'd "until the pattern proves out across 2-3 sprints" (`conversation-pm-sprint-start-mock-render-bake/handoff.md:76`). Four sprints have now used it — M1-S6.11, S7.5, S7.6, S7.8 all carry `## Design mapping` blocks. The deferral condition is met.

Pointers: `.claude/skills/pm-render-companion/SKILL.md`; `docs/visuals-lifecycle.md`; `docs/sessions/M1-S7.8-prep.md:71`.

---

### `docs/milestone-plan.md` drift — missing S6.13/S6.14 ✓ + orphaned S6.15+ swap queue

**Surfaced:** 2026-07-26 from conversation-consolidation audit (`design-rework-plan` close-out).

Two problems in one line. (1) `docs/milestone-plan.md:27` still reads "Next: **M1-S6.13**" with no ✓ entries for S6.13 or S6.14, though both shipped (`f9b2786` 2026-05-19, `1aa78be` 2026-05-20). (2) The S6.15+ incremental design-swap queue — 7 surfaces: ItemDetail / Calendar / Notes / Settings / Pin+Checklist / Views / Builder — is itemized *only* in `conversation-design-rework-plan/running.md`, which is now permanently wrapped. None of the 7 has shipped; the project jumped to S7. The queue needs a live home in the milestone plan or it's lost. Note: Lists is absent from that queue entirely despite being a landing module.

Route: `/pm-sprint-wrap` owns `milestone-plan.md` — fold both fixes into the next wrap rather than hand-editing.

---

### Dead behaviors — countable / count-bounded / date-bounded (no creation path)

**Surfaced:** 2026-05-31 from foundation/plan audit (`conversation-m1-foundation-audit`).

`countable` / `count-bounded` / `date-bounded` exist in the `BehaviorName` union + are seeded in `behavior_types` (mig_002), but **no item ever receives them** — `src/lib/pickerPresets.ts` assigns none across the 8 picker entries. `countable` even has a live-but-unreachable dispatcher branch (`tapDispatcher.tapMatchCountable`). Counting is covered today by `per-log-fields` number fields. Action: verify no other path (EditItem add-behavior? derivation gating?), then remove (YAGNI) or document why kept. Removal cost: new migration to delete the seed rows (mig_002 append-only), `BehaviorName` union edit, drop the dispatcher branch.

Pointers: `src/lib/pickerPresets.ts` (8 presets — none assign these); `src/types/index.ts` `BehaviorName`; `migrations/sqlite/migration_002_seed_behavior_types.sql`; `src/db/tapDispatcher.ts` `tapMatchCountable`; `docs/sessions/conversation-m1-foundation-audit/findings.md`.

---

### Bottom-sheet UX pattern — keyboard/textbox flow friction

**Surfaced:** 2026-05-24 from M1-S7.6 phone smoke (`conversation-logging-history-tile`).

**Status (2026-05-24): graduated to dec-0026** (`docs/decisions/0026-text-entry-pattern.md`). Locks: full-screen Create canonical + single `CreateItemScreen` w/ field-config map; edit-in-place as single inline pattern (no flag, no A/B); mid-modal + keyboard-aware deferred to dogfood signal. Impl scope: rewrite `CreateItem.tsx` + `EditItem.tsx`, graduate `LogDetailSheet.tsx:229` Edit stub, re-evaluate `CommaListRow`. Sprint: M1-S8.x (separate from S8.1 notifications). Convo: `docs/sessions/conversation-bottom-sheet-ux-pattern/`.

---

### JSX picker to walk smoke tests in sprint execution

**Surfaced:** 2026-05-21 from M1-S7 phone-smoke session (parallel to multi-goal derivation fix).

**Status (2026-05-21): dropped** — per user. Held for revisit if smoke-pipeline friction recurs. Pin removed.

Dev tool: render the current sprint's smoke-test checklist as a steppable UI in-app (debug-only surface, maybe under GlobalSettings). User picks a scenario, sees the steps, taps "done" / "fail" per row, and the result aggregates into a session log. Replaces today's flow of bouncing between sprint-summary.html in browser + the actual app on phone.

**Open Qs:**
- Source: read from `docs/design/handoff-drafts/s*-sprint-summary.html` §B, OR a structured JSON sibling (`s7-smoke.json`)? HTML scraping fragile; JSON adds an authoring step.
- Surface shape: full-screen route under GlobalSettings debug menu, or floating overlay activatable mid-flow?
- Session log: persist results across runs (per-sprint dir) or ephemeral? Auto-link to backlog finding on "fail"?
- "JSX picker" framing implies handoff-drafts/*.html-style render — same authoring pipeline as visuals-lifecycle. Could be a `pm-smoke-companion` design-aid bundled w/ sprint plan.

Pointers: `docs/design/handoff-drafts/s7-sprint-summary.html` §B (today's smoke checklist source); `docs/visuals-lifecycle.md` (handoff-drafts pipeline); `src/screens/GlobalSettings.tsx` (existing debug-surface home); `[[item_history_audit_trail_tab]]` (similar "render event-log feed in-app" pattern).

---

### Item history / audit trail tab on ItemDetail

**Surfaced:** 2026-05-21 from M1-S7 phone-smoke (post multi-goal derivation fix).

**Status (2026-05-21): resolved — light decision, see `docs/sessions/M1-S7.5-prep.md` Light decisions / implementation notes.** Locks: entry = ⋯ menu (zero header real estate); destination = full-screen route; scope = own item only (M1); render = collapsed + tap-expand JSON w/ filter chips + color-coded bullets; pagination = cap 200 + "Load older"; lifecycle internals hidden behind toggle. S7.5 sprint work. Decision aid: `docs/design/handoff-drafts/20260521_1300_s75-item-history_audit-trail-tab-aid.html`.

User wants visibility into "what changed on this item and when." Read-only chronological feed of every `action_logs` row scoped to `item_id`, surfaced on ItemDetail. Creation time as first entry; goal CRUD + property edits + tap logs + lifecycle events all in one stream. Mirror of the existing `ActivityLog` debug surface under GlobalSettings but item-scoped.

**Open Qs:**
- Surface shape: new tab on ItemDetail (requires tabbed-nav shape — currently single-scroll), ⋯ menu → modal, or full-screen route?
- Scope: own item only, or include cascade-affected descendants (occurrence rows) + ancestor (origin_id chain)?
- Render: collapsed payload preview (event_type + 1-line summary + timestamp) vs full JSON expand-on-tap? Filter chips by event_type?
- Pagination for high-activity items (>500 events)?
- Lifecycle event display: hide internals like `behavior_config_regen` or surface for debug?

Pointers: `src/screens/GlobalSettings.tsx` ActivityLog (existing global-scope reference impl); `CLAUDE.md` CR4 (event-sourced); `src/db/writePath.ts` (event vocab); `src/screens/ItemDetail.tsx` (host surface).

---

### Goal + item start-date policy (defaults + UX surfaces)

**Surfaced:** 2026-05-21 from M1-S7 phone-smoke. Daily goal on older item shows 4-day denominator vs 1-day on newer item — both expected behavior of current `goal.starts_at ?? item.created_at` clamp, but raises the policy Q: should new goals default to today, item creation, or force-pick?

**Status (2026-05-21): resolved — light decision, see `docs/sessions/M1-S7.5-prep.md` Light decisions / implementation notes.** Locks: (1) `goal.starts_at` defaults to today + user-pickable; (2) drop item-level "start tracking from" (analysis-range = render-side); (3) defer week-start; (4) calendar-month stays; (5) Starts row promoted to top-level in GoalEditor. New primitive name: **backfillable goals** (past-date pick = backfill, math already supports). S7.5 sprint work. Decision aid: `docs/design/handoff-drafts/20260521_1100_start-date-policy_goal-editor-backfill-aid.html`.

**Decisions cluster (probably splits into ≥2 ADRs):**
- **Goal.starts_at default at create.** Today? `item.created_at` (current fallback)? Picker w/ no default? Today: NULL → fallback to item.created_at in `attendancePct.ts:25` + `goalsOverdue.ts:23` clamps. Dilutes new-goal attendance w/ pre-existing item history.
- **Item-level "start tracking from."** When creating an item: today vs `created_at` vs picker. Independent of goals (item has no `tracking_start` col today). May reduce to "default starts_at on the goal."
- **Week-start day.** `periodWindow.ts` `windowBounds('week')` hardcoded to Monday (locked per dec-0013 Amendment 2026-05-20). Configurable per-user / per-item / per-goal? Sunday-start is US-default.
- **Month-start anchor.** Calendar-month vs rolling-30 vs anchored-to-day-N? Today: calendar-month.
- **Goal Editor UX.** Where do `starts_at` / period-start config live in `GoalEditorSheet`? Default-visible row, advanced section, or buried in ⋯ menu?

Surfaces touched if changes ship: `GoalEditorSheet` (create UI), `attendancePct.ts:25` (clamp), `currentStreak.ts:35` (walk start), `goalsOverdue.ts:23` (earliestMs), `periodWindow.ts` (week-start lock).

Pointers: `docs/decisions/0013-derivations-registry.md` Amendment 2026-05-20 (Monday-of-week + 3-value Period locks); `src/derivations/lib/periodWindow.ts`; `src/components/forms/GoalEditorSheet.tsx`. Refine via `/pm-backlog-explore` → likely promotes to dec-NNNN.

---

### s7_phone_smoke_findings

**Surfaced:** 2026-05-20 from M1-S7 phone-smoke dogfood (post-Task-14, pre-`/pm-sprint-wrap`).

Cluster of 7 findings from dev-client APK exercise of Goals sprint. Each worth its own backlog entry once triaged; capturing as a cluster keeps them together while the smoke session is fresh.

- **ItemDetail stale-state on return from GoalsBreakdown/EditItem** — chip + tile don't re-fetch on stack-pop. Must exit + reopen to refresh. Root: `useEffect` deps `[item]` only; goalsDao writes don't notify. Fix shapes: (a) refreshKey routed from App.tsx on goal CRUD (matches Landing/EditItem pattern), (b) focus-event hook, (c) explicit `onGoalsChanged` callback. Lean (a).
- **`attendancePct` calc range bound** — currently last-30-days unconditionally. New goals show "3% attendance" (29 days of zeros). Should clamp to `max(range.start, goal.starts_at ?? item.created_at)`. Fix in `src/derivations/lib/attendancePct.ts` + ItemDetail/GoalsBreakdown callers.
- **`currentStreak` returning 1 not 0 on day-0** — smoke doc predicted "streak counts closed periods only, current in-progress doesn't increment." Shipped code includes current period. Decide canonical semantic: (a) doc wrong / code right (streak = met-periods including current), OR (b) doc right / code walk starts at `previousPeriodStart(asof)`. Lean (a) — matches user-intuition "I'm on a 1-day streak after today's first met."
- **DateTimeRow Starts/Ends stub** — ✅ RESOLVED 2026-05-21 in S7 fix D (uncommitted). `GoalEditorSheet.tsx:200-216` wires `DateTimePickerSheet` for Starts/Ends rows. Note still under MoreOptions collapse — promotion to top-level w/ today default = separate work, tracked in S7.5 prep "Start-date policy + backfillable goals" light decision.
- **Goals tile cycle indicator non-functional** — multi-goal cycle dots render but tap doesn't cycle. Need: tap dots → next goal becomes active visual. Adjacent: drag-and-drop reorder to set "primary" cycle position.
- **Log button missing on ItemDetail** — primary action for tappable items. Today only Edit + back chevron in header. Want explicit Log button — placement TBD (FAB? header action button? body bar?).
- **EditItem Save flow after Goals CRUD** — user opens GoalEditorSheet from EditItem, saves a goal, then sees EditItem's `dirty` flag unchanged (goals write through goalsDao independently, NOT via EditItem's batched Save). "Cancel" feels wrong because goal already committed. Fix: (a) Save always exits even if `!dirty` (no-op if nothing else dirty), OR (b) Cancel exits cleanly w/o discard-prompt when only goals were edited.
- **(2026-05-21) Multi-goal derivations resolved single goal internally — both cycle positions showed same number.** ✅ FIXED 2026-05-21 (uncommitted). `attendancePct` + `currentStreak` + `goalMet` + `goalProgressPct` + `goalsOverdue` all called `getActiveGoal(item.id)` internally regardless of which goal the UI was rendering. Fix: required `goal: Goal | null` param on `attendancePct`; optional `goal?: Goal | null` w/ `getActiveGoal` fallback on the other 4. ItemDetail + GoalsBreakdown callers pass cycled `activeGoal` / `selected`. Repro test in `attendancePct.test.ts` (multi-goal: 1.0 against weekly w/ newer daily present). 394/395 jest (1 pre-existing pollution failure unrelated).

Pointers: `docs/design/handoff-drafts/s7-sprint-summary.html` §C (deviations + backlog candidates surfaced pre-smoke); `docs/sessions/M1-S7-prep.md` §Resolution status; commits `89b1305` (ItemDetail integration), `33d4edd` (EditItem Goals row + QuickActionSheet skip), `4040976` (Landing what's-behind + wrap); `src/derivations/lib/attendancePct.ts`, `src/derivations/currentStreak.ts`, `src/components/forms/GoalEditorSheet.tsx`, `src/components/item/GoalsTile.tsx`, `src/screens/ItemDetail.tsx`, `src/screens/EditItem.tsx`.

---

### dao_tx_composability_symmetric_skipTx

**Surfaced:** 2026-05-20 from M1-S6.14 Task 12 code-quality review.

`labelsDao.applyAssignmentToggle` hit a nested-tx P0 inside CreateItem's outer `withTransactionAsync` — expo-sqlite's `withTransactionAsync` issues a literal BEGIN, so nested BEGIN throws "cannot start a transaction within a transaction." Pattern fix applied: `skipTx?: boolean` input flag + conditional wrap (`if (input.skipTx) await body(); else await db.withTransactionAsync(body)`). Today only `writePath.recordAction` + `labelsDao.applyAssignmentToggle` carry the flag. Audit task: grep every DAO that opens its own `withTransactionAsync` and apply the same flag uniformly so atomic-tx callers (CreateItem-style multi-DAO orchestration) don't have to know which DAOs are tx-safe to compose.

Pointers: commit `c3855aa` (T12 fix applying the pattern); `src/db/labelsDao.ts:272-303` (applied shape); `src/db/writePath.ts` (recordAction `skipTx`); `src/screens/CreateItem.tsx:191-298` (caller using both flags); `[[audit_regen_coverage]]` (sibling audit also chasing chokepoint discipline).

---

### audit_regen_coverage

**Surfaced:** 2026-05-20 from M1-S6.14 Task 0 (R4) spec review.

R4 baked `regenBehaviorConfig` into `itemsDao` mutating paths + `writePath.recordAction` as a chokepoint so UI writers no longer need to remember to call regen. Implementation narrowed regen on `updateItem`/`editAncestor` to fire only when `behaviors !== undefined` (preserves legacy direct-`behavior_config` writes carrying non-PD-mapped fields like `slots` / `rule_id` / `interval_ms` / `intent`). `createItem` + `clone` INSERTs also skip regen (would clobber `{}` over legacy seeds). Audit task: (a) sample week of dogfood data for stale `behavior_config` rows that diverge from `item_properties` projection; (b) grep for any new writer that mutates pds outside the chokepoint surfaces; (c) confirm Tasks 12/13/builders later in S6.14 didn't accidentally re-add explicit regen calls.

Pointers: `docs/superpowers/plans/2026-05-20-m1-s6-14-xc-quantity-intent_fresh.md` R4 (L51-61); commit `dbd8ca1` (Task 0 impl); `src/db/itemsDao.ts:188-205` (updateItem narrowed gate); `src/db/itemsDao.ts:485-522` (editAncestor + cascade-regen); `src/db/writePath.ts:131-139` (recordAction chokepoint); `src/db/__tests__/cascadeEdit.test.ts:128-146` (legacy `behavior_config` cascade test that constrains narrowing).

---

### Standalone "⋯ → Add custom field" quick-path surface

**Surfaced:** 2026-05-19 from M1-S6.14 `/pm-sprint-start` triage + dec-0024 Amendment 2026-05-19 (Xc reframe).

**Pinned:** 2026-05-19

One-shot field-add quick-path from Item Detail ⋯ menu — skip the full log-fields builder for trivial "add this one field" actions. Forward-planned post-Xc per user 2026-05-19; sooner-than-later priority. Xc ships the full builder (CreateItem for Routine/Tracker/Habit + Item Detail ⋯ menu reachable for any `per-log-fields` item), so the storage substrate (dec-0025 `parent_item_id` + `locked_to_parent`) exists; this surface is a faster sibling for the common "just add notes" / "just add severity" one-off case where opening the full builder is overkill.

Pointers: `docs/decisions/0024-capture-surfaces-sequencing.md` Amendment 2026-05-19 (scope-out rationale + sooner-than-later flag); `docs/design/project/builder-entry.jsx` `ItemDetailMenu` mock (popover anchor under ⋯, locked v2 design); `docs/decisions/0025-custom-field-storage.md` (custom-field storage shape — reused by this quick-path).

---

### CustomRecurrenceScreen polish — NumRow tap-target + status-bar overlap

**Surfaced:** 2026-05-19 from M1-S6.13 Phase 7.2 phone smoke (dev-client APK build `34790750`).

CustomRecurrenceScreen has two UX gaps surfaced under finger:
- NumRow `−` / `+` buttons (interval stepper for "Every N weeks") render too wide; `+` is barely tappable in the column where it sits.
- Screen renders behind device notification bar — header is partially occluded by the status bar.

Fix candidates: (a) tighten NumRow button width + bump tap target; (b) wrap screen in `SafeAreaView` (or add status-bar `paddingTop` per the existing `NavShell` convention used on Landing/ModulePlaceholder); (c) restructure the interval+period row so `NumRow` gets dedicated width.

Sized: ~30 min. Pure UX polish. Schedule when next sprint touches CustomRecurrenceScreen or as a polish-pass bundle.

Pointers: `src/screens/CustomRecurrenceScreen.tsx`; `src/components/forms/NumRow.tsx`; existing safe-area conventions in `src/screens/Landing.tsx` / `src/screens/ModulePlaceholder.tsx`.

---

### Test pollution: `itemsDaoClone.test.ts:208` red in suite after mig 017

**Surfaced:** 2026-05-19 from M1-S6.13 Phase 1 (mig 017 pd_datetime_collapse).

`itemsDao.clone › atomicity: no child row if bumpCloneCount throws (templates table dropped mid-clone)` passes standalone (`npx jest src/db/__tests__/itemsDaoClone.test.ts` = 7/7) but fails in full `src/db` suite (166/167) after mig 017 lands. Suite-only — `--runInBand` also reproduces. NOT a product bug per inspection (clone atomicity invariant intact). Hypothesis (UNVERIFIED): mig 017's INSERT/DELETE on `property_defs` + REPLACE() on `behavior_types` interacts w/ module-level `behaviorConfigCache.ts` state OR testDb singleton handle polluted by an earlier test. Distinct from existing Edge case "Seed migrations adding rows to common tables break global-state test assertions" — that's `COUNT(*)` scoping; this is module-cache / handle state.

Two impl attempts both mis-classified as "pre-existing" — re-implementing without diagnosing the polluter just reproduces the failure. Real fix needs root-cause investigation BEFORE code patch. Sized: ~30-60 min triage + fix. Fix candidates: (a) invalidate `behaviorConfigCache` between tests; (b) fresh-import cache module per test; (c) replace `DROP TABLE templates` sabotage w/ FK violation. Until fix lands, S6.13 sprint-wrap accepts 166/167 baseline w/ this test as the documented known-failure.

Pointers: `MIGRATION_NOTES.md` "Known suite baseline" (post-S6.13); `src/db/__tests__/itemsDaoClone.test.ts:208`; `src/db/behaviorConfigCache.ts`; commit `4c57c69` (S6.7 atomicity test added).

---

### Past-completable render policy (overdue / missed / expired states)

**Surfaced:** 2026-05-16 from `conversation-deepdive-item-types` permanent-wrap (residual from original 9-item Parked corpus, item 3 reframe).

What happens visually + structurally when a `completable` item's deadline passes without completion. Covers overdue To-Dos (single-shot `completable` w/ `scheduled` due-date), missed Routine occurrences (recurring `completable` per-occurrence), expired `count-bounded` completions (target not hit before bound). Open Qs: strikethrough vs archive vs hide vs age-out tier; separate "missed" surface vs inline dimming on current list; grace window before transition; goal-evaluation coupling (was completion on time? streak break?). Couples to M1-S7 Goals work (completion-on-time = goal-meet condition) and dashboard polish (where overdue items render). Distinct from event/holiday past-occurrence rendering — those are dec-0019 virtual-rule outputs (no state), this is real state on a completable item.

Pointers: `docs/decisions/0017-user-facing-creation-taxonomy.md` (`completable` behavior); `docs/decisions/0019-occurrence-as-item.md` (occurrence framework — past-occurrence rendering distinction); `docs/sessions/conversation-deepdive-item-types/handoff.md` (residual context).

---

### Kiosk mode (family-display / always-on surface)

**Surfaced:** 2026-05-15 from `conversation-type-behavior-from-stories` walk-end synthesis (US-011 source).

Read-only always-on display mode — kitchen tablet / wall-mounted device shows family-task / chores / today's lists in a glanceable always-visible UI. Pure UX-mode (no model impact). Distinct from sharing/permissions Build-when (= identity/auth) — kiosk = display surface. Often pairs w/ chores module (kid-facing display). NOT YET READY — needs UX triage on layout shape (per-kid swimlanes, single-day view, week-at-a-glance), auto-refresh cadence, tap-to-log behavior in kiosk mode (allow / require auth / disable), screen-on policy.

Pointers: `docs/user-stories/011-family-chores-on-a-kitchen-display.md` (source story — needs triage); `docs/backlog.md` "Chores / family-task tracker module" Needs-triage (likely paired); `docs/backlog.md` "Sharing / permissions model" Build-when (orthogonal — identity vs display).

---

### Initial detailed tracker reporting (correlation / heatmap / period report)

**Surfaced:** 2026-05-15 from `conversation-type-behavior-from-stories` walk-end synthesis (US-010 + US-026 + US-028 + tracker stories generally).

First iteration of tracker reporting beyond `lastLogged` / `periodCount`. Three flavors surfaced in walk:
- **Field correlation** — cross-tab two captured fields (e.g. migraine severity vs aura, mood vs sleep-hours).
- **Time-bucket heatmap** — frequency by day-of-week × time-of-day.
- **Period-window report** — rolling 30/60/90-day roll-up of captured field aggregates.

Applies to any `per-log-fields` item (Trackers + Habits) — generic, not chronic-condition specific. Composition over per-occurrence pds already locked (`pd-severity`, `pd-aura`, `pd-dose`, etc. — any `allowed_kinds=[occurrence]` pd). NOT YET READY — needs triage on which flavor ships first, correlation algorithm choice (Pearson / chi-square / mutual-info), heatmap dimension picker UX, picker UI for which fields to include in a given report. Soft dep: enough log data accumulated (post-dogfood signal).

Pointers: `docs/user-stories/010-migraine-tracking.md`, `docs/user-stories/026-capturing-details-when-i-log.md`, `docs/user-stories/028-child-stats-tracking.md` (source stories — need triage); `docs/decisions/0013-derivations-registry.md` (period-window aggregates may seed new derivations); `docs/decisions/0017-user-facing-creation-taxonomy.md` (per-log-fields behavior).

---

### Multi-day backfill week-grid UI

**Surfaced:** 2026-05-15 from `conversation-type-behavior-from-stories` walk-end synthesis (US-016 source). Re-raised 2026-05-21 from M1-S7 phone-smoke (priority bump — user needs historic entries for dogfood / catch-up).

**Pinned:** 2026-05-21

UX-only convenience surface — week-grid lets user backfill multiple past days at once (vs current "one log at a time"). No model impact: schema foundation already locks at S6.5 (`action_logs.actioned_at` + `is_backfilled` flag per dec-0014 + running.md lock 8e cycle-relative backfill rule). Obvious need; just hasn't been built. NOT YET READY — needs US-016 triage on grid affordances (tap-each-cell vs drag-fill vs paste), week-vs-month default, conflict UX when backfilled log collides w/ existing one.

Pointers: `docs/user-stories/016-backfilling-past-logs.md` (source story — needs triage); `docs/decisions/0014-item-property-storage-architecture.md` (action_logs schema reshape); `docs/sessions/conversation-type-behavior-from-stories/running.md` lock 8e (cycle-relative backfill rule).

---

### Shopping-mode UX + stockable surface (par list + purchase/usage tracking)

**Surfaced:** 2026-05-15 from `conversation-type-behavior-from-stories` walk-end synthesis (US-013 source).

Pre-shipped tracker module preset + dedicated shopping-mode UX (mid-trip item search, par-list visualization, meal-plan integration). Committed in principle — likely composition over `per-log-fields` + `pd-par_level` (per_item) + `pd-purchase_kind` (per_event, already locked per dec-0014 lock 8f / pd rename from event_type) + `pd-quantity` (per_event) + derived `currentStock` derivation. NOT YET READY — needs US-013 triage on shopping-mode UX detail (search affordances, mid-trip meal-plan re-aggregation, handheld surface) + confirmation that `stockable` collapses to composition (no new behavior). May couple w/ meal-plan module entry (shared ingredient primitive Q).

Pointers: `docs/user-stories/013-grocery-shopper-companion.md` (source story — needs triage); `docs/decisions/0014-item-property-storage-architecture.md` (pd-purchase_kind rename per running.md lock 8f); `docs/decisions/0017-user-facing-creation-taxonomy.md` lock 8c (module storage = template extension); `docs/backlog.md` "Meal-plan module" Needs-triage (potential shared ingredient primitive).

---

### Meal-plan module (preset template — weekly grid + ingredient + grocery aggregate)

**Surfaced:** 2026-05-15 from `conversation-type-behavior-from-stories` walk-end synthesis (US-012 source).

Pre-shipped module for meal planning (Monday dinner = lasagna, Wed = tacos, etc.) w/ grocery-list roll-up. Committed in principle — composition over locked primitives + module template. NOT YET READY — open design Qs from US-012: ingredient primitive shape (sub-items vs `pd-ingredients` json vs Tag=Ingredient link); recurring-slot grammar (slot ≠ item, slot has its own recurrence). Needs user-story triage + likely a brainstorm-queue walk on ingredient primitive before Build-when shape locks.

Pointers: `docs/user-stories/012-basic-meal-planning.md` (source story — needs triage); `docs/decisions/0019-occurrence-as-item.md` (slot vs occurrence model); `docs/decisions/0017-user-facing-creation-taxonomy.md` lock 8c (module storage = template extension).

---

### Chores / family-task tracker module (preset template)

**Surfaced:** 2026-05-15 from `conversation-type-behavior-from-stories` walk-end synthesis (US-011 source).

Pre-shipped tracker module preset for chore/family-task workflows. Committed in principle — composition over locked primitives (parent List w/ `count-bounded` + child `completable + scheduled.recurrence` chores + Reward tag aggregate per actor via People primitive). NOT YET READY — needs user-story triage on US-011 to define full module shape (assignee UX, reward thresholds, rotation rules, kid-vs-parent display). Promote to Build-when after `/pm-backlog-explore` walk against US-011.

Pointers: `docs/user-stories/011-family-chores-on-a-kitchen-display.md` (source story — needs triage); `docs/backlog.md` "People primitive" Build-when (dep); `docs/decisions/0017-user-facing-creation-taxonomy.md` lock 8c (module = template extension).

---

### Independent-mode item (opt-out from parent cascade)

**Surfaced:** 2026-05-11 from `conversation-friday-logoff-deepdive` T6 walk.

T6 locked nested items as bounded within parent cycle (occurrences filtered by `parentActiveOn`; ancestor edits cascade down via prompt-then-apply). Some users will want a nested item that survives parent age-out / archive — e.g. "keep stretching every morning even on weekends with no goal list." Architectural shape: alternate relationship type linking to a former parent without inheriting bounds or cascade. Not blocking M1 — story 9 + current stories all use bounded parent-child. Refine when a real use case surfaces.

Pointers: `docs/decisions/0016-item-lineage-architecture.md`; `docs/sessions/conversation-friday-logoff-deepdive/running.md` §"T6 walk" verdict #4.

---

### Multiple checklists per item

**Surfaced:** 2026-05-08 from `conversation-friday-logoff-deepdive`.

v1 = single checklist per item (one `item_properties` row per `(item, pd-checklist)`). Some items will want more than one distinct checklist surface (e.g. a trip item w/ separate "packing" and "to-do at destination" lists). Schema relax: allow >1 `item_properties` row per `(item, property_def)`.

Pointers: `docs/decisions/0014-item-property-storage-architecture.md` Notes; `docs/sessions/conversation-friday-logoff-deepdive/handoff.md` §"Out of scope".

---

### Promote checklist bullet to real item

**Surfaced:** 2026-05-08 from `conversation-friday-logoff-deepdive`.

Operation that takes a single bullet inside a `pd-checklist` `value_json` array and creates a standalone `items` row, linking back (origin = bullet's parent item, or a new lineage root). CSV 2.6 sub-flavor — promote-bullet ≠ general promote-item, but uses the same lineage primitives. Architecture supports via `dec-0016` `cloned_from_id`/`origin_id`; operation design (UX trigger, link-back shape, what happens to the bullet) deferred.

Pointers: `docs/decisions/0016-item-lineage-architecture.md`; `docs/decisions/0014-item-property-storage-architecture.md`; `user_inputs/FridayDeepDive.csv` 2.6.

---

### Suggestions / data-quality nudges

**Surfaced:** 2026-05-08 from `conversation-friday-logoff-deepdive`.

Meta UX layer: app surfaces "this looks off" or "you usually mark X here" nudges based on derivation patterns. Foundation derivation `defaultVsExplicitRate` is in `dec-0013` seed catalog (CSV 4.1 source). Not architecture — UX feature that consumes existing derivations. Defer to a sprint that wants surface-level intelligence (likely post-M1, after enough logs accumulate to drive useful suggestions).

Pointers: `docs/decisions/0013-derivations-registry.md` §"Initial registry seed" (`defaultVsExplicitRate`); `user_inputs/FridayDeepDive.csv` 4.1.

---

### Single-number tracker preset

**Surfaced:** 2026-05-11 from `conversation-habit-routine-tracker` (child stats tracking user story).

Pre-wired creation entry that bundles `loggable + per-log fields (type: number) + unit config + number-pad capture surface + history-by-value chart`. Foundation: Cluster D primitive (per-log structured fields, story 26). Narrower / earlier-shipping than full Tracker-modules bundle — covers weight, height, sleep hours, fever temp, weigh-in, etc. Distinct from "+1 count" loggable.

Pointers: `docs/user-stories/028-child-stats-tracking.md` (US-028); `docs/user-stories/026-capturing-details-when-i-log.md` (US-026, Cluster D foundation); `docs/backlog.md` "Tracker modules" (broader bundling pattern this would feed).

---

### Custom recurrence intervals — every-N / weekday subset / monthly-by-position

**Surfaced:** 2026-05-06 from user-stories conversation parked-list walk.

Recurrence editor today supports fixed weekday lists. Users want every-N-day cycles ("vitamin every 3 days"), weekday subsets as primary rule (not exception), and monthly-by-weekday-position ("first Monday"). Per-instance time slots covered separately by "Customizing per-day times on a recurring item." Refine to Build-when when recurrence editor lands.

Pointers: `docs/user-stories/018-custom-recurrence-intervals.md` (US-018); `docs/user-stories/017-customizing-per-day-times-on-a-recurring-item.md` (US-017, different slots per weekday).

---

## Build-when items

### `pm-dogfood-triage` — fill stub internals

**Trigger:** `docs/dogfooding-log.md` crosses ~5 entries (the skill's own triage heuristic), OR the first time a real triage run is attempted — whichever lands first. Currently 2 entries.

**Today:** `.claude/skills/pm-dogfood-triage/SKILL.md:10` carries a live `Status: barebones` marker; the skill is a 65-line stub that has never fired. `PM-SKILL-UPDATE-PLAN.md:63` classifies it VOCAB-ONLY against the template — that treatment changes wording, not the missing internals, so the template merge will not fill this gap.

**Migration path:** write the triage flow proper — read the log, cluster by surface, route each cluster (backlog / brainstorm / sprint-prep / drop), stamp `→ triaged` markers back onto log entries. Model on `/pm-dogfood-add`'s shape, which is complete and fired cleanly on 2026-07-26.

This is the sole surviving deliverable of `conversation-skill-refinement-watch` (permanently wrapped 2026-07-26); the other 3 watched skills are dispositioned LEAVE / LEAVE / REBUILD by `PM-SKILL-UPDATE-PLAN.md:66,70,54`.

---

### Design-bundle hygiene — `_incoming/` in the folder map + sprint-wrap bundle triage

**Trigger:** next Claude Design bundle drop into `docs/design/_incoming/`.

**Today:** `docs/design/_incoming/tilesapp/` holds **78 files, 0 git-tracked**, including the exact dead artboards that triggered the original thread — `drawer-explorations.jsx`, `nav-directions (archive).jsx`, `Build-a-Tracker v1 (archive).html`. Those were stripped from `docs/design/project/` on 2026-05-18 (`e66a5af`, `14135f0`) but survive untouched in `_incoming/`. `docs/visuals-lifecycle.md:11-22` governs `handoff-drafts/` → `project/` → `visuals/` → `sessions/*/visuals/` and omits `_incoming/` entirely, so no owner, no triage step, no lapse-catcher.

**Migration path:** (a) extend the `visuals-lifecycle.md` folder map to cover `_incoming/` and `design/project/`; (b) add a bundle-triage step to `/pm-sprint-wrap` Pass E that audits `docs/design/project/CLAUDE.md`'s canonical list against what's on disk. Mechanism is already settled by precedent — folder-based promotion, not `/explorations/` or `[FINAL]` filename suffixes.

Related process gap worth noting: `/pm-conversation-wrap` step 2d (visuals triage) fires on **permanent wrap only**, but every wrap defaults to temp — so it has effectively never run. `docs/visuals/` has never been created. `/pm-sprint-wrap` Pass E is carrying the whole load.

This is the sole surviving deliverable of `conversation-design-workflow` (permanently wrapped 2026-07-26).

---

### Wire recurrence materialization to the production tap path

**Trigger:** before any per-occurrence / per-slot feature is dogfooded — streaks-per-slot, "did I take the *noon* dose," occurrence-level skip/backfill, occurrence calendar overlay. Also the moment a recurring routine's tap is expected to create occurrence history. Currently nothing depends on it because nothing reaches it.

**Today:** the materialization subsystem (`materializationHandler` + `tapDispatcher` recurring branch + `itemsDao.clone` materialize_occurrence + cascade) is **unreachable in production.** `dispatchTap`'s `isRecurring` gate reads `behavior_config.scheduled.{interval_ms, rule_id, slots}`, but no production writer ever seeds those flat keys — `CreateItem.tsx:234` writes `pd-recurrence` (the RuleObj), which `regenBehaviorConfig` projects to `scheduled.recurrence` only. So `isRecurring` is always false in prod, recurring taps fall through to log-on-parent, and no occurrence is materialized. Tests pass because they hand-seed the keys (`tapDispatcher.test.ts:85`). Marked "S6.7 SHIPPED" in `data-model.md:496` — an overclaim. KNOWN-GAP marker landed in `tapDispatcher.ts` (commit `5afd3e6`).

**Migration path:** make the dispatcher derive `interval_ms` / `rule_id` / `slots` from `scheduled.recurrence` (the event-sourced RuleObj) at read time — inv-001-clean, stores nothing new — OR project the operational keys in `regenBehaviorConfig` (smaller change, stores derived state). Then **bundle Crack C**: add a `kind='regular'` default filter to `itemsDao.listItems` (occurrence clones would otherwise pollute Landing + 4 other `listItems` callers). Then correct the `data-model.md:496` "SHIPPED" line to "shipped-but-unwired." Add a production-path test (real `CreateItem` save → tap → assert an occurrence row exists) so green ≠ lying.

**Slotted:** forward-planned to **M1-S8.2** (Reminder UX) 2026-07-26 — see `docs/sessions/M1-S8.2-prep.md` Forward-plan notes. S8.1 fires reminders off the recurrence rule and needs no occurrence rows; per-slot reminders do. This entry stays as the detail pointer.

**Source:** foundation audit 2026-05-31 — `docs/sessions/conversation-m1-foundation-audit/findings.md` Cracks A + C. Owner aware; deferred consciously.

Pointers: `src/db/tapDispatcher.ts` (`isRecurring` gate + KNOWN-GAP marker); `src/db/behaviorConfigCache.ts` (`PD_TO_BEHAVIOR_KEY` — where a projection fix would extend); `src/screens/CreateItem.tsx:234` (pd-recurrence write); `src/db/materializationHandler.ts` (the unreached subsystem); `[[audit_regen_coverage]]` (adjacent regen-coverage audit); `docs/decisions/0019-occurrence-as-item.md` + `0023` (occurrence model — locked); backlog Tunable "tapDispatcher backfill window fraction" (moot until this wires).

---

### Sync tz-sensitive test assertions to local-TZ contract

**Trigger:** before M1-S8.1 sprint open (or any "all-green" jest baseline reset). Currently blocks `npx jest` from returning 412/412.

**Today:** 25 of 27 jest failures (M1-S7.6 baseline 385/412) are assertion drift after `ts-normalization-fix` (commits `d37e7f7`, `846846e`) landed `todayLocalMidnightISO()` + local-TZ calendar-day calc. Tests still assert UTC midnight (`2026-05-24T00:00:00.000Z`); production code now returns local-midnight-as-UTC-ISO (`2026-05-24T04:00:00.000Z` for EDT). Affected suites: `src/lib/__tests__/dates.test.ts`, `src/derivations/__tests__/{periodWindow, periodCount, attendancePct, goalProgressPct, goalMet, currentStreak}.test.ts`. Remaining 2 failures (`propertyDefsDao.createScoped`, `itemsDaoClone.atomicity`) are intermittent suite-pollution carried from S7 — separate issue.

**Migration path:** test-fixture sweep. For each failing assertion, recompute expected ISO using the same `todayLocalMidnightISO()` / `localDayStartIso()` helpers production code uses, OR mock the host TZ in test setup to UTC so the contract collapses (cleaner but changes the surface area we test). Sized: ~1 hour if mock-TZ path picked; ~3 hours if per-assertion rewrite. No production code changes; no schema impact.

Pointers: `docs/sessions/conversation-ts-normalization-fix/handoff.md` (permanent wrap that did NOT include this test sync); `src/lib/dates.ts` (helpers); commit `846846e` (last touch to the contract).

---

### Stack rework — flexible navigation

**Trigger:** any of these land in a sprint plan — deep linking, real slide transitions, shared headers across stacked screens, modal-as-stack semantics. Until then, current `Route[]` stack in `App.tsx` is sufficient for the 5-route graph.

**Today:** hand-rolled `Route[]` stack with `push` / `back` / `resetToRoot` + Android `BackHandler` in `App.tsx`. Mount-preservation pattern locked via CONTEXT.md §7 (2026-05-19, all routes mounted w/ `display: 'none'` for non-top — state-preservation requirement uncovered by S6.13 Phase 7.2 phone smoke). Works fine for today's 5-route graph (Dashboard, ItemDetail, ListDetail, EditItem, ManageNFCTags, RegisterTag).

**Migration path:** pick tech path at trigger-fire time. Candidates — extend custom stack by hand, adopt `@react-navigation/native`, adopt `expo-router`, or hybrid. [dec-0010](decisions/0010-route-stack-strategy.md) carries the tech-pick decision side (status:open until trigger fires); this entry carries the deliverable side. Flexibility need is CONFIRMED per user clarification 2026-05-20 (M1-S7 sprint-start stale-status sweep); specific tech is NOT pre-chosen.

Pointers: `docs/decisions/0010-route-stack-strategy.md` (companion ADR, status:open); `CONTEXT.md` §7 "App.tsx renders the entire route stack" convention; `App.tsx` (current implementation).

---

### Settings "Manage log fields" surface (flip-to-share + naming-conflict UX)

**Trigger:** M1-S6.15+ design swap slot picked for Settings, OR M2 if Settings slot deferred. Also fires if dogfood-week-1 surfaces flip-to-share friction.

**Today:** Xc shipped scoped pds (`locked_to_parent=1`) with NO flip UI. User-created custom fields are owner-only per dec-0025 Amendment 2026-05-19 (Xc scope tightening). `propertyDefsDao.createScoped` defaults `locked_to_parent=true`; the `(name, parent_item_id)` UNIQUE constraint allows owner-only fields w/ same name on different items but blocks shared-pool collisions when flip ships.

**Migration path:** New Settings → Log fields surface (likely lives under "Data" group in `GlobalSettings.tsx`). Lists all user-created pds (`parent_item_id IS NOT NULL`) grouped by parent item; per-row toggle for "share to pool" (flips `locked_to_parent` 1 → 0). Naming-conflict UX at flip time: block if a shared pd with same `name` exists (UNIQUE constraint would throw anyway; pre-check + user-facing alert). Carries dec-0025 deferred specifics (parent-item lifecycle on archive/delete; "similar field exists" suggestion).

Pointers: dec-0025 Amendment 2026-05-19 deferred specifics; conversation-xc-sprint-start running.md L45 (Parked); `src/db/propertyDefsDao.ts` `createScoped` + `listForItem`.

---

### Flow B add-field bottom-sheet — scroll behavior for overflowing chips

**Trigger:** Pre-shipped field chips + type chips in Flow B add-field bottom-sheet exceed sheet viewport height during builder implementation (depends on final chip count + sheet max-height).

**Today:** Flow B locked as canonical add-field picker for Build-a-Tracker (2026-05-18, `conversation-design-rework-plan`). Static mock in `docs/design/project/Build-a-Tracker.html` artboard "Add one field · bottom sheet" — chips render flat, no scroll affordance. Real implementation will surface the overflow when N exceeds viewport.

**Migration path:** Add scrollable inner container to bottom-sheet body. Pick at implementation time depending on final chip count: native scroll w/ sticky type-section header, or accordion-collapse pre-shipped chips below a "view all" disclosure. Pure UX polish, not blocking design freeze.

---

### Template-promotion clone dialog (use-template vs duplicate)

**Trigger:** When the clone action lands as a user-facing affordance (likely during M1-S6.5+ foundation phase or later — first time UI exposes "clone this item" or "use as template" controls).

**Today:** Clone modes are architectural per `dec-0016` Decision: `use-template` (clone fields all null → inherit from `origin_id`) and `duplicate` (copy origin's properties to clone, no propagation). No UI dialog yet; both modes write a `lifecycle:cloned` event w/ `payload.mode ∈ {use-template, duplicate}` per dec-0014 write-path invariant.

**Migration path:** Dialog with two choices at clone time. "Use as template" = inherit nulls from origin; subsequent origin edits propagate. "Duplicate" = independent copy. Wording, default selection, and dialog location (modal vs inline picker) all TBD. Writes the chosen mode into the `lifecycle:cloned` event payload.

Pointers: `docs/decisions/0016-item-lineage-architecture.md` Decision; `docs/decisions/0014-item-property-storage-architecture.md` write-path invariant; `user_inputs/FridayDeepDive.csv` 5.2.

---

### Event-log compaction strategy

**Trigger:** Sustained event-log volume exceeds 100k rows OR query latency on hot derivation views (`v_done`, `v_period_count`, `v_last_logged`) exceeds 200ms p95 on dev-client device.

**Today:** Row-per-field event log (post-Shape-E lock). Active-user load ~11k rows/year, ~2MB/year storage — bounded and SQLite-trivial. High-frequency trackers (sensor/steps/ambient) could push 100k+/year and surface query-latency issues before storage ones.

**Migration path:** Drop redundant superseded `field_set` events for `cardinality=per_item` properties older than N days while preserving the latest value in `item_properties` cache. Per-event properties keep full history (their values are the audit trail). Audit/replay still works against compacted log because compaction is rule-driven and reversible-in-spirit.

Pointers: `docs/sessions/conversation-snowflake-smoke-test-design/running.md` State block (volume math); `docs/decisions/0014-item-property-storage-architecture.md` post-Shape-E lock; CR2 + CR9 (don't pre-build until query proves it).

---

### Behavior-aware long-press menu

**Trigger:** When per-behavior detail surfaces become real (Goals in
M1-S7, or M2 dogfooding). Each behavior earns specific quick-actions.

**Today:** Long-press shows a generic 3-button popup —
`Log` / `Archive` / `Edit` (per [decision 0006](decisions/0006-detail-edit-architecture.md)) —
with a stub stats line (last-log timestamp + total count).

**Migration path:** Extend `QuickActionSheet` to take a behavior-keyed
action list. For lists: "Add nested item" / "Add parent item" /
"Mark all done." For `alertable`: "Add reminder" / "Snooze." For
`recurring_habit`: "Skip today" / "Backfill." Compose actions when
an item has multiple behaviors.

### Tile-flip animation on long-press

**Trigger:** When the dashboard moves from dense rows to actual
tiles (design's D3 mixed-board territory).

**Today:** Long-press opens a popup over the row. Acceptable for
dense rows where there's no card to flip; visually weak when tiles
land.

**Migration path:** Replace `QuickActionSheet` modal with a true
3D-rotated reveal of the back-side of the tile. Same content —
stats + actions.

### Full screen unification (ItemDetail + ListDetail)

**Trigger:** When per-behavior detail fragments are built and at
least two coexist.

**Today:** Layer-1 drill-through is two physical screens
(ItemDetail for non-lists, ListDetail for lists) per
[decision 0006](decisions/0006-detail-edit-architecture.md).
Edit lives on a separate Layer-2 EditItem screen.

**Migration path:** Collapse ItemDetail and ListDetail into one
screen with stacked behavior fragments — members fragment for
`list`, stats for `recurring_habit`, countdown for `scheduled`,
properties always. EditItem either becomes another fragment
(scroll-to-edit) or stays as a separate route depending on what
feels right at that point.

### Tracker modules — bundled view + per-log metadata + custom render

**Trigger:** When per-log metadata feature surfaces (e.g. severity, dose, mood
on a `loggable` log) OR when single-purpose tracker stories repeat (migraine,
bird-watching, period, mood). Likely M2+.

**What:** A "tracker module" = saved view + log-time metadata schema +
behavior-aware render. Lets one TilesApp install replace single-purpose
trackers (Migraine Buddy, eBird, Clue) without losing their domain-specific
UX. Module = template at creation, or post-hoc convention layered over a
filtered set — open question.

**Examples:**
- Migraine module: `loggable` items tagged `migraine` + severity 1-10 + suspected-trigger
  multi-select + rescue-med relation; render = timeline + correlation heatmap.
- Bird-watching module: `loggable` items tagged `bird` + species + location + photo;
  render = life-list + map.
- Period tracker: `loggable` tagged `period` + flow + symptoms; render = cycle calendar.

**Why this matters:** validation from competitive research — Notion's #1
self-built template category is habit/tracker setups, and users burn out on
the schema design. Single-purpose tracker apps (Migraine Buddy etc.) succeed
by shipping a domain-specific bundle. TilesApp's `loggable` + tags + views
already covers ~80%; modules add the missing per-log metadata + curated
render layer.

**Open:** does a module need a backend marker, or is it a UI/template
convention over existing primitives? Resolve when a second concrete tracker
story (after migraine) lands. **Update 2026-05-12 per Window B story-25 review:** lock landed — modules ARE templates per dec-0016 (no new backend marker primitive); install = `lifecycle:cloned` event w/ `payload.mode=use-template`. Stock-vs-user-template distinction (label trick vs `items.source` col) parked here pending M2 catalog UI work.

**Module install seeds per-event property_defs (M2 cross-link).** Per Window B story-25 + Window A stories 12 (meal-planning) + 13 (grocery-shopper) reviews: module install path needs to seed per-event `pd-*` property_defs (e.g. migraine module installs `pd-severity` / `pd-aura` / `pd-trigger` / `pd-dose` / `pd-mood`; shopping module installs `pd-purchase_kind` / `pd-quantity`). Reuse-by-name resolution at install time (dec-0014 B′ promotion flow). M1 ships hand-configured presets (migraine via story 10 manual setup); module catalog UX is M2+.

**Related:** user feedback "I currently fake severity in Todoist by counting
multiple logs in one day" (2026-05-04) — confirms per-log metadata is the
real gap, not the bundling.

### Custom views — filter + display config UI

**Trigger:** Hand-curated lists feel limiting (need rule-driven
membership), or "show me only X" patterns repeat enough to be worth
saving. Likely M2.

**Today:** No views UI. Schema in place — `views` table with recursive
`filter_config` tree (`CONTEXT.md` §4) and `display_context` on
`label_types`. Dashboard hides Done + archived by default per
[decision 0005](decisions/0005-hide-done-and-archived-from-dashboard.md);
that's hardcoded, not a saved view.

**Migration path (start small).** Ship a simple filter strip first —
chips at the top of the dashboard for Priority / Status / Tags that
compile into ad-hoc `filter_config` queries. Then "save this filter
as a view" once the user wants one to stick. Defer the full
filter-tree editor (AND/OR groups, multi-condition) until dogfood
pressure asks for it. Display customization (group_by, sort, density,
visible fields) is a separate later step.

**Scope-creep risk:** Custom views can grow into a near-unlimited
customization surface. Ship the simplest filter-strip first; resist
the editor until dogfood demands it.

### `audit_log` table

**Trigger:** First time you wonder "why is this item's recurrence set
to 14 days?" Until then, don't build it.

**Notes:** Domain events (`action_logs`) and system events (`audit_log`)
are different streams (CONTEXT.md §4 — "Audit / system events").

### Threading `source_list_id` from every surface

**Trigger:** As surfaces evolve. Backfill from each surface so the
analytics question "where do I tap from?" is answerable.

**Today:** `action_logs.source_list_id` is set from inside `ListDetail`
only. NFC scans, dashboard taps, and item-detail taps leave it null.

### Display-config waterfall

**Trigger:** Same session that adds a UI to set step #1 or #2. Building
the resolver before that produces a function whose only job is to
delegate to step #3, which is what `ItemRow` already does today.

**Today:** CONTEXT.md §3 #7 + §4 spell out the four-layer resolution
(`item_memberships.display_config` → parent's `behavior_config.list` →
child's `behavior_config` → behavior-type defaults). M1-S5 ships only
step #3.

### Item archive/unarchive UI

**Trigger:** When user wants to retire a tracked item without losing log
history. Lands wherever item-management UI thickens — likely M2
dogfooding.

**Today:** `itemsDao.archiveItem` / `unarchiveItem` exist and are
honored everywhere (Dashboard list, list-detail join, NFC scan archived
branch). No screen surfaces them yet.

### Native OS-level widgets

**Trigger:** After M1 dogfood week ends and the in-app widget-preview
submenu (S10) has produced concrete signal on what a widget should
*do*. Likely an early-M2 sprint.

**Today:** No native widgets. S10 ships in-app widget previews —
compact saved views rendered inside a "Widgets" submenu — to dogfood
widget content and interaction without solving the OS integration.
Pairs with Android split-screen / Samsung pop-up view for "fake widget
on home screen" feel during dogfooding.

**Why deferred:** Native Android widgets (RemoteViews / Glance) are
substantial work — strain managed Expo workflow, need separate data
access patterns (widget process can't easily share SQLite with app),
and require config plugins or partial ejection. NS-2 (Earn complexity)
says don't pay that cost until the in-app preview proves the UX.

**Signal to watch during dogfood:**
- Which previews you actually open repeatedly.
- Whether tap targets feel right at widget dimensions.
- What data you wish was glanceable without opening the app — a
  primary motivation for building this app at all.

**Migration path:** TBD. Open questions include data sharing
(content provider? shared file? re-query SQLite on widget refresh?),
update cadence, tap-to-log routing back into the app, and how many
widget sizes/templates to ship.

### Sharing / permissions model — M2 family-mode

**Trigger:** When multi-user / family-mode design begins (M2+).

**Today:** Single-user, local-first. No sharing primitive needed in M1.

**Why TilesApp inherits the easy version:** every item is a row in `items` with a uniform
shape. One permission primitive (e.g. `owner_user_id` + `visibility` enum, or generic
`item_acl(item_id, user_id, role)` table) applies to every type uniformly — chore, routine,
event, list, note, tag. Competitors fail because they bolted sharing onto type-specific
schemas (calendar perms, list perms, chore perms — 6 bespoke surfaces, none compose).

**Aggregate competitor failure modes (from M1 competitive research):**
- All-or-nothing sharing (Cozi, Skylight, Hearth, Keep, Apple Reminders, Things)
- Anyone-can-delete-anything (no audit, no role separation)
- Co-parent / in-laws / babysitter use cases unsupported
- Per-item privacy in a shared list (parent's medical in family list) impossible

**Structural advantages TilesApp gets free:**
- Audit trail from `action_logs.actor_user_id` — event-sourced, NS-4. Competitors can't
  bolt this on.
- Uniform ACL applies across behaviors (NS-1 reusable).
- Visibility default at creation, override per item.
- View-only role solves babysitter / in-laws / co-parents use case in one model.

**Open questions for M2 design:**
- Visibility model: enum (private/shared-r/shared-w/public) vs. ACL table?
- Default for items created inside shared list — private or shared?
- Per-field visibility (e.g. notes private, count shared)? Probably no — over-design.
- View-only on lists vs items — granularity TBD.
- Per-tag permissions — grant access by tag rather than item-by-item?

**Not in M1.** Just don't ship anything in M1 that would close off these design moves.

### Notification quiet hours

**Trigger:** M2 (dogfooding). Phase 1 may not need them.

**Today:** `alertable` config has `quiet_start` / `quiet_end`
placeholders.

---

### People primitive — `people` table + role-based item association

**Status (2026-05-17, S6.9 wrap):** M1-S6.9 identity-only landed. `people` + `item_people` tables shipped via migration_013 w/ 6-role CHECK enum on 2 axes (permission `{owner, editor, logger, viewer}` + semantic `{subject, actor}`); `person-self` seed in place. DAOs `peopleDao` + `itemPeopleDao` shipped. **M2 remainder (entry stays here):** permissions enforcement (role rows = capability declarations only in M1), people management UI, smart-default UX (assigning permission-axis role suggests semantic-axis), backfill from US-010/US-011 label-string workarounds (M1 ships zero workaround data so no backfill needed), auto-promote/link person to app-user when user_id set (post-auth). Full lock + M1/M2 boundary in [dec-0022](decisions/0022-people-primitive.md).

**Trigger (M2 remainder):** When multi-user / family-mode work begins, OR when a Tracker/Habit UI surface in S6.10+ demands first-class subject/actor display (then promote the UX increment into a sprint rather than reopening this entry).

**Today:** Identity primitive shipped; no UI consumer yet. M2 surface lifts off existing data layer.

Pointers: [dec-0022](decisions/0022-people-primitive.md) (full ADR); `docs/sessions/conversation-data-model-rebuild/running.md` ## Drafts (original shape walk); `docs/brainstorm-queue.md` "Person / role assignment" (`promoted-to-dec-0022`).

---

### Interruption Event primitive — unify pause / EXDATE / excused

**Trigger:** When pause/resume + recurrence-exception UX surfaces are built (M2 — pause workflow + advanced calendar). dec-0012 (pause-resume primitive shape) re-opens against this primitive at that point.

**Today:** No unified primitive. Pause is hinted as a `lifecycle:pause_start` / `pause_end` event pair on the item itself (per dec-0014 vocab); EXDATE-style exceptions to recurrence rules sit in `pd-recurrence` config; excused-miss flagging on a single occurrence has no surfaced storage shape yet. Each path is a distinct mechanism for "this occurrence/window doesn't count."

**Migration path:** New convention — Interruption Event is a Calendar Event item (`behaviors: ['scheduled']` w/ single occurrence or date range) carrying additional config: `pd-pause_scope` (per_item, json — `{item_ids[] | tag_id | global}` to define what it pauses), optional `is_system` flag (system-seeded interruptions like holidays — distinguished from user-created vacations). Two creation paths: (a) top-down "I'm on vacation Jan 1-10" picker creates the interruption + auto-scopes affected items; (b) ad-hoc bottom-up "skip this occurrence" promotes a single occurrence to an interruption event row when scope > a single date. One storage shape across pause + EXDATE + excused-miss. Compatible w/ dec-0018 (notification triggers) — alerts gate on `alertable` AND no overlapping interruption-event scope.

Pointers: `docs/sessions/conversation-type-behavior-from-stories/review-windowA.md` story 15; `docs/decisions/0012-pause-resume-primitive-shape.md`; `docs/decisions/0018-notification-trigger-architecture.md`; `docs/sessions/conversation-type-behavior-from-stories/synthesis-prep.md` resolution log §D8.

---

### Configurable excused-reason categories (vacation / sick / weather / other)

**Trigger:** When dogfood usage of "Excused" skip shows reason-clustering pattern (≥3 distinct user-named excuses recur in notes/conversation) OR M2 ramp.

**Today:** S7 shipped `pd-skip_reason` as flat enum w/ two values `'wont_do' | 'excused'`. `'excused'` carries no sub-category. `currentStreak` branches on `skip_reason × goal.excused_mode_enabled`; sub-category would be display-only (calendar tooltip, breakdown stats), no streak-semantic effect. Seeded via mig_019.

**Migration path:** Either extend `pd-skip_reason` `allowed_values` array (string set: `'wont_do' | 'excused_vacation' | 'excused_sick' | 'excused_weather' | 'excused_other'`) OR introduce paired `pd-skip_category` (text, optional, only meaningful when `skip_reason='excused'`). Picker UX in QuickActionSheet "Excused" path: 4-button row OR text fill-in. `GoalsCalendar` tooltip + breakdown stats surface the category. Streak math untouched — category is pure metadata under `excused`.

Pointers: `docs/decisions/0013-derivations-registry.md` Amendment 2026-05-20 §Q4 ("Polish backlogged — configurable reason categories"); `docs/sessions/M1-S7-prep.md` §Won't do; `docs/design/handoff-drafts/s7-sprint-summary.html` §C deviations; `migrations/sqlite/migration_019_goals_skip_reason.sql` (current `pd-skip_reason` shape).

---

## Edge cases to watch

### Seed migrations adding rows to common tables break global-state test assertions

**Trigger:** A new migration seeds rows into `items` / `objects` / `object_settings` / `property_defs` / etc. and pre-existing test files that did `SELECT COUNT(*) FROM <table>` against a `freshMigratedDb()` start failing because they assumed the table was empty post-migration.

**Symptom:** Tests that test cascade FK behavior, DAO list-all, or row-count invariants on common tables fail w/ "Expected: N, Received: N + seed_row_count" after any new seed migration ships.

**Suspected cause:** Pre-S6.10 tests asserted global state (`COUNT(*) FROM object_settings`) instead of scoped state (`COUNT(*) FROM object_settings WHERE id = 'os-1'` or `WHERE item_id IN (...)`). Worked while seed migrations only seeded `property_defs` rows. mig_016 (Practice Organizer dogfood seed) added 10 `object_settings` rows + 8 `items` rows + 1 `objects` row, breaking 5 test suites at S6.10 sprint-start.

**Workaround / re-open path:** Scope every test assertion to the test's own data — by primary key (`WHERE id = 'os-1'`), by user_id (test fixtures use `'u-1'`, mig_016 uses `'local-user'`), or by entity prefix (`WHERE item_id LIKE 'it-test-%'`). Fixed during S6.10 T8 for: `migration_012.test.ts`, `objectsDao.test.ts`, `objectSettingsDao.test.ts`, `itemsDaoClone.test.ts`, `migrationRoundTrip.test.ts`. Future seed migrations should review existing test assertions before shipping.

### Item-detail composition-predicate confusion (overlapping behaviors)

**Trigger:** Dogfood signal that "what tiles / menu options surface on item-detail" is hard to predict or teach. Symptoms to recognize:
- User asks "why is this option here?" or "where did X go?" after adding a behavior or pd.
- Item w/ 3+ behaviors shows tile set that surprises designer / user.
- Overlapping predicates fire ambiguously (Past Logs surfaces for both `per-log-fields` AND `completable` per `docs/design/handoff-drafts/02-item-detail-tiles.md:46`; Count for both `countable` AND `per-log-fields` w/ number field).
- Note + `pd-checklist` indistinguishable from To-Do — user can't tell what kind they're looking at.

**Symptom:** Predicate-driven composition (no per-kind catalog) makes kind-feel emergent rather than declared. Adding `pd-checklist` to a Note silently morphs it; no surface label says "this is still a Note." Resolution logic accretes branches in tile predicates as catalog grows.

**Suspected cause:** B verdict on `notes-as-behavior` (2026-05-16 sidebar debate, Judge verdict cited in `docs/brainstorm-queue.md` "Notes as behavior — primitive vs property" entry) — composition-predicate model assumed adequate, no explicit `kind→options` catalog. May leak as M1 surfaces accrete.

**Workaround / re-open path:** If symptom surfaces, re-walk the notes-as-behavior brainstorm AND broader "kind catalog vs predicate composition" question. Candidate fixes: extend `pd-intent` values + per-value config blob; static code-side `KIND_OPTIONS` catalog; resurrect per-kind behavior rows (notes / event / etc.). Cite Judge "strongest losing arg" — accretion-base asymmetry — as the standing pressure point.

### Race on push→pop transitions

**Trigger:** If the symptom recurs — grab the actual stack trace.

**Symptom:** During M1-S4.5 testing, a one-time error appeared after
navigating ManageNFCTags → "+ New" → RegisterTag → back. Did not
reproduce.

**Suspected cause:** A pending DB fetch in ManageNFCTags resolving on
a stale closure during the unmount/remount cycle. The `cancelled` flag
in the `useEffect` should prevent state updates, so the visible error is
unexpected.

### Expo `intentFilters` shorthand for non-`android.intent.*` actions

**Trigger:** When Expo SDK ships a fix, or when a second non-standard
intent filter is needed (extend the plugin, don't fight `intentFilters`).

**Symptom:** Setting `{action: "android.nfc.action.TAG_DISCOVERED"}`
in `app.json` produces a registered action of
`android.intent.action.android.nfc.action.TAG_DISCOVERED` (verified via
`adb shell dumpsys package <pkg>`) — Expo prepends the
`android.intent.action.` prefix unconditionally.

**Workaround in tree:** custom config plugin
`plugins/withNfcIntentFilter.js` writes the manifest XML directly.

### Scan-while-RegisterTag conflict prompt doesn't re-fire on identical re-scan

**Trigger:** Will be fixed with the multi-binding redesign (form shape
changes anyway).

**Symptom:** If user cancels the "Tag already registered" prompt and
immediately re-scans the same tag, RegisterTag's `prefilledUid`
`useEffect` skips (string equality on prop). Workaround today: scan a
different tag, or back out and re-enter Manage NFC.

### Post-EAS-build APK install can wipe user data

**Trigger:** Worth a one-time dialog before EAS-build install, or accept
the risk and document.

**Symptom:** Same package name should default Android to "Update"
(preserves SQLite); occasionally Android offers "Install" (wipes data).
No in-app warning today.

---

## Tunables

### 5s same-UID scan dedup window

**Setting:** `SCAN_DEDUP_WINDOW_MS` in `App.tsx`. Currently 5000ms with
confirm-on-conflict (per M1-S6 user spec, "we can watch in testing").

**Trigger:** Reassess after a week of dogfooding. Too short = nuisance
prompts on slow re-taps; too long = duplicate-log risk feels real.

### tapDispatcher backfill window fraction (`WINDOW_FRACTION = 0.03`)

**Setting:** `WINDOW_FRACTION` constant in `src/db/tapDispatcher.ts`.
Currently `0.03` (±3% of recurrence interval). For a daily interval this
is ±43.2 min; for an hourly interval ±1.8 min.

**Trigger:** Dogfood signal — if user reports tapping their "vitamin 7am"
at 8:30am consistently maps to *tomorrow's* slot instead of today's
(too narrow), OR user reports a tap on an unrelated item near the slot
collides with the current slot (too wide). Per-item tuning may emerge as
a `pd-backfill_window` per_item pd; M1 single global default is the
floor that works for the canonical "vitamin at fixed daily time" case.

