---
id: 0027
title: Workflow-skills template uses opt-in pack model for archetype-specific skills
date: 2026-05-14
status: accepted
summary: claude-project-template ships 19 pm-* skills in 3 archetype packs; core always installs, conversation and dogfood are opt-in and stripped at bootstrap when off.
key_locks:
  - "Skills cluster into 3 packs by archetype-coupling: Core (always ships), Conversation (per-thread multi-chat session docs), Dogfood (runtime-friction log)."
  - "Bootstrap-time strip vs ship-but-disable: /init-project deletes pack skill dirs + corresponding docs + hook entries when pack OFF (cleanest working tree; no runtime self-disable logic in skills)."
  - "Mustache section blocks {{#packs.X}}…{{/packs.X}} gate rendered content in 4 pack-aware files: pm, pm-help, pm-in-flight, workflow.template.md."
  - "Init-project Q10 (conversation pack) default Y; Q11 (dogfood pack) default = (runtime_gate.mode != none)."
  - "Brainstorm + user-story skills stay in core (not a separate narrative pack) — brainstorm feeds user-stories + backlog, treating them as one flow."
  - "Pack count = 3 (not all-in single bundle, not per-skill custom subset). 3-pack clustering matches archetype-coupling boundaries; per-skill toggles would be overkill."
open_specifics:
  - "Cross-platform hooks: the conversation pack wires hold-this.ps1 which is PowerShell-only. Bash port queued mentally, not on plan."
  - "Upgrade story for downstream projects: explicit no-auto-pull — manual cherry-pick when template improves. Build /upgrade-template only if pain emerges."
affected_files:  # cross-repo — this ADR's locks land in claude-project-template, not TilesApp
  - "claude-project-template/.claude/skills/init-project/SKILL.md — Q10/Q11 pack toggles + Step B.5 pack strip + B.7 pack-aware rendering"
  - "claude-project-template/.claude/skills/pm/SKILL.md — {{#packs.X}} gating on pack-conditional routes"
  - "claude-project-template/.claude/skills/pm-help/SKILL.md — {{#packs.X}} gating on the skill catalog listing"
  - "claude-project-template/.claude/skills/pm-in-flight/SKILL.md — {{#packs.X}} gating on conversation + dogfood sections"
  - "claude-project-template/docs/workflow.template.md — pack-gated rules sections"
  - "claude-project-template/.claude/project.yml schema — packs.{conversation,dogfood}: bool; template_version 2.0"
sprint: (template work, not a TilesApp sprint)
revisit_at: post-second-project-bootstrap
north_stars: [1, 3]
---

<!-- HOW TO READ: current state = everything ABOVE the "HISTORY-BELOW" marker.
     Cheapest: grep frontmatter (summary / key_locks).
     Deeper: grep -n HISTORY-BELOW <file>  ->  Read with limit = (markerLine - 1).
     Below the marker is append-only history; read only for "why did this change". -->

> **Writer:** `/pm-decision-explore`. Don't hand-edit — skill manages frontmatter + status transitions. Direct edits drift the corpus.

## What's being decided

How to cluster the 19 pm-* workflow skills in `claude-project-template` so a downstream project can install only what its archetype needs — without forking the template or shipping dead skill files.

## Why now

Template v1 (2026-05-13) shipped 7 skills (3 sprint + 3 conversation + 1 bootstrap) as a single all-in bundle. Adding the remaining ~12 pm-* skills from main TilesApp's full PM ecosystem raised the question: do all 19 ship to every project? Some are project-archetype-specific:

- `pm-dogfood-*` requires a runtime gate (mobile / web / CLI with friction surface). Pure-library projects don't dogfood.
- `pm-conversation-*` requires multi-chat threading. Single-chat-scope projects (one-off scripts, small releases) don't need it.
- The "narrative" family (`pm-brainstorm-*`, `pm-user-story-*`) is universally useful — every project benefits from a brainstorm queue and user-story doc, even libraries.

User flagged this directly: "Conversation handoff is more of a 'pack'. I wouldn't separate user stories and brainstorm — brainstorm feeds user stories and backlog. That's a distinct flow."

## Options considered

### A — All-in single bundle (rejected)

- App: every project gets all 19 skills + 4 doc-spine files at bootstrap.
- Data: simpler `/init-project` (no Q10/Q11), same render for every project.
- North star fit: tensions NS-1 ("Earn complexity") — a CLI project carrying `pm-dogfood-*` it never fires is dead weight in `/pm-help` and `/pm-in-flight`.
- Tradeoff: smaller `/init-project` skill, but worse downstream signal-to-noise.

### B — 3-pack opt-in (selected)

- App: `/init-project` asks Q10 (conversation pack Y/N) + Q11 (dogfood pack Y/N). Unselected pack dirs + docs get deleted at bootstrap; pack-aware Mustache sections strip from rendered output.
- Data: 3 packs by archetype-coupling — Core (13 skills + 4 docs, always), Conversation (4 skills, default ON), Dogfood (2 skills + 1 doc, default = runtime_gate.mode != none).
- North star fit: aligns with NS-1 (don't ship complexity that wasn't earned for THIS project) AND NS-3 (Reusable/modular — packs are the natural reuse boundary).
- Tradeoff: `/init-project` Step B.5 (Mustache section processing) is a new ~30-line responsibility. Worth it for clean rendered output.

### C — Per-skill custom subset (rejected)

- App: `/init-project` asks Y/N for each of the 6 non-core skills individually (Q10–Q15).
- Data: maximum flexibility, minimum cohesion.
- North star fit: nothing positive — most users would say Y to all narrative + all dogfood OR all narrative + no dogfood; per-skill toggles offer no real difference from packs while adding 4-5 extra questions.
- Tradeoff: 4-5 extra bootstrap questions for no gain in real-world flexibility.

## Decision

Option B. 3-pack opt-in model: Core (always) + Conversation (opt-in, default Y) + Dogfood (opt-in, default = `runtime_gate.mode != none`).

## Reasoning

NS-1 (Earn complexity) wins by gating archetype-specific skills behind opt-in toggles — a Go CLI project doesn't carry `pm-dogfood-*` files it'll never use. NS-3 (Reusable/modular) is honored: the pack boundaries match the natural archetype coupling, so the 3 clusters are the right reuse boundary. Per-skill subset selection (option C) was overkill — real users cluster their needs at the archetype level (mobile / web / CLI / pure-library), not the skill level.

The user explicitly redirected from a 4-pack model (which split brainstorm + user-story into a separate "narrative" pack) to the 3-pack model: brainstorm feeds user-stories and backlog, so they belong in core as one flow. This was the load-bearing redirect — kept the narrative family universal, gated only the truly archetype-specific clusters.

## Consequences

**Locks:**
- Template repo now has Mustache section blocks. Future skill additions that touch pack-conditional surfaces must use the same syntax (`{{#packs.X}}…{{/packs.X}}` on standalone lines).
- `project.yml` schema includes `packs.{conversation, dogfood}: bool`. Template-version bumped to 2.0.
- `/init-project` Q-count = 11 (was 9). Adding more pack toggles is straightforward but each adds a Q.

**Forecloses:**
- Pre-bootstrap pack changes only. Downstream projects can't toggle a pack ON/OFF post-bootstrap without manually editing `project.yml` AND re-running substitution AND adding/removing skill dirs. Acceptable: pack selection is a one-time archetype choice.

**Leaves open:**
- Pack count is currently 3. If a new archetype-coupled skill family emerges (e.g., "deployment" pack for projects with staging environments), add a 4th pack toggle. Cheap to extend.
- The `runtime_gate.mode != none` heuristic for Q11 default is a hint, not a rule. CLI projects with `cli-smoke` gates might still want dogfood (capture fixture-failure friction during real use). User can override Q11 default.

## Notes

- Implementation plan (not cherry-picked into this repo — read from the recovery branch): `git show 6e18806:docs/superpowers/plans/2026-05-14-workflow-skills-template-v2.md`.
- Smoke-tested across 4 profiles (mobile-full / web-conv-dogfood / cli-conv-only / library-core-only) on 2026-05-14. All green.
- Template repo HEAD at decision time: `35cb285` — verified 2026-07-26 to still be an ancestor of template HEAD `4713873`, i.e. the pack model is live, not superseded.
- Related: this decision lives in TilesApp's `docs/decisions/` because TilesApp is where the template's PM ecosystem originated. Future template decisions can live in the template repo itself once it has its own ADR structure (`docs/decisions/0000-template.md` ships in the template).

<!-- HISTORY-BELOW :: current state ends above this line -->
## History
(append-only, newest last)

### 2026-07-26 — recovered from abandoned branch; renumbered 0020 → 0027
Written 2026-05-14 on `claude/silly-mirzakhani-ad8041` (tip `6e18806`), a worktree branched from `146048c` when the repo had only 6 ADRs. It never merged, so the decision shipped in `claude-project-template` while its written record stayed orphaned — `PM-SKILL-UPDATE-PLAN.md` §4 later had to reconstruct the `project.yml` schema by inference ("Inferred values (verify each before writing)"), and its Q8 asks a question this ADR's `key_locks` already answer.

`0020` was genuinely next-free on 2026-05-14; `main` claimed it independently two days later (`e2cab6f`, `0020-ui-object-storage.md`). Renumbered to the next free slot, `0027`.

Retrofitted to the two-zone format on recovery (HOW-TO-READ comment, `HISTORY-BELOW` marker, `## History`) and given the now-mandatory `affected_files` block, which post-dates the original. Body text above the marker is otherwise as written 2026-05-14, except the `## Notes` implementation link, repointed at the branch SHA since the four companion files (2 plans, 1 design spec, 1 handoff) were deliberately not cherry-picked — they carry stale bookkeeping (0/58 checkboxes, single-file `docs/user-stories.md`, `docs/backlog.template.md`, "19 skills" when TilesApp has 21).
