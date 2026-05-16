# Conversation: list-surface-coverage

Started: 2026-05-16
Parent: ../conversation-brainstorm-status-drift-audit/running.md

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The five sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` / `## Working artifact` are expected as the conversation evolves.

---

## State

Spun from drift-audit walk #3 (`brainstorm-queue.md:188` "List behavior — full management surface", status `exploring` since 2026-05-08, pinned 2026-05-07). Side convo opened to walk the **remaining open surface** that wasn't resolved by Tier 1 / Tier 2 partial-locks captured 2026-05-15.

**Goal (verbatim source 2026-05-07):** "Lists open up a lot of downstream behaviors... Reorder/Sort Items. Mark complete logic (mark list as complete & cascading.. mark item as cannot complete from a nested list (forces user to check it)... list members hierarchy and circular references.. im sure plenty others)." Full surface explored before locking M1 schema for `item_memberships` + `behavior_config.list` — not just what story 7 paths happened to state.

**Already locked (NOT to re-walk):**

- **Tier 1 (no inheritance):** `property-inheritance-model` loose lock 2026-05-15 — no list-axis (`item_memberships`) inheritance in M1; `origin_id`-axis kept. Parent-list properties surface via render-time join.
  - `pd-deadline_propagation` → moot (no propagation; write-time bounds only, e.g. child due_date ≤ parent due_date)
  - Parent→child override precedence rule → moot (no inheritance to precede)
- **Tier 2 sub-locks (drift-audit 2026-05-15):**
  - Completion cascade default: prompt-when-situation-arises, no global auto-cascade. Auto-complete parent ONLY if 100% of children completable AND all complete.
  - `cascade_archive_on_archive`: YES + warn. User can promote child out before confirming.
  - Recurring member in to-do list ("complete in list" = log-today vs remove-from-list): DROPPED as not load-bearing M1; defer until dogfood surfaces real case.
- **dec-0020 cascade-on-tap:** parent→child cascade-on-tap = `object_settings.cascade_on_tap` key w/ per-key `PRECEDENCE` const (item > mode). RESOLVED.
- **Mig 006 `list` seed UNBLOCKED** under YAGNI lock — can proceed w/ minimal `behavior_config.list` shape (cascade-completion default + cascade-archive flag).

**Remaining open surface (this convo's scope):**

1. **List-level config keys** — `name`, `description`, `icon/color`, `labels`, `deadline`, `reusable_template`, `default_sort` + direction, `show_in_dashboard`, `pin_to_top`, `loggable_as_list`. Which land in M1 `behavior_config.list` JSON vs deferred? Which belong in `object_settings` (per dec-0020) vs `behavior_config.list` vs `pd-*`?
2. **Membership ops UI** — add / remove / bulk / move / copy / multi-select / search-within-list. M1 scope vs M2 backlog?
3. **Ordering / sort** — manual drag (`item_memberships.position` schema add), sort-by config, saved default per-list, section dividers.
4. **Hierarchy** — sub-lists; circular-ref detection (lean: write-time block per NS-5); depth limit (∞ or capped); reparent / promote; breadcrumb in deep nesting; multi-membership across sub-lists.
5. **Lifecycle** — list deadline (US-009); auto-archive on age-out; `reusable_template` flag (US-009 lean); clone-as-template; soft vs hard delete; item-deleted-in-list → membership cleanup.
6. **Display modes** — flat / grouped / kanban (M2+); compact vs spacious; hide-completed toggle; pin-to-top; show-in-dashboard; aggregate header (US-023 lifetime).
7. **Logging from list** — log member with list-context (US story 3); list-as-loggable composition (open Q from paired-synthesis); bulk log selected; "log all members" one-shot.
8. **Per-membership properties** — `position`, `required_for_completion`, `skipped`, `section_id` — all on `item_memberships` row, NOT on item. Schema add now vs JSON `membership_config` blob (CR10)?
9. **Edge cases** — circular-ref attempt, archived item visibility within list, "cannot complete now" as member-state vs item-state.
10. **Project-as-module shape** (added 2026-05-12 from US-024 review) — preshipped settings+fields+cascading rules for PM workflows. Default-installed module parallel to Migraine module (US-025). Module-level Q: what does a module install do to a List parent — seed pd values, lock config keys, pre-create child template, register custom view template?

**Source stories:** US-007 (Working with lists, primary), US-009 (Friday logoff — lifecycle/deadline), US-023 (Lifetime aggregate — display), US-024 (Organizing project — module shape), story 3 (log-with-list-context).

**Adjacent existing work:**
- `docs/decisions/0006-detail-edit-architecture.md` (ListDetail vs ItemDetail split)
- `docs/decisions/0007-archive-ux.md` (archive semantics)
- `docs/decisions/0013-derivations-registry.md` (list-aggregate derivations land here)
- `docs/decisions/0020-ui-object-storage.md` (object_settings as home for surface-scoped UI knobs — relevant for display/sort/pin)
- `docs/backlog.md` "Behavior-aware long-press menu" (mentions Add nested item / Add parent item / Mark all done)
- `CLAUDE.md` CR2 (lists are items, no separate table) + CR3 (behaviors orthogonal to labels) + CR10 (JSON-first storage)
- `docs/data-model.md` — current `item_memberships` shape; `list` behavior blurb

**Where to start (likely):**

Pick highest-impact / load-bearing sub-surface first. Candidates:
- (a) **Per-membership properties** (Q8) — touches `item_memberships` schema. JSON blob vs columns = M1 schema decision. Could block mig 006/008 if columns chosen.
- (b) **List-level config key inventory** (Q1) — what lands in M1 vs M2; what's `behavior_config.list` vs `object_settings`. Touches mig 006 list seed shape.
- (c) **Hierarchy** (Q4) — circular-ref policy + depth = NS-5 constraints-in-code call.

Suggested order: (a) → (b) → (c) → rest. Per-membership shape gates ops UI + ordering. Config keys gate seed shape.

---

## Parked

_(none yet)_

---

## Drafts

_(none yet)_

---

## Working artifact

_(none yet)_

---

## Held

_(none)_
