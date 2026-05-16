# Conversation: property-inheritance-model

Started: 2026-05-15
Last resumed: 2026-05-15
Parent: ../conversation-brainstorm-status-drift-audit/running.md

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The five sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` / `## Working artifact` are expected as the conversation evolves.

---

## State

**Loose lock 2026-05-15: child inheritance via `item_memberships` axis = NOT happening in M1.**

Parent-list properties surface via render-time join, not stored child copy. Filter-expand pattern (match parent → expand to children) replaces stored-inheritance. Lock is loose: S6.5 implementation may carve exception if a specific case justifies — document inline + flag.

**Axis split (durable framing):**
- **`origin_id` axis** (template→clone, recurring→occurrence): inheritance KEPT. Already locked dec-0013 / 0014 / 0016. 1-hop fallback via `v_effective_config` / `v_effective_property` (origin walk).
- **`item_memberships` axis** (list→member): NO storage inheritance. Parent properties stay on parent.

**Why this collapses (per stories check):**
- Story 9 weekend list deadline: render-time join surfaces "due Monday" on child rows. No stored copy needed.
- Story 24 project deadline: already locked `display_only` (brainstorm-queue:239).
- Story 11 family chores, Story 28 child stats: no storage-inherit need surfaced.
- Priority / labels / notes: filter on parent, expand to children. No stored copy on child.
- Nested-recurrence-within-parent-recurrence = `parentActiveOn` filter (dec-0013), not property inheritance.

**S6.5 scope impact:**
- `v_effective_property` (S6.5-prep:121): narrow to `origin_id` walk only. Drop "membership-tree walk" language.
- `v_property_in_scope` (S6.5-prep:122): likely not needed. Revisit at sprint kick.
- `pd-deadline_propagation`: NOT needed. Mig 008 list-property seed simpler.
- 4-state per-pd model: collapses to 2-state (NULL vs explicit). No `lifecycle:opt_out_inherit` event.
- Implementation escape hatch: if specific situation justifies override, OK — document inline + surface to re-explore.

**Brainstorm-queue closures:**
- :238 (parent→child override handling): closed by this lock.
- :239 (`pd-deadline_propagation` shape): closed by this lock — no propagation pd needed.

**Rejected mid-thread:** source-marker pattern (`pd-{key}_source` field per pd). Moot under this lock — no inheritance to source-mark.

**No lessons doc retained.** Reasoning frame (4-state model, opt-out event shape) built on assumption this lock kills. If axis-2 case surfaces later, fresh brainstorm starts from axis split (durable) — see this lock + reopen.

**Gates:** none. Was blocking `pd-deadline_propagation` lock; now resolved by removing the propagation primitive.

---

## Parked

_(none)_

---

## Drafts

_(none)_

---

## Working artifact

_(none)_

---

## Held

_(none)_
