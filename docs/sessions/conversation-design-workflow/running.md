# Conversation: design-workflow

Started: 2026-05-18
Parent: ../conversation-design-rework-plan/running.md

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The five sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` / `## Working artifact` are expected as the conversation evolves.

---

## State

Side-quest from `conversation-design-rework-plan`. Scope: how design handoffs from Claude Design get organized so future agents (and Nick) can find canonical surfaces without spelunking through exploration variants.

**Surfaced problem (parent thread, 2026-05-18):** `docs/design/project/` accumulated ~30 untracked design files across ~6 surfaces. Within each surface, multiple competing exploration variants survived past the lock decision — Flow A and Flow B both shipped in `builder-flows.jsx`, V1/V2/V3 dashboard sketches lived in `directions.jsx` long after D2 was canonical, drawer-explorations.jsx kept 4 abandoned variants. Cleanup pass needed manual audit + decision-by-decision triage. No "canonical lock" signal in design files themselves — future agents have no fast way to know which artboard won.

**Open questions to work through here:**
- Where does "which design is canonical" get recorded? Options surfaced in parent: (a) update `docs/design/project/CLAUDE.md` §2 canonical list on every lock, (b) `/explorations/` subfolder convention w/ promotion ritual, (c) filename suffix like `[FINAL]`, (d) per-surface ADR mini-locks.
- Whose job is it? Claude Design (handoff template addition) vs Nick (post-handoff cleanup) vs `/pm-sprint-start` (audit if last sprint shipped a design bundle).
- Enforcement — what catches a lapse? Today: nothing. Lapse → parallel options accumulate → eventually need an audit pass like the one just done.
- Does this couple to `/pm-decision-explore` — should every UI lock that picks between drawn variants spawn an ADR, even cosmetic ones?
- Cost/value — is the rule worth the friction it adds to Claude Design handoffs?

**Recommendation already on the table (rejected by user for now — wanted to spin into own thread):** add rule to Claude Design handoff prompt: "if shipping a FINAL direction chosen from N exploration variants, update `docs/design/project/CLAUDE.md` §2 canonical list AND delete/move rejected variants in same handoff." Lightweight, no new conventions, leverages existing canonical-list discipline.

**Couples to:**
- `docs/workflow.md` (operational rules) — handoff hygiene may belong here
- `docs/design/project/CLAUDE.md` (design subproject) — current canonical list lives here
- `/pm-sprint-start` skill — could add design-bundle reconciliation audit
- parent `conversation-design-rework-plan` — symptom that triggered this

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
