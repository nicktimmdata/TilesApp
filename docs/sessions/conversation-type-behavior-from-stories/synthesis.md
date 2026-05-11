# Cross-window synthesis (Windows A + C + D)

Parent: `docs/sessions/conversation-type-behavior-from-stories.md` (`## Drafts` matrix has all 26 walked rows).
Author: Window B reclaimed as cross-window peer-review.
Date: 2026-05-07.

Purpose: cross-check each window's findings against the others. Catch convergent signals (strong), single-source claims (weaker), conflicts, and refactor scope. Feeds M1-S6.5 implementation order.

---

## 1. Convergent signals (≥2 windows or ≥2 stories — high-confidence primitives)

| Primitive / cluster | Source | Confidence | S6.5 disposition |
|---|---|---|---|
| **`action_logs.event_type` column** | A (story 13: purchase/usage), D (story 15: pause_start/pause_end) | 2 windows independently | **Add to schema**. Enum or text: {log, purchase, usage, pause_start, pause_end, …}. |
| **Cluster D — per-log metadata primitive** | A (story 10: severity/aura/dose/mood; story 13: quantity), C (story 25 modules; story 26 foundational) | 4 stories, 2 windows | **Add primitive**. Lean: `behavior_config.log_fields[]` + `action_logs.fields` JSON (per Critical Rule 10). Promote to typed table only if query patterns demand. |
| **`scheduled` config grammar enrichment** | D internal (stories 14, 15, 17, 18 all extend `scheduled.config`) | 4 stories within D — convergent within window | **One coordinated config-shape PR.** No new behavior; `scheduled` absorbs all extensions. |
| **`date-bounded` and `count-bounded` as separate composable behaviors** | C (stories 20, 21, 22 — 22 explicitly composes) | 3 stories within C | **Add 2 new behaviors.** Resolves parent deepdive's Cluster A open question — answer is "separate behaviors, not flags on `completable`". |
| **Auto-archive on completion** | C (stories 20, 21, 22, 24) | 4 stories within C | **New cross-cutting derivation/lifecycle rule.** Triggered when `completable` + (any bound met OR all children done). |
| **Per-instance override primitive (RECURRENCE-ID parallel)** | D (stories 17 + 19 explicitly share) | 2 stories within D | **One storage shape, two consumers.** Schema: `(item_id, occurrence_date, override_payload)` table or JSON list. |

---

## 2. Single-source claims (verify before committing to S6.5 scope)

| Primitive | Source | Status |
|---|---|---|
| `action_logs.event_at` separated from `created_at` | D (story 16) | **Logically required if backfill exists.** Refactor risk: every existing derivation that uses `created_at` for "when did it happen" semantics. Confirm scope before migration. |
| `action_logs.is_backfilled` flag | D (story 16) | Necessary if backfill UI ships. Trivial schema add. |
| `action_logs.quantity` | A (story 13) | Tied to `stockable` (M2+). Defer unless meal-plan / par-list lands earlier. |
| `action_logs.list_id` | A (stories 3, 7) | Captures log context for analytics; nice-to-have, not blocking. Defer unless analytics-by-list is in M1 scope. |
| `stockable` behavior | A (story 13) | Flagged "may collapse to loggable config." Defer to M2+ shopping-mode work. |
| `assignable` (people primitive) | A (story 11) | M2+. |
| 5-state history-strip render | D (story 15) | UI-side; tied to pause primitive. Ships when pause does. |
| Series-split mechanism | D (story 19) | Open: item-clone-with-end-date vs versioned `behavior_config`. **Decision needed** before S6.5. |

---

## 3. Conflicts and divergences between windows

### 3a. Parent deepdive open question — RESOLVED by Window C
> *"Bound-completion (date / count / either) — config on `completable` (lean) vs new behaviors? (Cluster A from parent deepdive)"*

**Resolved:** Window C stories 20, 21, 22 all model these as **separate composable behaviors**. Story 22 explicitly composes both date- and count-bounded. → **Update `## State` open-questions list to mark this resolved.**

### 3b. `stockable` (A) vs `count-bounded` (C) — overlap concern
- `stockable` (A, story 13): par level + current count derived from purchase − usage. Open-ended; no completion.
- `count-bounded` (C, story 21): target count + progress; auto-archives at target.

**Verdict: NOT the same primitive.** Different semantics (running stock vs goal-progress). No collapse. `stockable` defers to M2+; `count-bounded` ships in S6.5.

### 3c. List-as-template (A, story 9) vs List-as-parent (C, story 23) — two list use-cases
- A's Friday-logoff list: ages out (deadline), reusable as template post-age-out.
- C's lifetime-tracker list: long-lived, accumulates child courses, derives aggregate header.

Both are `list` behavior, different lifecycles. **Question:** does `list` need a config flag (`reusable_template`, `aggregating`) or does it stay as a single behavior with derivation differences? **Lean: stay single, derivations vary by content.** Confirm during S6.5.

### 3d. Recurring slot (A, story 12 meal-plan) vs multi-slot recurrence (D, story 17) — naming clash
- A's "recurring slot": slot itself has recurrence; item assignment varies week-to-week (different meals same slot).
- D's "multi-slot": one item with multiple slots per recurrence cycle (brush teeth 7am + 9pm, same item).

**Different concepts.** Risk of confusion in code/docs. Suggest: rename A's "recurring slot" → "slot-as-item" or "slot-scheduled-position" before meal-plan work begins (M2+). Window D's terminology stays.

### 3e. `scheduled.config` weight check
- Window A's usage (stories 9, 10, 11): light — just `recurrence` (weekday list).
- Window D's expansion: heavy — `allow_early_completion`, `slots[]`, `recurrence_rule` (RRULE), `recurrence_exceptions`.

**Not a conflict.** But UX risk: schedule editor must keep simple cases (story 11 weekly recurrence) feeling simple while supporting complex cases (story 17 multi-slot weekday-keyed). Editor design = M1-S6.5 work.

---

## 4. Cluster D consolidated requirements (across all stories)

Per-log field types needed (from stories 10, 13, 25, 26):
- **scale** (1-N rating) — severity, mood
- **number** (free numeric) — dose mg, quantity
- **tag** (single or multi from controlled set) — aura, suspected triggers
- **text** (free-form note) — already exists as `action_logs.note`

Per-item field definition shape (story 26):
```
{ name: string, type: 'scale' | 'number' | 'tag' | 'text', config: {...} }
```

Storage decision (open):
- **JSON in `behavior_config.log_fields[]`** (Critical Rule 10 lean) — start here.
- New `field_definitions` table — promote later if charts/queries demand it.

Per-log values: `action_logs.fields` JSON column.

---

## 5. Cross-cutting refactor scope (don't miss)

If `action_logs.event_at` lands (story 16), **all** existing derivations from Window A's stories 3, 4, 10 must switch from `created_at` → `event_at`:
- `last-logged-at` (every loggable item's row label)
- `streak` (story 10 daily preventative; any habit's streak)
- `count` / `current_period_progress`

**Migration plan:** populate `event_at = created_at` for existing rows; require explicit `event_at` on new rows; then refactor derivations as one PR.

---

## 6. Open questions remaining (post-walk)

| # | Question | Source | Suggested resolver |
|---|---|---|---|
| 1 | Final placement: `ui-map.md` section vs new `docs/design/item-types.md`? | Parent State | Decide during M1-S6.5-prep. Lean: new file (cleaner). |
| 2 | `countable` survives standalone or collapses to `loggable` config? | Parent State | Walk didn't surface independent need. **Lean: collapse.** Confirm in S6.5. |
| 3 | Reminder taxonomy — standalone type or sub-feature? | Parent State | No story explicitly required reminder-as-creation-entry. **Lean: sub-feature of `alertable`.** |
| 4 | Pause primitive — `action_logs` event-type vs `items` field? | D story 15 | **Lean: event-type rows** (per Critical Rule 4 event-sourcing). Confirm in S6.5. |
| 5 | Series-split mechanism — item-clone-with-end-date vs versioned config? | D story 19 | Decision doc needed; route via `/pm-decision-explore`. |
| 6 | `list` reusable-template vs aggregating-parent — single behavior or config flag? | A 9 + C 23 | **Lean: single behavior, derivation varies.** Confirm in S6.5. |
| 7 | Refuse-vs-warn UX for blocked early-completion taps | D story 14 | UX call. |
| 8 | Off-cycle days vs excused vs skipped — 3 history-strip states or 1 primitive? | D 15, 18, 19 | **Lean: 2 — recurrence rule output (off-cycle) vs override layer (excused/skipped/paused).** |
| 9 | Multi-day backfill UI (week grid) — M1 or post-M1? | D story 16 | Single-day in M1; multi-day post-M1. |
| 10 | Project module brainstorm | C story 24 | Queue `/pm-brainstorm-explore`. |
| 11 | Auto-extension rule for date-bounded courses (strict 1:1 vs user-confirmed vs fixed)? | C story 20 | UX call; lean strict 1:1 default, user-confirmed via setting. |

---

## 7. S6.5 implementation order recommendation

Phased to minimize churn — schema first, then behaviors, then config grammar, then primitives.

**Phase 1 — `action_logs` schema migration (foundational; blocks 5 other primitives):**
- Add `event_at` (NOT NULL, default = `created_at` for existing rows).
- Add `is_backfilled` (BOOLEAN, default false).
- Add `event_type` (TEXT, default 'log'; enum-validated).
- Refactor `last_logged_at`, `streak`, `current_period_progress` derivations to use `event_at`.
- (Defer `quantity`, `list_id` unless meal-plan / analytics scope expands.)

**Phase 2 — Behavior anchors finalize (Cluster A resolution):**
- Add `date-bounded` behavior + config schema.
- Add `count-bounded` behavior + config schema.
- Lock decision 0013 (derivations registry).
- Update `behavior_types` seed migration.

**Phase 3 — `scheduled` config grammar extensions (no new behaviors, all on existing):**
- `allow_early_completion` flag.
- Recurrence rule grammar (every-N-days, monthly-nth-weekday).
- Multi-slot schedule grammar.
- EXDATE exceptions.
- Schedule editor UI (carries quality-of-life test for keeping simple cases simple).

**Phase 4 — Per-instance override primitive (heavy):**
- Override storage `(item_id, occurrence_date, override_payload)`.
- Skip-list integration.
- Series-split mechanism (after question 5 resolved).

**Phase 5 — Cluster D primitive:**
- Per-item `behavior_config.log_fields[]` definitions.
- `action_logs.fields` JSON for per-log values.
- Log-form expansion UI (arm-tap → form).

**Phase 6 — Auto-archive on completion:**
- New derivation/lifecycle rule: `completable` + bound-met OR all-children-done → auto-archive.

**Deferred to M2+:** `assignable`, `stockable`, meal-plan ingredient primitive, slot-as-item rename, list-as-template config, project-module brainstorm output, NFC scan-time module dispatch, multi-day backfill UI, custom-render module surfaces, kiosk mode, people primitive.

---

## 8. Validation against parent-deepdive anchors

| Anchor | Walk outcome |
|---|---|
| 3 backend behaviors: `loggable`, `scheduled`, `completable` | **Confirmed.** Plus 2 new from Cluster A (`date-bounded`, `count-bounded`). 5 total backend behaviors for S6.5. |
| Supporting: `list`, `alertable`, `countable` | `list` confirmed (heavy use). `alertable` minor use (stories 10, M1-S8). `countable` — walk did not surface independent need; **lean collapse to `loggable` config**. |
| "Type" derived from `behaviors[]` + config | Confirmed — no story required a stored type column. |
| 5 user-types: +Note · +To-Do · +Event · +Tracked Item · +Habit | **Confirmed sufficient for 26 walked stories.** Reminder = sub-feature. |
| `done` = derived | Confirmed — story 22 added `met_early` vs `missed_at_deadline` resolution distinction; derivation registry needs both states. |

---

## 9. Recommended next steps

1. **Update parent `## State`** — mark Cluster A open question RESOLVED; add this synthesis doc as cross-window output.
2. **Update [docs/sessions/M1-S6.5-prep.md](M1-S6.5-prep.md)** — pull Phase 1-6 into sprint scope; question list (§6) becomes prep-doc open items.
3. **Route question 5 (series-split)** via `/pm-decision-explore` — material decision needed before Phase 4.
4. **Queue project-module brainstorm** (question 10) via `/pm-brainstorm-add`.
5. **`/pm-conversation-wrap`** this conversation when synthesis lands in S6.5-prep — work artifact done.

Synthesis doc retention: keep until S6.5 absorbs Phases 1-6 into prep doc, then archive or delete.
