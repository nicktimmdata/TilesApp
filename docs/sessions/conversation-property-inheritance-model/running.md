# Conversation: property-inheritance-model

Started: 2026-05-15
Parent: ../conversation-brainstorm-status-drift-audit/running.md

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The five sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` / `## Working artifact` are expected as the conversation evolves.

---

## State

**Decision:** per-pd state model for child items w/ inheritable parent properties.

**4 states to distinguish (per child × per pd):**
1. Never set
2. Opted out (explicit "ignore parent for this field")
3. Inherited (taking parent's current value)
4. Explicit (child has own value)

**Locked direction (pending confirm):** event-sourced (NS-4), no row markers. Per-pd events on child:
- `field_set` → (4) explicit
- `lifecycle:opt_out_inherit` w/ `payload.pd_id` → (2) opted out
- absence of events for child×pd → (1) or (3), disambiguated by parent context at read time

Read helper `v_effective_property(child_id, pd_id)` already queued in dec-0013 + `M1-S6.5-prep.md:121`. Walks child events + parent chain.

**Rejected:** source-marker pattern (`pd-{key}_source` field per pd). Collapses 4 states → 2 (inherited vs explicit), loses opt-out and never-set distinctions. User explicit: "source marker is 100% out."

**Open:**
- UX action → event mapping (clear value, opt out, resume inherit, set explicit) — confirm 4 actions emit 4 distinct event shapes
- Parent-side propagation declaration shape: `behavior_config.list.inherited_pds=[...]` vs per-pd `pd-{key}_propagation` family vs single `pd-deadline_propagation` extended to all inheritable pds
- Multi-level inheritance (grandchild → child → parent): does opt-out at child block grandchild from inheriting via parent? Lean: yes — each level evaluates own state, opt-out shadows down
- Performance: read path walks event log + parent chain — index strategy on `action_logs(item_id, property_def_id, event_type)`?

**Gates:** `pd-deadline_propagation` shape lock (S6.5 mig 008 list-property seed).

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
