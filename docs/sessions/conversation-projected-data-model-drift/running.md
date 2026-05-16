# Conversation: projected-data-model-drift

Started: 2026-05-15
Parent: ../conversation-brainstorm-status-drift-audit/running.md

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The five sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` / `## Working artifact` are expected as the conversation evolves.

---

## State

**Topic:** Resolve orphan status of `docs/data-model-s6.5-projected.md`. Decide: delete (honor original schema-dbml-adoption contract) vs formalize (re-justify + add governance).

**Retro-open context (this session, 2026-05-15):**

User asked whether recent data-model changes were fully applied to "pending data model for improved tracking." Investigation found:

1. **Canonical `docs/data-model.md`** is current — carries ADR 0019 (occurrence-as-item: `kind` enum, `original_slot`, `templates` side table), dec-0014 Amendment 2026-05-14 (`cardinality` DROPPED → `allowed_kinds` + `defaulted_active_kinds`), dec-0016 Amendment 2026-05-14 (lineage dual-purpose), dec-0017 8-entry picker, payload extension to field_set. Status-notes inline (`S6.5 NEW` / `S6.5 RESHAPED` / etc.) per schema-dbml-adoption convention.

2. **Pending `docs/data-model-s6.5-projected.md`** is STALE. Last touched 2026-05-12 (commit `8d953bb canonical-docs catch-up: cross-convo drift reconciliation`). 5 sets of changes landed since but never propagated:
   - ADR 0019 — zero references (no `kind`, no `original_slot`, no `templates` table, no UNIQUE partial idx)
   - dec-0014 Amendment 2026-05-14 — still ships old `cardinality: per_item | per_event` (line 162). Contradicts canonical line 181 (`allowed_kinds`)
   - dec-0016 Amendment 2026-05-14 — lineage dual-purpose missing
   - dec-0014 payload extension — still says "field_set events have payload IS NULL" (line 202)
   - pd-logged_at collapse / storage unification — still lists 3 per_event occurrence-override pds (`pd-occurrence_actioned_at` / `_skip` / `_note`) as pending

3. **File is orphaned in governance:**
   - `grep "projected"` across `docs/` returns ONLY the file's own self-references (lines 3, 61, 385). Zero inbound references from ADRs, workflow.md, CLAUDE.md, CONTEXT.md, any handoff doc, any running doc.
   - Created in single bulk commit `8d953bb` (2026-05-14). Commit msg names it as a delta target but no convo doc explains its purpose or refresh contract.
   - Only self-stated policy = footer line 385: *"Regenerate after sprint close."* Origin of that rule = unsourced.
   - Never touched since creation (one commit, file lifetime).

4. **Conflict w/ existing locked contract:** `conversation-schema-dbml-adoption` (2026-05-11, perm-wrap) locked the maintenance contract for `data-model.md` (one-file structure, status-notes inline, "update in same commit as each migration"). Handoff line 13: *"Standalone drafts merged + deleted: `docs/schema.dbml`, `docs/schema-implicit-refs.md`, `docs/data-model-proposed.md` — all folded into `data-model.md`."* Line 17: *"Major architecture proposals get a separate file (e.g. `schema-proposed.dbml`); minor proposals stay inline. Git diff carries change history — no parallel 'what changed' surface."*

   The projected doc is exactly the kind of parallel surface that contract eliminated. Resurrected silently in `8d953bb` under a new name without ADR, convo doc, or amendment.

5. **Not a Pillar 3 (drift-system-pillars) failure:** No ADR's `affected_files:` manifest lists the projected doc (`grep -l data-model-s6.5-projected docs/decisions/*.md` = 0 hits). Even if dec-0014 / dec-0016 / dec-0019 had manifests (they don't; predate Pillar 1), none would have caught this. Pillar 3 system working as designed — file simply not in scope.

**User instinct:** remembered "we set new rules around maintaining better history of changes to prevent drift" and assumed those rules covered this file. Likely conflation w/ schema-dbml-adoption (canonical-doc maintenance contract) + drift-system-pillars (Pillars 1-4 meta system). Neither convo created or governs the projected doc.

**Two coherent paths surfaced (not yet decided):**

- **(a) Honor schema-dbml-adoption contract.** Delete `data-model-s6.5-projected.md`. Status-notes inline on canonical `data-model.md` already cover all S6.5 deltas — verified: `kind`, `original_slot`, `templates`, `allowed_kinds` all carry `S6.5 NEW` tags. No information lost.

- **(b) Re-justify projected as distinct purpose.** Clean post-S6.5 snapshot, no status notes, easier to read as "what we're building toward." Then formalize: write an ADR (or amendment) declaring it; add `affected_files` entries on dec-0019 / dec-0014 / dec-0016 (or future ADRs) to bring it under Pillar 3 verification gate; OR write a wrap-hook / regenerate-on-sprint-close skill.

**Open:**
- Which path? (a) delete vs (b) formalize.
- If (b): what's the distinct purpose that earns the parallel surface? Reading ergonomics alone, or something stronger?
- If (b): governance shape — ADR, amendment, workflow.md rule, or skill?
- If (b): refresh trigger — sprint close, ADR lock, manual?

**Gates:** none (decision-only thread; no upstream blocker).

---

## Parked

_(none)_

---

## Drafts

_(none yet — option (a) / (b) framing in State block; promote here when shape iterates)_

---

## Working artifact

_(none — decision-only thread until path picked. If (a): no artifact, just delete + git commit. If (b): governance ADR draft will land here.)_

---

## Held

_(none)_
