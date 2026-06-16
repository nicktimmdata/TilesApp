---
id: 0022
title: People primitive — identity + role declaration
date: 2026-05-17
status: accepted
summary: "Add `people` + `item_people` tables w/ 6-role enum (2 axes: permission + semantic) + `'person-self'` seed at M1-S6.9. Identity + role declaration only — permissions enforcement / UI / smart-defaults / backfill defer to M2 family-mode. People is parallel-to-items top-level table (not items-variant per inv-002), enabling subject-of-tracking (kid's ear infection course) + future assignee / actor / observer roles w/o per-story label-string workarounds."
key_locks:
  - "`people` table: id PK, display_name NOT NULL, color nullable, user_id nullable (person may not be an app user), is_self INTEGER NOT NULL DEFAULT 0, created_at NOT NULL"
  - "`item_people` junction: item_id FK + person_id FK + role TEXT NOT NULL + created_at, PRIMARY KEY(item_id, person_id, role) — one person × one item × one role per row; multi-role via multi-row"
  - "Role enum LOCKED — 6 values, 2 axes: permission axis = {owner, editor, logger, viewer}; semantic axis = {subject, actor}. CHECK constraint enforces enum at DB layer (NS-5 exception: foreign-key-style enum guard, not business rule)"
  - "Permission-axis semantics: owner = delete+share+everything; editor = full edit minus delete/share; logger = mark complete/add counter/add log (no title/goal/date edits); viewer = read + activity + stats + alert opt-in"
  - "Semantic-axis semantics: subject = item is ABOUT this person (calendar event, medicine, gift); actor = this person performs the activity (cleaning, calling, collecting). `target` collapsed into `subject` (same concept; no counter-example found)"
  - "Multi-role encoding: one person, multiple rows. Tim = owner+subject+actor on item X → 3 rows in `item_people`"
  - "Seed: `INSERT INTO people(id, display_name, is_self, created_at) VALUES ('person-self', 'Me', 1, '<ts>')` — single hardcoded self person in migration_011 SQL"
  - "Index: `idx_item_people_person ON item_people(person_id, role)` — hot read for 'all items where person P plays role R'"
  - "People IS NOT a label_type. Label = display/grouping primitive (one item can be tagged 'Kid' or 'Wife' as a string); People = identity primitive (Kid is a row w/ stable id, color, optional user_id). Distinction: people = WHO; labels = HOW DISPLAYED"
  - "People IS NOT an items-variant per inv-002. inv-002 rejects 'separate top-level table for an items-variant' (habits, tasks, lists, …). Person is NOT logically an item — has no behaviors, no logs, no recurrence, no lineage. Person is a peer entity referenced BY items via `item_people`. Same pattern as `nfc_tags` or `goals` (peer tables that items reference)"
  - "M1 scope = identity + role declaration ONLY. No permissions enforcement logic — role rows = capability declarations, not gates. No UI for people management. No smart-default UX (assigning permission-axis role suggests semantic-axis). No backfill from US-010/US-011 label-string workarounds — zero workaround data lands since no UI consumer in M1"
  - "DAO surface (S6.9): `peopleDao` (CRUD: create / get / list / update / delete) + `itemPeopleDao` (assign / unassign / queryByRole / queryByPerson / queryByItem). ~40 LOC TS"
  - "`action_logs.user_id` semantic UNCHANGED — stays = app-user (auth surface). Person = item-scoped attribute. Cross-table asymmetry (`items.user_id` = owner, `action_logs.user_id` = actor, `people.user_id` = app-user link) accepted; documented in data-model.md blurb at S6.9 dispatch"
  - "Forecloses: People-as-label_type (loses identity semantics + color palette + future user_id link); per-role separate tables (e.g. `item_subjects`, `item_actors`); permission-axis role enforcement at M1 (rows declare capability; M2 ACL layer reads + enforces)"
open_specifics:
  - "Permission-axis enforcement model — ACL layer in M2 reads role rows + gates writes. Carve-outs from 'editor minus delete/share' TBD via dogfood (e.g., can editor change goal? change recurrence?). M2 family-mode work"
  - "Smart-default UX — assigning permission-axis role suggests semantic-axis (e.g., logger often = actor). UI concern; M2"
  - "Backfill from US-010 (migraine for self vs kid subject-label) + US-011 (family chores assignee-label) workarounds — M2 task; M1 ships zero workaround data"
  - "Auto-promote / link person to app-user when user_id set — flow TBD when auth lands (post-M1)"
  - "Per-person color palette resolution — 5 colors reserved in design tokens; brainstorm 'Per-person organization + hierarchy + color resolution' covers org-axis semantics. Separate brainstorm; ADR doesn't lock"
  - "Role taxonomy expansion — 6 roles cover M1 + immediate M2 needs. 'Observer' (read-only minus alert opt-in?), 'approver' (review/sign-off flow?), 'contributor' (between editor + logger?) — defer to family-mode dogfood pressure"
  - "Item-level vs person-level permission resolution when both apply — e.g., person is 'viewer' on item X but 'editor' on parent list of X. Defer to M2 ACL design"
affected_files:
  - "docs/data-model.md#entities — add `people` + `item_people` entity blurbs; update Mermaid ER + DBML w/ both tables + 6-role enum CHECK"
  - "docs/decisions/0017-user-facing-creation-taxonomy.md — small amendment: note People primitive landed in S6.9; role taxonomy = peer concept (NOT a behavior-catalog entry); 8-behavior catalog unaffected"
  - "docs/backlog.md — 'People primitive' Build-when entry → status shift from M2+ trigger to 'M1-S6.9 identity-only landed; permissions/UI = M2'; 'Sharing / permissions model' entry unchanged (still M2)"
  - "docs/brainstorm-queue.md — 'Person / role assignment — assignee, subject, responsible party' entry status `untouched` → `promoted-to-dec-0022` w/ outcome cite (role taxonomy + identity-not-label answer + M1/M2 boundary)"
  - "docs/sessions/M1-S6.9-prep.md — forward-plan note 'People primitive (identity-only, NEW scope add)' resolved by this ADR; resolution line added"
  - "CONTEXT.md — no §-rewrite needed (no user-facing taxonomy change); §4 schema reference list may add `people` + `item_people` as peer tables in M1 catalog (parallel to nfc_tags, goals)"
sprint: M1-S6.9
revisit_at: M2-family-mode
north_stars: [1, 2, 3]
---

<!-- HOW TO READ: current state = everything ABOVE the "HISTORY-BELOW" marker.
     Cheapest: grep frontmatter (summary / key_locks).
     Deeper: grep -n HISTORY-BELOW <file>  ->  Read with limit = (markerLine - 1).
     Below the marker is append-only history; read only for "why did this change". -->

> **Writer:** `/pm-decision-explore`. Don't hand-edit — skill manages frontmatter + status transitions. Direct edits drift the corpus.

## What's being decided

How to represent **people** (real-life humans referenced by items) in the data model. Whether to introduce a first-class `people` primitive now, defer to M2 family-mode, or work around via labels.

## Why now

User-flagged 2026-05-17 in conversation `data-model-rebuild`: "100% going to be needed, not maybe." Multi-user / family-mode certain. NS-2 (earn complexity) defer no longer holds when trigger is certain.

Three forcing functions converging:
- **US-010 (migraine for self vs kid):** subject-of-tracking workflows demand stable identity. Today's workaround = freeform label-string ("Kid" / "Self") — loses identity stability, no color, no future user_id link.
- **US-011 (family chores on kitchen display):** assignee role demanded by source story; no clean home today.
- **dec-0017 +`per-log-fields` Tracker / Habit primitives:** when those primitives ship UI in M1-S6.10+, "who is this for" surfaces immediately. Label-string workaround would re-cement before M2 family-mode lands.

S6.9 was originally UI-object-storage + label-additions only (~30 LOC migration + 2 dec-0020 tables). Adding people = ~40 LOC SQL+TS + 1 seed row + ~1 day work. Fits the lowest-risk sprint of the M1-S6.5+ foundation phase.

Touches NS-1 (one identity primitive vs label-string scatter), NS-2 (earn complexity — trigger certain), NS-3 (user mental model — "people" is user-named noun; labels are display/grouping, people are identity).

## Options considered

### A — Defer to M2 family-mode

- **App:** subject-of-tracking continues via label-string workarounds in M1. US-010/US-011 land w/ "Kid" / "Wife" labels.
- **Data:** no change.
- **NS fit:** NS-2 ✓ at first (don't earn complexity yet). NS-1 ✗ (label-string scatter). NS-3 ≈ (labels are not identity; user mental model says "this is FOR my kid," not "this has the 'Kid' tag").
- **Tradeoff:** workaround data accumulates in M1, requires backfill migration in M2. Tracker/Habit UI surfaces in S6.10+ would re-cement workaround before M2 lands.

### B — People-as-label_type

- **App:** people surface as a label_type ('person'). Each person = a `labels` row; assignment via `label_assignments`.
- **Data:** new label_type seed, no new tables. Role encoded somehow on assignment (separate label_type per role? attribute on assignment?).
- **NS fit:** NS-1 ✓ (reuses label primitive). NS-2 ✓ (no new tables). NS-3 ✗ — labels = display/grouping primitive; people = identity primitive. Same `labels` row can't carry stable id + color palette + user_id link + role-taxonomy structure cleanly.
- **Tradeoff:** role taxonomy forces either per-role label_types (`person-subject`, `person-actor`, `person-owner` — 6 label_types for 6 roles, nonsense scaling) OR an attribute on `label_assignments` (role column added to a generic table — bloat). Loses NS-3 distinction between WHO and HOW DISPLAYED.

### C — Two tables: `people` + `item_people` w/ 6-role enum (CHOSEN)

- **App:** people surface as first-class entity. Items reference people via `item_people` junction; each row = (item, person, role). M1 = data only; UI lands in M2.
- **Data:** migration 011 adds `people` + `item_people`; CHECK enum on role; `'person-self'` seed.
- **NS fit:** NS-1 ✓ (one identity primitive, not per-role tables). NS-2 ✓ (trigger certain — defer rejected). NS-3 ✓ (people = WHO, labels = HOW DISPLAYED — clean separation). NS-5 ≈ (CHECK enum on role is a foreign-key-style guard, not business rule — accepted per dec-0016 `items.kind` precedent).
- **Tradeoff:** ~70 LOC SQL+TS + 1 seed row landing in M1 for no user-facing benefit in S6.9 (UI lands M2). Pays off when M2 family-mode + Tracker/Habit UI consume the primitive.

### D — Items-variant (`people` as items w/ `person` behavior)

- **App:** invisible.
- **Data:** people = items rows; assignment = `item_memberships` w/ a role-aware kind.
- **NS fit:** NS-1 ✓✓ (max reuse). inv-002 — borderline. inv-002 rejects "separate top-level table for an items-variant." Reverse question: is person an items-variant? **No** — has no behaviors, no logs, no recurrence, no lineage. Has identity + color + optional user_id link only.
- **Tradeoff:** force-fits identity primitive into items machinery. `items.behaviors` would carry phantom behavior; `action_logs` semantics break (a person doesn't get "tapped"). Rejected — items-universal rule covers "things in user's life," not "humans involved with those things."

## Decision

**C — two tables (`people` + `item_people`) w/ 6-role enum (2 axes), `'person-self'` seed, M1 ships data only.**

## Reasoning

- **NS-3 is load-bearing.** Labels and people are different primitives at the user-mental-model layer. User says "this is my kid" (identity) vs "this is tagged Health" (display/grouping). Folding identity into labels collapses two concepts the user keeps distinct.
- **NS-1 holds via the 6-role enum.** One `item_people` table covers subject + actor + permission roles in one shape. No per-role specialization.
- **NS-2 holds because trigger is certain.** User confirmed multi-user/family-mode "100% going to be needed." Workaround-then-backfill (Option A) costs more than landing data now: Tracker/Habit UI surfaces in S6.10+ would re-cement label-string workaround before M2 lands.
- **inv-002 not violated.** People is a peer entity (parallel to `nfc_tags`, `goals`), not an items-variant. Same precedent as those tables earned.
- **6-role enum two-axis structure.** Permission axis (owner/editor/logger/viewer) and semantic axis (subject/actor) are orthogonal — one person carries both via multi-row encoding. Avoids permission-leak-via-semantic (assigning "subject of tracking" shouldn't grant edit rights) and semantic-bleed-via-permission (granting "editor" shouldn't imply "this item is about them").

## Consequences

**Commits to:**
- Migration 011 (`migration_011_people.sql`) lands in M1-S6.9: 2 tables + index + seed. ~70 LOC SQL.
- `peopleDao` + `itemPeopleDao` TS surfaces lands in M1-S6.9. ~40 LOC TS.
- Tests (S6.9): round-trip person CRUD; role enum CHECK kills (insert invalid role → throws); default-self person seeded; one item with all 6 roles assigned to mixed people round-trips.
- `data-model.md` ER + DBML updated w/ both tables + 6-role enum.
- dec-0017 small amendment: People primitive = peer concept (NOT a behavior); 8-behavior catalog unaffected.
- backlog "People primitive" entry status shift (Build-when → "M1-S6.9 identity-only landed; permissions/UI = M2").
- brainstorm-queue "Person / role assignment" entry → promoted-to-dec-0022.

**Forecloses:**
- People-as-label_type (Option B) — labels stay display-only; identity primitive separate.
- People-as-items-variant (Option D) — items stay "things in user's life"; humans-involved-with-things = peer table.
- Per-role separate tables (`item_subjects`, `item_actors`) — one `item_people` w/ role enum covers all.
- Permission-axis role enforcement at M1 — role rows = capability declarations only. M2 ACL layer reads + enforces.

**Leaves open:**
- ACL enforcement model (M2)
- Smart-default UX (assigning permission role suggests semantic role) — M2 UI
- Backfill from US-010/US-011 label-string workarounds — M2 task
- Person ↔ app-user auto-link when user_id set — post-M1 auth
- Per-person color palette resolution — separate brainstorm
- Role taxonomy expansion (observer, approver, contributor) — dogfood pressure
- Item-level vs person-level permission resolution conflicts — M2 ACL

## Notes

- Source thread: `docs/sessions/conversation-data-model-rebuild/running.md` ## Drafts "People primitive — S6.9 scope add (2026-05-17 lock)".
- Forward-plan note: `docs/sessions/M1-S6.9-prep.md` 2026-05-17 entry (resolved by this ADR).
- Related ADRs: dec-0017 (user-facing-creation-taxonomy — small amendment downstream); dec-0014 (item property storage — `action_logs.user_id` semantic clarification at S6.9 dispatch; cross-table asymmetry); dec-0020 (UI object storage — parallel "peer table earns its existence" pattern).
- Related brainstorm: "Per-person organization + hierarchy + color resolution" — separate brainstorm; this ADR doesn't lock color/org semantics, only identity + role declaration.
- Related backlog: "Sharing / permissions model — M2 family-mode" (unchanged; M2 ACL builds on this primitive).
- User stories: US-010 (migraine subject), US-011 (family chores assignee) — both pre-cement subject-of-tracking pattern; backfill in M2.

<!-- HISTORY-BELOW :: current state ends above this line -->
## History
(append-only, newest last)
