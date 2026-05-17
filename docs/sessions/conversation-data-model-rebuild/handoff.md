# Conversation handoff: data-model-rebuild

Wrapped: 2026-05-17 (permanent)
Running doc: `docs/sessions/conversation-data-model-rebuild/running.md`
Side-quest spawned: `materialization-handler-arch` (started 2026-05-17 — resolves before S6.7 sprint-start)

---

## What's done

- **ReworkNotes 19-gap reconciliation.** 5 absorbed into S6.6 plan §Amendments 2026-05-16 (shipped commit `a974912`); 14 remaining items placed across S6.7-S6.9 via §Amendments 2026-05-17.
- **Foundation split spec amendment written + committed** (`17d4995`): S6.7 cascade-on-delete + cascade-at-write handler API invariants; S6.8 four derivation views (`v_cycle_window`, `v_soft_due_hint`, `v_window_closed`, `v_target_reached`) + `v_done` enum coverage assert + backfill cycle-attribution join + M2 doc-hook on `action_logs.user_id` semantic; S6.9 People primitive scope-add (migration 011) + 6-role 2-axis taxonomy + 3 open-Q resolutions; S6.10+ consumer-carryover GATE for 8 UI-side items.
- **3 prep docs lazy-created:** `M1-S6.7-prep.md` (10-step startup, names 4 open decisions for `/pm-decision-explore` at dispatch); `M1-S6.9-prep.md` (people primitive + 2 carve-outs + Q-A item-types doc); `M1-S6.10-prep.md` (GATE forward-plan + 9-step audit sequence).
- **Subagent verdict baked in:** `delegating-isolated-decisions` (single mode, general-purpose) assessed owner/permission/target defer-risk for M2 → defer-safe overall; one doc-hook (`action_logs.user_id` semantic) baked into S6.8 amendment; verdict triggered People-primitive M1 rethink.
- **Side-quest spawned:** `materialization-handler-arch` opened with slim load list — resolves the highest-risk S6.7 carve-out (queue scope + idempotency check) via `/pm-decision-explore` in a fresh chat, lands as new ADR before `/pm-sprint-start M1-S6.7`.

## What's next

- **Side-quest first:** resolve `materialization-handler-arch` → new ADR (likely `dec-0023`) → unblocks `/pm-sprint-start M1-S6.7`.
- **Then S6.7 sprint:** read `M1-S6.7-prep.md` 10-step startup, walk 3 remaining open decisions via `/pm-decision-explore` at dispatch (dec-0016 cascade amendment, dec-0018 `target_occurrence_id` amendment, migration 008 split), invoke `superpowers:writing-plans` for S6.7 implementation plan.
- **After S6.7 + S6.8 wrap → S6.9 plan:** read `M1-S6.9-prep.md`, resolve 2 carve-outs (people-primitive ADR shape + pd-ui-* graduation rule), implement.
- **After S6.9 wrap → S6.10 GATE:** read `M1-S6.10-prep.md`, run consumer-carryover audit brainstorm (8 items → per-sprint placement + dependency graph), THEN `/pm-sprint-start M1-S6.10`.
- **Independent dependency:** `brainstorm-queue.md` "List behavior — full management surface" entry must unblock to ship the `list` behavior seed + `v_list_completion_*` derivation trio. Surface during S6.8 plan dispatch as a "defer with list" cite.

## Files touched

- `docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md` — appended `§Amendments 2026-05-17` (commit `17d4995`)
- `docs/sessions/conversation-data-model-rebuild/running.md` — State block + Drafts block (People primitive full scope) + Children: linkage to side-quest
- `docs/sessions/M1-S6.7-prep.md` — lazy-created (10-step startup)
- `docs/sessions/M1-S6.9-prep.md` — lazy-created (people primitive + carve-outs + Q-A note)
- `docs/sessions/M1-S6.10-prep.md` — lazy-created (GATE + 9-step audit sequence)
- `docs/sessions/conversation-materialization-handler-arch/running.md` — side-quest scaffold (new)

## Files to read first (next agent)

**For `/pm-conversation-resume materialization-handler-arch` side-quest (next):**
1. `docs/sessions/conversation-materialization-handler-arch/running.md` — ## State block + Slim load list (8 items)
2. (then load slim list as named — DO NOT load this parent thread)

**For `/pm-sprint-start M1-S6.7` (after side-quest ADR lands):**
1. `docs/sessions/M1-S6.7-prep.md` ## Re-read at start of implementation chat (10-step sequence — that's the authoritative startup map)

**For revisiting this thread's outputs:**
1. `docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md` §Amendments 2026-05-17
2. This handoff
3. Running doc (corpus record)

## Key locked conventions / decisions

- **Foundation amendment scope (this thread):** 14 ReworkNotes gaps + 1 new People primitive scope-add placed across S6.7-S6.9; 8 consumer-carryovers gated to S6.10 audit.
- **People primitive M1 lock:** identity-only (migration 011 — `people` + `item_people` + 'self' seed); 6-role 2-axis enum (owner/editor/logger/viewer × subject/actor); `target` collapsed into `subject`; permissions enforcement + UI deferred to M2.
- **Q-A resolved:** user-facing types doc = new `docs/design/item-types.md` (NOT `ui-map.md`).
- **Q-B resolved:** no new ADR for taxonomy — `dec-0017` already owns.
- **Q-C resolved:** `countable` stays distinct from `count-bounded` (user confirmed via AskUserQuestion).
- **M2 doc-hook (locked):** `action_logs.user_id` semantic = ACTOR (cross-table asymmetry vs `items.user_id` = owner accepted); lands in S6.8 `data-model.md` refresh.
- **List-derivation defer:** `v_list_completion_*` trio blocked on brainstorm-queue list-behavior entry; "defer with list" note lands in S6.8 prep.

## Out of scope (queued separate)

- **Materialization handler architecture** — side-quest `materialization-handler-arch` (resolves via `/pm-decision-explore`, new ADR).
- **Cascade invariant ADR amendments** (dec-0016 small, dec-0018 small) — at S6.7 dispatch via `/pm-decision-explore`.
- **People-primitive ADR shape** (extend dec-0017 OR new dec-0022) — at S6.9 dispatch via `/pm-decision-explore`.
- **pd-ui-* graduation rule** — at S6.9 dispatch.
- **Migration 008 split convention** (008a/b vs single file; note 011 now taken by people) — at S6.7 dispatch.
- **List behavior brainstorm-queue unblock** — separate brainstorm; gates `list` seed + completion-derivation trio.
- **S6.10+ consumer-carryover audit** — gated brainstorm before `/pm-sprint-start M1-S6.10`; 8 UI-side items.
- **Family-mode UI / ACL / permissions enforcement** — M2+ (per `docs/backlog.md` "Sharing/permissions" entry).

## Affected-files verification (Pillar 3)

N/A — no ADRs locked or amended in this thread. All ADR amendments forward-planned to sprint dispatch via `/pm-decision-explore`. The foundation split spec is not under Pillar 3 (no `affected_files` frontmatter — Pillar 3 applies to `docs/decisions/*` ADRs).

## Drift flags surfaced

Six downstream docs scheduled for edits at named sprint dispatches — flagged here for traceability but NOT blocking permanent wrap (each is documented in the relevant prep doc):

- `docs/data-model.md` — `action_logs.user_id` semantic doc-hook (S6.8 wrap); `people` + `item_people` entity blurbs (S6.9 wrap)
- `docs/decisions/0016-item-lineage-architecture.md` — small amendment for cascade-on-delete + cascade-at-write invariants (S6.7 dispatch)
- `docs/decisions/0017-user-facing-creation-taxonomy.md` — possible amendment for People-primitive role taxonomy cite (S6.9 dispatch, decision between extending vs new ADR)
- `docs/decisions/0018-notifications-architecture.md` — `target_occurrence_id` reframe amendment (S6.7 dispatch)
- `docs/decisions/0020-ui-object-storage.md` — `pd-ui-*` graduation rule reference (S6.9 dispatch)
- `docs/backlog.md` "People primitive" entry — status shift to "M1-S6.9 identity-only landed; permissions+UI = M2" (S6.9 wrap)
- `docs/brainstorm-queue.md` "Person/role assignment" entry — status `resolved` w/ outcome cite (S6.9 wrap)

## Suggested startup prompt for new chat

> Resume `materialization-handler-arch` side-quest (slim context, ~8 files only — do NOT load parent thread). Read `docs/sessions/conversation-materialization-handler-arch/running.md` ## State block + Slim load list. Invoke `/pm-decision-explore` to walk materialization handler architecture (2 axes × 2 options = 4 combos). Output: new ADR (next-numbered, likely `dec-0023`) — committed + lockable for `/pm-sprint-start M1-S6.7`. After ADR lands, temp-wrap the side-quest (perm only if no follow-on architectural Qs surface).
