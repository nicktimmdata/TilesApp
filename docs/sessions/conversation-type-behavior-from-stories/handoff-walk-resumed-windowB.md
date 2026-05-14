# Window B per-story review handoff (2026-05-12)

Companion to `handoff-walk-resumed.md` (the original parallel-walk briefing). This doc captures Window B's per-story review work for stories 19-26 done 2026-05-12. Window A (stories 11-18) review still pending — a separate parallel session.

**Conversation not wrapped** — broader thread continues until both windows reviewed + walk-end synthesis + canonical doc rewrites done. This is a sub-window pickup point, not a full conversation close.

---

## What this session did

Per-story 1-by-1 review of `walk-resumed-windowB.md` (8 stories: 19, 20, 21, 22, 23, 24, 25, 26). Each story locked or routed; cross-cutting amendments propagated as they surfaced.

---

## Per-story tally (final, post-review)

| Story | Pre-walk tag (handoff line 31) | Post-review tag | Net new for S6.5 |
|---|---|---|---|
| 19. Editing one instance vs whole series | OPEN | **NEW PROPERTY** | 3 per_event override property_defs (`pd-occurrence_actioned_at`, `pd-occurrence_skip`, `pd-occurrence_note`). Series-split = dec-0016 lineage. **NOTE (2026-05-13):** earlier dec-0014 Amendment claimed `pd-occurrence_skip` dropped + skip → `lifecycle:occurrence_skipped`. Retracted — Window B's 3-pd lock restored. Per-occurrence exceptions primitive (skip + time-shift + note unified) reopened as brainstorm-queue entry "Occurrence-level scheduling exceptions". |
| 20. Date-bounded course | Catalog confirms | **NEW BEHAVIOR + NEW PROPERTY** | `date-bounded` behavior; `pd-auto_extension_rule` property_def. |
| 21. Count-bounded goal | Catalog confirms | **NEW BEHAVIOR** | `count-bounded` behavior only. |
| 22. Time-and-count goal | NONE | **NONE** | Pure composition of 20+21. |
| 23. Lifetime aggregate | NONE | **NONE** | Lineage variant canonical (dec-0016). |
| 24. Organizing a project | NONE | **OPEN-routed** | S6.5 `behavior_types[list]` seed BLOCKED on brainstorm. |
| 25. Installing a tracker module | NONE | **NONE** | Module = template extension (dec-0016 reuse). |
| 26. Capturing details when I log | NONE | **NONE** | Validates `per-log-fields` behavior. |

---

## Cross-cutting locks established 2026-05-12

These propagate beyond the individual story rows. All landed in `running.md` `## State` cross-cutting locks block.

1. **`pd-bound` DROPPED entirely** (story-22 review). Presence of `date-bounded` / `count-bounded` in `behaviors[]` is canonical signal per NS-4. Migration 008 seed list loses `pd-bound` row. Cross-cutting amendment back to stories 20 + 21 walk doc.

2. **Auto-archive collapses to view semantics** (story-20 review, amends State lock #6). `done` derivation (already in dec-0013 first-citizens) flips when `complete OR windowClosed OR targetReached` — dashboard filter `WHERE NOT done` hides the item. No `lifecycle:archived` event fires automatically on bound-met or completion. Manual archive (user-driven) IS still a `lifecycle:archived` event — captures user intent. Applies to all Cluster A behaviors + `completable`. Drops cross-cutting "auto-archive cluster" lifecycle rule.

3. **Per-item UI state convention = `pd-ui-*` property_def family** (story-23 review, State lock #8b). When UI prefs need to persist per-item (aggregate-window, sort order, expanded panels, chart type, custom header copy), store as property_defs w/ `pd-ui-` name prefix, `cardinality=per_item`. Same write/read/lineage path as domain properties. Default = in-memory React; promote to `pd-ui-*` only when persistence needed. **Line added to `CONTEXT.md` §7 Implementation conventions.**

4. **S6.5 `behavior_types[list]` seed BLOCKED on brainstorm** (story-24 review, State lock #8a). User reframed `pd-deadline_propagation` as one instance of broader "parent List default → child item inherit/override" question. Routed to existing brainstorm entry "List behavior — full management surface" (`docs/brainstorm-queue.md`) which was extended 2026-05-12 w/ 3 surgical additions: surface map item 11 (Project-as-module shape), 2 new prompts (override-handling resolution rule, `pd-deadline_propagation` shape), M1 implication hardened to "MUST consume" + S6.5 hard-block. Run `/pm-brainstorm-explore "list-behavior-full-management"` before locking.

5. **Module storage = template extension** (story-25 review, State lock #8c). Modules ARE templates per dec-0016. Stock module = `items` row w/ `is_template=true`, behaviors[] filled, per-event `pd-*` property_defs seeded; install = clone w/ `lifecycle:cloned mode=use-template`. No new tables. Custom fields = `pd-*` property_defs (already canonical). Behavior preferences = `behavior_config` JSON (already canonical). Same shape applies to Project-as-module (story 24 brainstorm thread). Stock-vs-user-template distinction (label trick vs `items.source` col) parked to M2.

6. **`pd-deadline_propagation` lock attempt BLOCKED** (story-24 review). Routed to brainstorm above.

---

## New artifacts created 2026-05-12

- **`docs/decisions/0018-notification-trigger-architecture.md`** — NEW DECISION, `status: open`. Blocks M1-S8 lock. Sprint: M1-S8. Revisit_at: pre-M1-S8. NS tags: [1,2,3,4]. Recommended direction: A (3 trigger types unified on `alertable`; pending → new `notifications` table; past → `action_logs` lifecycle events; action linkage = `target_occurrence_id`; new `pd-follow_up_offset` property_def for event-relative triggers). `docs/decisions/README.md` index updated.
- **`docs/user-stories.md`** — NEW story "Follow-up data on a logged event" added between "Capturing details when I log" and "Child stats tracking." 3 paths captured (auto-prompted push, manual late-entry from history, in-notification quick entry). 4 gaps flagged.
- **`docs/sessions/conversation-workflow-refinements/running.md`** (renamed 2026-05-12 from `conversation-user-story-format-adr-style`) — NEW side-quest conversation, scope broadened post-creation. Parent linkage in `type-behavior-from-stories/running.md` Children list. Umbrella for three workflow refinements: (1) user-stories.md → ADR-style per-file format; (2) workflow rules → hooks; (3) invariant gate for proposals. **Paused — not actively worked.**
- **`CONTEXT.md` §7** — `pd-ui-*` per-item UI state convention line added (see lock #3 above).
- **`docs/brainstorm-queue.md`** — "List behavior — full management surface" entry extended (see lock #4 above).

---

## Files touched (Window B session, 2026-05-12)

- `docs/sessions/conversation-type-behavior-from-stories/walk-resumed-windowB.md` — every story 19-26 row updated w/ per-story locks, rationale, and ~~strikethroughs~~ on resolved Open Qs.
- `docs/sessions/conversation-type-behavior-from-stories/running.md` — matrix rows 19-26 rewritten; State block locks #1 amended (`pd-bound` drop), #6 amended (auto-archive view semantics), #8a / #8b / #8c added (3 new cross-cutting locks); Children list reshaped to bulleted form w/ side quest entry.
- `CONTEXT.md` — new `pd-ui-*` convention line in §7 Implementation conventions.
- `docs/brainstorm-queue.md` — 3 surgical additions to "List behavior — full management surface" entry.
- `docs/decisions/0018-notification-trigger-architecture.md` — NEW FILE.
- `docs/decisions/README.md` — index updated w/ dec-0018 row.
- `docs/user-stories.md` — NEW "Follow-up data on a logged event" story inserted.
- `docs/sessions/conversation-workflow-refinements/running.md` — NEW side-quest convo scaffolded (originally `conversation-user-story-format-adr-style`; renamed + scope-broadened same day to umbrella three workflow refinements).

---

## Pending walk-end work (for consolidator)

These are NOT mine to do — passing to whichever agent consolidates after Window A review also completes.

1. **Window A per-story review (stories 11-18)** — still pending. Run a parallel review using `walk-resumed-windowA.md` as input; same per-story-1-by-1 pattern as windowB.

2. **Reconcile cross-cutting amendments into decision docs:**
   - **dec-0014** §"Resolved refinements" #3 cites `pd-bound` as canonical behavior-config-key example — needs amendment to reflect drop.
   - **dec-0014** §"Resolved refinements" — auto-archive line needs amendment to reflect view-semantics collapse.
   - **dec-0017** handoff.md line 70 ("Hard bound = Cluster A `count-bounded` behavior (auto-archive)") needs amendment to "Hard bound contributes to `done` derivation; dashboard filters on done."
   - **dec-0013** — `done` first-citizen predicate spec needs to accept `complete OR windowClosed OR targetReached` (not just complete).
   - **dec-0016** — note: templates can carry stock-shipped vs user-created flavor; distinction primitive deferred to M2 (label trick vs `items.source` col).

3. **dec-0017 status flip** — `draft → accepted` once Window A review also done + all cross-cutting amendments land. Confirm 8-behavior catalog stands + 8-entry picker stands.

4. **Canonical doc batch rewrites** (per drift flags in original handoff.md lines 96-105):
   - `docs/data-model.md` §"User-facing primitives" rewrite 3 → 8 entries; §4 behaviors catalog: drop `loggable`, add `per-log-fields`, also note `date-bounded` + `count-bounded` semantics now `done`-contributing not auto-archiving.
   - `CONTEXT.md` §4 same as data-model.md. §7 already has the new `pd-ui-*` line.
   - `docs/ui-map.md` NEW creation-entries section (8 picker entries + composition extensions table); dashboard filter `WHERE NOT done` documented (covers Cluster A bound-met cases).
   - `docs/decisions/0013-*.md` — `done` predicate amendment per #2 above.
   - `docs/decisions/0014-*.md` — amendments per #2 above (drop `pd-bound`, clarify auto-archive).
   - `docs/decisions/0015-*.md` — scope-clean as recurring-event intent split per dec-0017 (already drift-flagged in original handoff).
   - `docs/sessions/M1-S6.5-prep.md` — migration 006 reshape (drop `loggable` INSERT row, add `per-log-fields` INSERT row); migration 008 seed (drop `pd-bound` row, add `pd-auto_extension_rule` + `pd-occurrence_actioned_at` + `pd-occurrence_skip` + `pd-occurrence_note` rows); auto-archive lifecycle-rule line dropped; S6.5 `behavior_types[list]` seed marked as BLOCKED on brainstorm.

5. **Backlog adds** (per original handoff.md lines 75-88 — most still apply). Re-add candidates surfaced today:
   - Stock-vs-user-template distinction primitive (M2) — see lock #5 above.
   - Late-arriving follow-up workflow already captured via user story + dec-0018 (NOT a backlog candidate per workflow rule).

6. **`/pm-brainstorm-explore "list-behavior-full-management"`** — must run before S6.5 `behavior_types[list]` seed locks (gates `pd-deadline_propagation` + override-handling primitive + Project-as-module shape).

7. **Consolidate Window A + Window B per-story tags** into a unified architecture-impact tally at walk-end synthesis.

---

## Reading order for next agent (consolidator)

1. **This handoff (windowB).**
2. **Window A handoff** (when written — not yet present).
3. **`walk-resumed-windowA.md`** + **`walk-resumed-windowB.md`** — per-story decision rows.
4. **`running.md`** — `## State` cross-cutting locks block (especially #1 amendment, #6 amendment, #8a, #8b, #8c).
5. **`docs/decisions/0018-*.md`** — new pending decision.
6. **`docs/brainstorm-queue.md`** "List behavior — full management surface" — 3 extensions need explore session.

Original `handoff.md` (2026-05-11) is now STALE — it does not cover today's per-story-review locks. Read this windowB handoff over it for accurate state.

---

## What did NOT happen this session

- **Conversation NOT wrapped** — broader thread continues.
- **dec-0017 status NOT flipped** — Window A review needs to complete first.
- **Canonical docs NOT rewritten** — per drift flags; walk-end synthesis territory.
- **dec-0018 NOT resolved** — parked open, awaits explicit lock session before M1-S8.
- **Window A per-story review NOT done** — separate parallel session.
- **`/pm-brainstorm-explore`** NOT run on the extended List entry — gates S6.5 list-seed work but not this session's scope.
