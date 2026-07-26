# Conversation handoff: list-surface-coverage

Wrapped: 2026-07-26 (permanent)
Running doc: `docs/sessions/conversation-list-surface-coverage/running.md`

---

## What's done

**Nothing. The thread never held a session.** Opened 2026-05-16 as a side-quest of drift-audit walk #3. `git log --follow` on the doc returns exactly one commit: `7915ce1` ("convo-start: list-surface-coverage"). `## Parked` / `## Drafts` / `## Working artifact` all empty at close (`running.md:63-77`).

## Why it's closed rather than resumed

**It is a near-verbatim duplicate of `docs/brainstorm-queue.md:196-281`** ("List behavior — full management surface", status `exploring` since 2026-05-08) — same 10-question surface map, same 2026-05-15 Tier 1 / Tier 2 addendum (`brainstorm-queue.md:255-281`). The brainstorm entry is the canonical home and stays `exploring`; this thread added nothing it doesn't already contain.

Most of the 10 questions also resolved elsewhere while the thread sat idle:

- **Q8 per-membership shape** — STALE. Both shipped since day one: `migration_001_init.sql:34-41` has `sort_order INTEGER` + `display_config TEXT`; documented at `docs/data-model.md:450`. The fork is moot.
- **Q1 config routing** — RESOLVED by [dec-0020](../../decisions/0020-ui-object-storage.md) three-tier coexistence lock (`:17`), and empirically by `migration_016_seed_practice_organizer.sql:51-59`, which routed `hide_completed_on_surface` / `accent_color` / `completable_within_list` into `object_settings`, not `behavior_config.list`.
- **Q4 circular refs** — RESOLVED in code: `src/lib/cycleCheck.ts` `wouldCreateCycle`, enforced at `src/db/membershipsDao.ts:8,19,111` (`MembershipError code:'cycle'`). Write-time block, the NS-5 lean.
- **Q5 cascade-archive** — RESOLVED, shipped S6.10 F1 as `archiveItem(id, {also_archive: ID[]})` (`docs/milestone-plan.md:24`).
- **Q5 reusable_template** — RESOLVED: [dec-0016](../../decisions/0016-item-lineage-architecture.md:154-156) explicitly rejected an `is_template` boolean.
- **Q9 archived-item visibility / Q10 project-as-module** — RESOLVED by dec-0016 (`child_visibility` via label_assignments JOIN; modules ARE templates, install = `lifecycle:cloned`).

**Still live, all owned elsewhere:** Q2 membership ops UI + Q3 ordering/sort + Q6 display modes → `docs/backlog.md:409` (behavior-aware long-press), `:429` (ItemDetail+ListDetail unification), `:484` (custom views, explicitly M2). Q5 deadline-propagation mode → `docs/decisions/0013-derivations-registry.md:443` `open_specifics`. Q4 depth cap → trivial, no constant in `cycleCheck.ts`. Q7 bulk-log → unowned but small.

## What's next

Nothing in this thread. If list work resumes, start from `docs/brainstorm-queue.md:196-281`.

**Gates are far, for the record:** no Lists design exists (`docs/design/project/` has 14 surfaces, none for Lists, and the S6.15+ swap queue omits Lists entirely); Q3/Q6 are Views territory, slotted M1-S10 behind S7/S8.1/S8.2/S9; and `docs/dogfooding-log.md` carries zero list friction. Lists is still a capped row list at `src/screens/Landing.tsx:285-302`.

## Files touched

- `docs/sessions/conversation-list-surface-coverage/running.md` — scaffold only, never filled.
- `docs/backlog.md` — Needs-triage entry "`bt-list` seed/spec mismatch" (this wrap).

## Files to read first (next agent)

1. `docs/brainstorm-queue.md:196-281` — the canonical entry this thread duplicated.
2. `docs/decisions/0020-ui-object-storage.md` + `0016-item-lineage-architecture.md` — what settled most of the surface.
3. `src/db/membershipsDao.ts` + `src/lib/cycleCheck.ts` — what shipped in code.

## Key locked conventions / decisions

None locked here. Everything cited above was locked by other threads or landed directly in code.

## Out of scope (queued separate)

- `bt-list` catalog mismatch → `docs/backlog.md` Needs-triage (filed at this wrap).
- Q2 / Q3 / Q6 → existing backlog entries `:409`, `:429`, `:484`.
- Q5 deadline propagation → `dec-0013:443` `open_specifics`.

## Affected-files verification (Pillar 3)

No ADRs locked, amended, or drafted in this thread — N/A.

## Drift flags surfaced

- **`bt-list` seed/spec mismatch (filed).** `migration_006_behaviors_reshape.sql:17` DELETEs the `list` behavior_type and never restores it, but `dec-0017:14` locks an 8-behavior catalog including `list` and `src/lib/pickerPresets.ts:23` still writes `behaviors: ['list']`. Unverified whether it breaks anything — `behavior_types` has no non-test reader in `src/`.
- **Lists is missing from the S6.15+ design-swap queue** despite being one of the 6 landing modules. Noted in the milestone-plan backlog entry.

## Visuals

No staging files match this slug. Nothing to triage.

Totals: 0 promoted / 0 kept / 0 deleted.

## Suggested startup prompt for new chat

> Thread permanently closed — do not resume; it was a duplicate of `docs/brainstorm-queue.md:196-281`, which remains the canonical home for list-surface work and is still `exploring`. Most of its 10 questions resolved in dec-0016 / dec-0020 / shipped code while it sat idle — read the handoff's "why it's closed" section before re-opening any of them.
