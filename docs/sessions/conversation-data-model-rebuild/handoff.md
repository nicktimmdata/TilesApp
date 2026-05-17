# Conversation handoff: data-model-rebuild

Wrapped: 2026-05-17 (permanent — Pass 1 + Pass 2 audit complete; thread closed)
Running doc: `docs/sessions/conversation-data-model-rebuild/running.md`
Children: `materialization-handler-arch` (resolved pre-S6.7)
Prior wraps (this thread):
- 2026-05-17 (permanent — original close: S6.5-S6.9 foundation amendment + materialization-handler-arch side-quest spawn). Re-opened same day for S6.10 audit.
- 2026-05-17 (temp — S6.10 audit Pass 1 done; Pass 2 pending). Superseded by this wrap.

---

## What's done

- **Original thread (2026-05-16 → first permanent wrap).** Foundation split spec landed (`docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md`) + `§Amendments 2026-05-17` covering S6.5-S6.9. People primitive scope shaped → dec-0022 → shipped S6.9. Materialization-handler-arch side-quest resolved pre-S6.7.
- **S6.10 audit Pass 1 (commit `3d709e7`).** Phase split (S6.10 = foundation top-up; S6.11+ = UI — superseded by Pass 2 reframe). 16 carry-overs inventoried + 2 deferrals. F1-F4 foundation top-up scope. 9 candidate-miss walks recorded.
- **S6.10 audit Pass 2 (commit `34b0164`).** Per-row placement + dep graph + **phase reframe (α: Goals before UI carry-overs)**. Driver: 5 carry-overs depend on derivations in dec-0013 S6.9+/S7-deferred sets (windowClosed, targetReached, cycleWindow, softDueHint) — S7 Goals naturally ships them. **S6.10 scope expanded F1-F4 → F1-F5** (F5 = C-1 widget stub as dogfood gate). 16 rows distributed: S6.10 (1) + S7 (4) + S8 (3) + S9 (1) + S10 (4) + S11 (3 NEW).
- **Drafts triage (permanent wrap):** People primitive draft (S6.9 lock) → **RESOLVED** by S6.9 ship (dec-0022 + migrations 011/013; CLAUDE.md Current Status confirms). No live drafts at wrap.
- **Parked:** none; nothing to triage.

## What's next

Audit fully closed — no Pass 3. Next chat = **`/pm-sprint-start M1-S6.10`** against F1-F5 scope. Open fresh chat (do NOT `/pm-conversation-resume`):

1. Read `docs/superpowers/specs/2026-05-17-m1-s6-10-audit-output.md` (full Pass 1 + Pass 2 — canonical sprint input).
2. Read `docs/sessions/M1-S6.10-prep.md` (gate now FULLY SATISFIED; F2 + F3 still live as `/pm-decision-explore` HEAVY walks at sprint dispatch).
3. Run `/pm-sprint-start M1-S6.10`.

## Files touched (Pass 2 wrap)

- **m** `docs/superpowers/specs/2026-05-17-m1-s6-10-audit-output.md` — §Status updated (Pass 1 + Pass 2 complete); §Pass 2 appendix added (phase reframe + placement table + S6.10 F5 add + dep graph + per-row dep verification + anchors + deferrals + scope-NOT + unblocks + re-enter point)
- **m** `docs/sessions/conversation-data-model-rebuild/running.md` — `Last resumed` line bump to "2026-05-17 (cont. — S6.10 audit Pass 2: placement + dep graph)"
- **m** `docs/sessions/conversation-data-model-rebuild/handoff.md` — this file (replaces Pass 1 temp wrap)

## Files to read first (next agent)

1. `docs/superpowers/specs/2026-05-17-m1-s6-10-audit-output.md` — Pass 1 (inventory + phase split + foundation gap) + Pass 2 (placement + dep graph + α reframe). **Canonical input for S6.10 sprint-start.**
2. `docs/sessions/M1-S6.10-prep.md` — forward-plan notes + audit gate (Pass 1 + Pass 2 satisfied).
3. `docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md` `§Amendments 2026-05-17` — foundation amendment context for F1-F4.
4. `CLAUDE.md`, `CONTEXT.md` §3 + §7, `docs/NORTHSTAR.md`, `docs/invariants.md` — standard project context.
5. Open ADRs referenced by F1-F5 + carry-overs: dec-0013 (F2 appliesTo + derivations), dec-0014 (write-path), dec-0016 (cascade handlers), dec-0017 (creation taxonomy), dec-0019 (occurrence-as-item; F3), dec-0020 (UI object storage; F5), dec-0022 (people primitive).

## Key locked conventions / decisions (cumulative across full thread)

- **Foundation split spec corpus** = canonical foundation phase reference (split spec + `§Amendments 2026-05-17` per-sprint blocks).
- **People primitive (dec-0022).** Identity-only M1 ship; permissions/UI = M2 family-mode.
- **UI object storage (dec-0020).** 3-tier coexistence (React in-memory → `pd-ui-*` → `object_settings`); resolver-side `PRECEDENCE` const; inv-001 carve-out.
- **Phase reframe (Pass 2 α).** Goals before UI carry-overs. Sprint order: S6.10 → S7 → S8 → S9 → S10 → S11.
- **S6.10 scope (F1-F5).** F1 archiveItem({cascade}) handler + F2 appliesTo union/intersection HEAVY walk + F3 tapDispatcher pd-tap allowed_kinds fix + F4 end-to-end phone-test reset + F5 widget-stub dogfood gate.
- **Sprint-anchor pattern.** S7-S10 hitch to existing planned stories (US-029/030/031/032 per `docs/user-stories/README.md` index); S11 NEW sprint, opportunistic shaped-story attach at sprint-start (US-012 / US-013 / US-024 candidates).
- **Carry-over distribution.** 16 active rows placed; 2 deferrals carry (C-2b list config UI on list-brainstorm unblock; C-4 archive UI defer-with-list).

## Out of scope (queued separate)

- **List-behavior brainstorm-queue entry unblock** (`docs/brainstorm-queue.md` "List behavior — full management surface", `exploring` since 2026-05-08) — gates C-2b + C-4 + any list-side UI work.
- **M2 family-mode work** — dec-0022 boundary; people-permissions enforcement + person-assignment UI.
- **M2+ module catalog** (dec-0017 / module-install convention territory).
- **S11 story-anchor pick** (US-012 Meal planning vs US-013 Grocery vs US-024 Project) — decision at S11 prep, not now.
- **Design-team package import** — needed at S7 start (NOT S6.10).
- **`docs/milestone-plan.md` S11 NEW row insertion** — defer to S10 sprint-wrap or M1 wrap.
- **Re-litigation of foundation locks** — excluded by S6.10-prep audit-gate language.
- **Prior thread side-quest `materialization-handler-arch`** — resolved pre-S6.7 per prior handoff; no live work.

## Affected-files verification (Pillar 3)

Pass 2 locked/amended/drafted no ADRs. No `affected_files:` manifests to verify. (dec-0013 `appliesTo` open_specific still open — moves forward to S6.10 F2 walk via `/pm-decision-explore` HEAVY at sprint dispatch.)

Totals: `0 landed / 0 missed / 0 partial`. **Permanent wrap unblocked** — Pillar 3 gate clears trivially.

## Drift flags surfaced

- **`docs/sessions/M1-S6.10-prep.md`** — `## Forward-plan notes` line 11 audit-brainstorm gate should be annotated **SATISFIED** (Pass 1 phase shape + Pass 2 placement both landed). Auto-handled by `/pm-sprint-start M1-S6.10` (reads + locks the prep doc at sprint dispatch); flag only.
- **`docs/milestone-plan.md`** — S11 NEW sprint row not yet inserted. Defer to S10 sprint-wrap or M1 wrap. Pass 2 doc explicitly notes the defer.
- **`docs/sessions/M1-S7-prep.md`** — lazy-creates at S7 dispatch; should inherit carry-over hitches from Pass 2 placement table (8-5, 8-1, 8-2, C-7 + 4 derivations: windowClosed, targetReached, goalMet, cycleWindow). Auto-handled at S7-prep lazy-create — flag only.

No `data-model.md` / `ui-map.md` / `NORTHSTAR.md` / `decisions/` drift from Pass 2 itself (audit output is sprint-planning, not lock-shifting).

## Suggested startup prompt for new chat

> Run `/pm-sprint-start M1-S6.10` against F1-F5 scope: F1 `archiveItem({cascade})` handler API; F2 `appliesTo` union vs intersection HEAVY decision walk (dec-0013 open_specific; `/pm-decision-explore`); F3 tapDispatcher `pd-tap` allowed_kinds fix (`/pm-decision-explore`; `src/db/tapDispatcher.ts:90-95` vs `migration_008b:28`); F4 end-to-end phone-test reset (CR8 re-establish, ~1mo dogfood gap close); F5 widget-stub dogfood gate (drawer screen `type='widget'`, same list rendered home + widget w/ `list-cascade-complete-on-mark-done` setting diff per surface; validates `uiSettingsResolver` per-(surface × item) chain end-to-end). Load order: `docs/superpowers/specs/2026-05-17-m1-s6-10-audit-output.md` (Pass 1 + Pass 2 — canonical sprint input) → `docs/sessions/M1-S6.10-prep.md` (gate FULLY SATISFIED per Pass 2) → `docs/superpowers/specs/2026-05-16-m1-s6-foundation-split-design.md` `§Amendments 2026-05-17` → standard project context (CLAUDE.md, CONTEXT.md §3+§7, NORTHSTAR.md, invariants.md) → open ADRs (dec-0013, 0014, 0016, 0019, 0020). Audit conversation `data-model-rebuild` permanently wrapped 2026-05-17 — do NOT `/pm-conversation-resume`.
