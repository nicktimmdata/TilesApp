# Conversation: data-model-rebuild

Started: 2026-05-16
Last resumed: 2026-05-17 (cont. — S6.10 audit Pass 2: placement + dep graph)

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The five sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` / `## Working artifact` are expected as the conversation evolves.

---

## State

Children: `materialization-handler-arch` (started 2026-05-17)

**2026-05-17 resume — brainstorm to amend split spec w/ remaining ReworkNotes 19-gap items (14 unabsorbed by S6.6).**

Original spec `2026-05-16-m1-s6-foundation-split-design.md` covers S6.5-S6.9 foundation split. S6.5+S6.6 shipped. Spec amendment in progress for S6.7-S6.9. Approach: §Amendments 2026-05-17 appendix per-sprint (S6.6 plan precedent).

Bucket locks (this resume):
- S6.7 amendment: cascade-on-delete + cascade-at-write invariants (multi-kid origin_id dropped — already in dec-0016).
- S6.8 amendment: 4 derivation views (v_cycle_window, v_soft_due_hint, v_window_closed, v_target_reached) + v_done enum coverage (complete OR windowClosed OR targetReached) + backfilled-marker cycle-relative math.
- S6.8 doc-hook: lock `action_logs.user_id` semantic = ACTOR in data-model.md blurb (M2 forward-compat; cross-table asymmetry vs items.user_id=owner accepted).
- S6.9 amendment: **People primitive (NEW lock 2026-05-17)** — see Drafts.
- List-derivation trio (v_list_completion_*) → defer-with-list-behavior note in S6.8 prep (blocked on brainstorm-queue list entry).
- Open Qs: Q-A (types doc home) = new `docs/design/item-types.md`; Q-B (ADR for taxonomy) = no new ADR (dec-0017 already owns); Q-C (countable collapse) = stay distinct (user confirmed).
- pd-ui-* graduation rule → S6.9 carve-out at dispatch (not locked yet).

**Subagent run (delegating-isolated-decisions, single mode):** assessed defer-risk of owner/permission/target concepts. Verdict: defer-safe overall; 1 small doc-hook on action_logs.user_id semantic. Triggered the People-primitive rethink.

**Output (in progress):** spec amendment file TBD path; will write after S6.8 + S6.9 sections approved.

**2026-05-17 cont. — S6.10 audit-brainstorm Pass 1 landed.**

Gate: `M1-S6.10-prep.md` audit-brainstorm gate (line 11) — 8 foundation carry-overs needed placement + miss-hunt across foundation deliverable inventory. User drove walk one-candidate-at-a-time.

Pass 1 outcome (written to `docs/superpowers/specs/2026-05-17-m1-s6-10-audit-output.md`):
- **Phase split locked.** S6.10 = foundation top-up + phone-test reset (1 sprint, dogfood gap closes). S6.11+ = UI sprints, story-walk + design-package driven.
- **Design-team package integration locked.** One-shot import absorbed at S6.11 start (NOT per-sprint handoff or post-code visual-layer).
- **Foundation top-up scope (4 items):** F1 `archiveItem({cascade})` handler (audit-surfaced gap), F2 `appliesTo` union/intersection walk (dec-0013), F3 tapDispatcher `pd-tap` allowed_kinds fix, F4 end-to-end phone-test reset.
- **Carry-over inventory:** 8 locked baseline + 8 new ADDs = 16 active rows. Bucketed: dashboard (4), item-detail (4), edit/delete (3), log-row (2), picker/+New (2), doc/governance (2).
- **Deferrals:** C-2b list `child_visibility` UI (defer-with-list-behavior); C-4 archive cascade UI prompt (defer-with-list or M2; F1 handler unblocks later).
- **9 candidates walked:** C-1 widget-stub ADD (user-specified concrete shape); C-2 lt-scope SPLIT (C-2a global filter ADD + C-2b list config DEFER-LIST); C-3 +New picker ADD; C-4 archive cascade UI DEFER + F1 foundation gap; C-5 template surfaces ADD (bundle); C-6 v_cycle_window family ADD (bundle, 4 sub-consumers); C-7 effective-property inheritance badge ADD; C-8 tap-matching indicator ADD; C-9 occurrence-PD UI ADD.

**Pass 2 pending:** per-row sprint placement + dep graph. Fresh chat via `/pm-conversation-resume data-model-rebuild` to protect context. Load order in audit-output doc §Re-enter point.

**Skills invoked this thread:**
- 2026-05-16: `superpowers:brainstorming` (split spec landed)
- 2026-05-17: `superpowers:brainstorming` (S6.7-S6.9 amendment); `delegating-isolated-decisions` (owner/permission/target defer-risk assessment)
- 2026-05-17 cont.: `superpowers:brainstorming` (S6.10 audit Pass 1 — 9 candidates walked, phase split + foundation top-up locked)

---

## Parked

_(none)_

---

## Drafts

### People primitive — S6.9 scope add (2026-05-17 lock)

**Driver:** user-flagged "100% going to be needed" — not maybe. Multi-user / family-mode certain. NS-2 (earn complexity) defer no longer holds when trigger is certain.

**Scope (M1 = identity-only, NO permissions logic):**

```sql
-- migration_011_people.sql (S6.9)
CREATE TABLE people(
  id TEXT PRIMARY KEY,
  display_name TEXT NOT NULL,
  color TEXT,
  user_id TEXT,                          -- nullable: person may not be an app user
  is_self INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL
);
CREATE TABLE item_people(
  item_id TEXT NOT NULL REFERENCES items(id),
  person_id TEXT NOT NULL REFERENCES people(id),
  role TEXT NOT NULL CHECK(role IN ('owner','editor','logger','viewer','subject','actor')),
  created_at TEXT NOT NULL,
  PRIMARY KEY(item_id, person_id, role)
);
CREATE INDEX idx_item_people_person ON item_people(person_id, role);
INSERT INTO people(id, display_name, is_self, created_at) VALUES ('person-self', 'Me', 1, '<ts>');
```

**Role taxonomy (two axes, single enum, multi-row encoding):**

Permission axis:
- `owner` — delete + share + everything
- `editor` — full edit minus delete/share (carve-outs TBD via dogfood)
- `logger` — mark complete / add counter / add log; no title/goal/date edits
- `viewer` — read + activity + stats + alert opt-in

Semantic axis:
- `subject` — item is ABOUT this person (calendar = about, gift = for, medicine = for). **Note:** `target` collapsed into `subject` — same concept (couldn't find counter-example).
- `actor` — this person performs the activity (cleaning, calling, collecting)

One person, multiple rows → multiple roles per item. Tim = owner+subject+actor on item X → 3 rows.

**Out of scope (deferred):**
- Permission enforcement logic (M2+ ACL layer; permissions = capability declaration only at M1)
- UI for managing people / role assignments (M2 family-mode)
- Smart-default UX (assigning permission-axis role suggests semantic-axis) — M2 UI concern
- Backfill from US-010/US-011 label-string workarounds (M2 task; M1 ships zero workaround data since no UI consumer)
- `action_logs.user_id` change — stays = app-user (auth surface). Person = item-scoped attribute.

**DAO surface (S6.9):** `peopleDao` (CRUD), `itemPeopleDao` (assign/unassign/queryByRole). ~40 LOC TS.

**Tests:** round-trip person CRUD; role enum CHECK kills; default-self person seeded; one item with all 6 roles assigned to mixed people round-trips.

**Doc updates:**
- `data-model.md` — people + item_people entity blurbs added
- `dec-0017` amendment (small) — role taxonomy cite (or new ADR `dec-0022 people-primitive` — decide at S6.9 plan dispatch via `/pm-decision-explore`)
- `docs/backlog.md` People-primitive entry → status shift from M2+ to "M1-S6.9 identity-only landed; permissions/UI = M2"
- `docs/brainstorm-queue.md` Person/role assignment entry → status `resolved` w/ outcome cite

**Cost estimate:** ~70 LOC SQL+TS + 1 seed row + ~1 day work. Fits S6.9 risk profile (lowest-risk sprint; was UI object storage + label additions only).

**Pass-through gates:** lock survives via this running.md Drafts block, the S6.9 prep doc forward-plan note (next step), and the amended split spec (after S6.8 + S6.9 sections approved).

---

## Working artifact

_(spec is the artifact; this conversation doc is process-only)_

---

## Held

_(none)_
