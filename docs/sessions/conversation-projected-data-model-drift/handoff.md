# Conversation handoff: projected-data-model-drift

Wrapped: 2026-05-16 (permanent)
Running doc: `docs/sessions/conversation-projected-data-model-drift/running.md`
Side-quest of: `conversation-brainstorm-status-drift-audit`

---

## What's done

- **Path (a) chosen: deleted `docs/data-model-s6.5-projected.md`** (commit `8353162`, 385 lines removed). File was orphaned in governance (zero inbound references), stale since creation 2026-05-12 (`8d953bb`), never updated through 5 sets of ADR landings.
- **Diagnosis: real failure mode = "forgot to update X."** Audit of every alternate strategy (manual regen, parallel changelog, event-source reframe, hook reminders) showed each swaps "forget file A" for "forget file B" — same root cause. Only path (a) breaks the failure mode by removing the failure surface.
- **Dogfood detour completed + pruned.** Built changelog v1 (git-diff-based, 6 rows, lumped by commit), changelog v2 (`key_locks:`-based, 32 rows at per-lock granularity), regex regenerator script (98ms, 70% clean output). All proved the event-source reframe was overengineered for this problem. Artifacts deleted; reasoning kept in running.md for audit.
- **Visual viewing question handled in-place.** Mermaid + DBML already live inside `data-model.md` (Maintenance contract line 5, verified updates at `f41da69` touched Mermaid line 18 + DBML lines 91-92 + blurbs in same commit). Clean post-S6.5 visual on demand via dbdiagram.io paste OR mental tag-filter. No persistent file needed.
- **schema-dbml-adoption contract clarification:** the handoff's "major architecture → separate file" rule (line 17) and its inline status-note convention (`S6.5 NEW` / `S6.5 RESHAPED` etc., same line) are not equal-weight — the status-note convention is the LIVE mechanism, the separate-file rule was the carve-out it superseded. The projected file resurrected silently in `8d953bb` exploited the ambiguity. Resolution reaffirms the live mechanism.

## What's next

Thread complete. Optional follow-ups (separate threads, not blocking):

1. **Amend `workflow.md` or write small governance ADR** to make the "single-source-of-truth for schema docs" rule explicit. Currently the rule lives only in `schema-dbml-adoption` handoff (not an ADR) — discoverable but not load-bearing. Drift flag surfaced (see below); user call.
2. **Resume parent thread `brainstorm-status-drift-audit` walk #4-#9.** Side-quest done; parent continues.

## Files touched

- `docs/data-model-s6.5-projected.md` — DELETED (orphan stale file)
- `docs/sessions/conversation-projected-data-model-drift/running.md` — NEW; State block carries full retro-open context + resolution block
- `docs/sessions/conversation-projected-data-model-drift/handoff.md` — this file
- `docs/sessions/conversation-brainstorm-status-drift-audit/running.md` — Children link added (side-quest registration)

## Files to read first (next agent)

If picking up this corpus or auditing the resolution:

1. **This handoff** — terse summary.
2. **`docs/sessions/conversation-projected-data-model-drift/running.md` §State** — full diagnosis + Path (a)-vs-(b) audit + resolution block.
3. **`docs/data-model.md` header (lines 1-63)** — Maintenance contract + status-note convention; the live mechanism that obsoletes the deleted file.
4. **`docs/sessions/conversation-schema-dbml-adoption/handoff.md`** — origin of both the contract and the separate-file carve-out; relevant for understanding why the resolution does not contradict the locked precedent.

## Key locked conventions / decisions

- **`docs/data-model.md` is the single schema source-of-truth.** Mermaid + DBML + entity blurbs live there. No parallel "projected" / "proposed" files.
- **Inline status notes carry the proposed-vs-current distinction.** `S6.5 NEW` / `S6.5 RESHAPED` / `S6.5 +col` / `S6.5 RENAMED` / `S6.5 SCOPE NARROWED` / `PROPOSAL` / no-note=current-locked-production. Reader filters by tag. Sprint-close strips tags as mechanical cleanup.
- **Visual viewing = inline Mermaid OR dbdiagram.io paste of the DBML block.** Both reflect current+proposed mixed; clean view on demand by filtering tagged lines.
- **The failure-mode-removal principle:** when an artifact requires discipline to maintain in parallel with the source of truth, deleting the artifact is a stronger fix than adding tooling/hooks/reminders to maintain it. Applies here; applies anywhere the same shape recurs.

## Out of scope (queued separate)

- **Governance ADR formalizing the single-source-of-truth rule** — drift flag below; user call whether to write or leave as-is.
- **Workflow.md tweak to surface the inline status-note convention** — drift flag below; user call.
- **Brainstorm-queue audit walks #4-#9** — back to parent thread `brainstorm-status-drift-audit`.
- **Dogfood changelog v2 artifact (32 rows at `key_locks:` granularity)** — pruned; if a future thread wants per-lock schema delta tracking, this convo's running.md shows the shape that worked and the build cost (~12 min hand-curation, < 1s if scripted from frontmatter).

## Affected-files verification (Pillar 3)

No ADRs locked / amended / drafted during this thread. Audit vacuous.

Totals: 0 landed / 0 missed / 0 partial. Permanent wrap unblocked.

## Drift flags surfaced

- `docs/decisions/` — **rule "data-model.md = single schema source-of-truth; no parallel projection files" reaffirmed but not formalized as an ADR.** Currently lives only in `schema-dbml-adoption` handoff (line 17) and now in this convo's running.md. Discoverable but not load-bearing on canonical-doc indexes. Candidate amendment to a future workflow-meta ADR OR small new governance ADR. Surface only — not auto-written.
- `docs/workflow.md` — **inline status-note convention not explicit in the wrap-time drift-check list (line 102) or the doc/skill catalog (line 32).** `data-model.md` is named as drift-flag target, but the inline-tag convention that makes single-file-source viable is not documented there. Candidate one-line addition. Surface only.

## Suggested startup prompt for new chat

> `projected-data-model-drift` permanent-wrapped 2026-05-16. `docs/data-model-s6.5-projected.md` deleted; `docs/data-model.md` is the single schema source-of-truth with inline `S6.5 NEW` status notes carrying proposed shape. If picking up: (a) parent thread `brainstorm-status-drift-audit` resumes walks #4-#9; (b) two optional governance follow-ups in `docs/sessions/conversation-projected-data-model-drift/handoff.md` §"Drift flags surfaced" (workflow.md tweak + governance ADR candidate) — not blocking. See running.md §State for full diagnosis + dogfood detour findings.
