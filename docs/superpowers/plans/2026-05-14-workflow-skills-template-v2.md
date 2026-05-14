# Workflow Skills Template — v2 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Expand the `claude-project-template` repo from the v1 baseline (3 sprint/decision + 3 conversation skills, no `pm-` prefix) to a full 19-skill PM workflow stack mirroring main TilesApp's `.claude/skills/pm-*` ecosystem — with `pm-` prefix restored, opt-in packs for archetype-specific skills, and matching doc-spine.

**Architecture:** Same hybrid template model as v1 — generic skills + doc-spine stubs, one-shot Mustache substitution at bootstrap via `/init-project`, no runtime config-loading. v2 adds a **pack toggle** layer to `/init-project` so codebase-only or no-runtime-gate projects can opt out of skills that don't apply.

**Pack model (3 packs, 19 skills total):**

| Pack | Skills | Doc-spine | Always ships? |
|---|---|---|---|
| **Core** | pm, pm-help, pm-in-flight, pm-sprint-{start,wrap,plan-add}, pm-decision-explore, pm-backlog-{add,explore}, pm-brainstorm-{add,explore}, pm-user-story-{add,explore} (13 skills) | `docs/workflow.md`, `docs/brainstorm-queue.md`, `docs/user-stories.md`, `docs/backlog.md`, `docs/NORTHSTAR.md`, `docs/milestone-plan.md`, `docs/decisions/0000-template.md`, `docs/sessions/` | yes |
| **Conversation** | pm-conversation-{start,resume,wrap}, pm-hold-this (4 skills) | adds `## Held` section behavior to running.md; relies on `hold-this.ps1` hook | opt-in (default ON) |
| **Dogfood** | pm-dogfood-{add,triage} (2 skills) | `docs/dogfooding-log.md` | opt-in (default ON if `runtime_gate.mode ≠ none`) |

**Plus:** `init-project` bootstrap skill (self-deletes after run). Total skill dirs: 20 in template, 13-19 in downstream project.

**Why these clusters:**
- Narrative skills (brainstorm + user-story) are in core because brainstorm feeds user-stories and backlog — they're one flow, not separable.
- Conversation skills are a clean opt-out for projects that won't run multi-chat threads.
- Dogfood skills are coupled to `runtime_gate ≠ none`; pure-lib / pure-CLI / no-UX projects skip them.

**Tech stack:** PowerShell hooks (Windows host), Markdown skill definitions, Git, GitHub. No build step. No package manager. Manual smoke test.

**Source spec:** `docs/superpowers/specs/2026-05-13-workflow-skills-template-design.md` (v1) — this v2 plan extends it.
**v1 plan:** `docs/superpowers/plans/2026-05-13-workflow-skills-template.md` — superseded by this doc for any incomplete work; T17 (mentioned but never executed) is realized here.

**Working directory:** `C:/Users/NickWork/Code/claude-project-template/` for all tasks unless otherwise stated.

---

## Substitution reference (v2)

All new placeholders introduced for v2. v1 placeholders (project_name, unit_label, unit_prefix, context_doc, milestone_format, tech_stack, test_cmd, runtime_gate.{mode,description}, critical_rules.*) still apply.

| Placeholder | Source key in project.yml | Default | Notes |
|---|---|---|---|
| `{{project.packs.conversation}}` | `packs.conversation` | `true` | Bool; gates conversation skills + hook wiring |
| `{{project.packs.dogfood}}` | `packs.dogfood` | derived | `true` if `runtime_gate.mode ≠ none`, else `false` |
| `{{project.paths.workflow_doc}}` | `paths.workflow_doc` | `docs/workflow.md` | Canonical routing doc, referenced by `/pm` + `/pm-help` |
| `{{project.paths.brainstorm_queue}}` | `paths.brainstorm_queue` | `docs/brainstorm-queue.md` | |
| `{{project.paths.user_stories}}` | `paths.user_stories` | `docs/user-stories.md` | |
| `{{project.paths.backlog}}` | `paths.backlog` | `docs/backlog.md` | |
| `{{project.paths.dogfooding_log}}` | `paths.dogfooding_log` | `docs/dogfooding-log.md` | Only present if dogfood pack |
| `{{project.paths.decisions}}` | `paths.decisions` | `docs/decisions/` | Trailing slash convention |
| `{{project.paths.northstar}}` | `paths.northstar` | `docs/NORTHSTAR.md` | |
| `{{project.paths.milestone_plan}}` | `paths.milestone_plan` | `docs/milestone-plan.md` | |
| `{{project.paths.sessions_dir}}` | `paths.sessions_dir` | `docs/sessions` | No trailing slash (concat-friendly) |
| `{{project.paths.holds_dir}}` | `paths.holds_dir` | `.claude/holds` | Hook buffer location |
| `{{project.paths.session_prep_dir}}` | `paths.session_prep_dir` | `docs/sessions` | Same as sessions_dir for now; broken out for future divergence |

**Removed/rewritten (not parameterized):**
- "6 north stars" / "6 principles" → rewrite to "the north stars" (drop count entirely)
- `docs/data-model.md` / `docs/ui-map.md` references → use the existing `structural_docs` list mechanism from v1 plan T4 (look up `.claude/project.yml#structural_docs` at runtime; empty = skip)
- Story examples like "Migraine tracking and reporting" → generic phrasing like "the user-story you want to refine"

---

## Updated `project.yml` schema (v2)

```yaml
template_version: "2.0"

must_enter:
  project_name: "..."
  unit_label: "..."
  unit_prefix: "..."
  context_doc: "..."

seeded_commonly_changed:
  milestone_format: "..."
  tech_stack: "..."
  test_cmd: "..."
  runtime_gate:
    mode: "..."
    description: "..."
  structural_docs: []         # populated via /pm-decision-explore over time
  critical_rules:
    migrations_append_only: 5
    one_feature_per_unit: 8

packs:
  conversation: true          # opt-in at bootstrap; default true
  dogfood: true               # opt-in at bootstrap; default = (runtime_gate.mode != none)

paths:
  workflow_doc: "docs/workflow.md"
  brainstorm_queue: "docs/brainstorm-queue.md"
  user_stories: "docs/user-stories.md"
  backlog: "docs/backlog.md"
  dogfooding_log: "docs/dogfooding-log.md"
  decisions: "docs/decisions/"
  northstar: "docs/NORTHSTAR.md"
  milestone_plan: "docs/milestone-plan.md"
  sessions_dir: "docs/sessions"
  session_prep_dir: "docs/sessions"
  holds_dir: ".claude/holds"

unlikely_to_change:
  placeholder_syntax: "mustache"
  hook_paths_relative: true
```

---

## Updated `/init-project` flow (v2)

**Question order** — Q1-Q9 unchanged from v1, Q10-Q11 new:

10. **Conversation pack?** Y/N. Default Y. Adds pm-conversation-{start,resume,wrap} + pm-hold-this + wires `hold-this.ps1` hook in settings.json. N strips all four + drops the hook entry.

11. **Dogfood pack?** Y/N. Default = `(runtime_gate.mode != none)`. Adds pm-dogfood-{add,triage} + `docs/dogfooding-log.md`. N strips both + the doc.

**Bootstrap steps** — Steps A-F from v1 plus:

- **Step B.5 — Strip unselected packs.** After substitution + before file renames:
  - If `packs.conversation == false`: delete `.claude/skills/pm-conversation-*/`, `.claude/skills/pm-hold-this/`, remove `hold-this.ps1` hook entry from `settings.json` (keep `chunk-discipline.ps1`).
  - If `packs.dogfood == false`: delete `.claude/skills/pm-dogfood-*/`, delete `docs/dogfooding-log.md.template`.
- **Step B.7 — Pack-aware doc rendering.** When rendering `docs/workflow.md`, prune skill rows + "If you want to do X" rows + Structural-doc rows whose pack is OFF. When rendering `pm-in-flight`, prune sections.

---

## File structure (v2 target)

```
claude-project-template/
├── README.md                                       # updated for packs (T18)
├── QUICKSTART.md                                   # updated for packs (T18)
├── CLAUDE.md                                       # template's OWN — unchanged
├── CLAUDE.md.template                              # downstream rules — minor edit for pm- prefix
├── CONTEXT.md.template                             # unchanged
├── .gitignore                                      # unchanged
├── .claude/
│   ├── settings.json                               # unchanged (hooks wired)
│   ├── hooks/
│   │   ├── chunk-discipline.ps1                    # unchanged
│   │   └── hold-this.ps1                           # unchanged
│   └── skills/
│       ├── pm/                                     # NEW (T15)
│       ├── pm-help/                                # NEW (T15)
│       ├── pm-in-flight/                           # NEW (T15) — pack-aware
│       ├── pm-sprint-start/                        # REPLACES start-sprint (T3)
│       ├── pm-sprint-wrap/                         # REPLACES wrap-sprint (T4)
│       ├── pm-sprint-plan-add/                     # NEW (T6)
│       ├── pm-decision-explore/                    # REPLACES decision (T5)
│       ├── pm-backlog-add/                         # NEW (T7)
│       ├── pm-backlog-explore/                     # NEW (T8)
│       ├── pm-brainstorm-add/                      # NEW (T9)
│       ├── pm-brainstorm-explore/                  # NEW (T10)
│       ├── pm-user-story-add/                      # NEW (T11)
│       ├── pm-user-story-explore/                  # NEW (T12)
│       ├── pm-conversation-start/                  # RENAMED from conversation-start (T2)
│       ├── pm-conversation-resume/                 # RENAMED from conversation-resume (T2)
│       ├── pm-conversation-wrap/                   # RENAMED from conversation-wrap (T2)
│       ├── pm-hold-this/                           # NEW (T13)
│       ├── pm-dogfood-add/                         # NEW (T14)
│       ├── pm-dogfood-triage/                      # NEW (T14)
│       └── init-project/                           # UPDATED (T17)
└── docs/
    ├── NORTHSTAR.template.md                       # unchanged
    ├── workflow.md.template                        # NEW (T16) — canonical routing
    ├── milestone-plan.template.md                  # unchanged
    ├── backlog.template.md                         # unchanged
    ├── brainstorm-queue.md.template                # NEW (T16)
    ├── user-stories.md.template                    # NEW (T16)
    ├── dogfooding-log.md.template                  # NEW (T16) — pruned if dogfood pack off
    ├── decisions/
    │   └── 0000-template.md                        # unchanged
    └── sessions/.gitkeep                           # unchanged
```

---

## Tasks

### Task 1: Restore `pm-` prefix on 3 conversation skills

**Files:**
- Rename: `.claude/skills/conversation-start/` → `.claude/skills/pm-conversation-start/`
- Rename: `.claude/skills/conversation-resume/` → `.claude/skills/pm-conversation-resume/`
- Rename: `.claude/skills/conversation-wrap/` → `.claude/skills/pm-conversation-wrap/`

These were ported in v1 T16 but renamed without prefix. Reversing.

- [ ] **Step 1: Rename dirs.** Use `git mv` to preserve history.
- [ ] **Step 2: Edit each SKILL.md** — update `name:` frontmatter from `conversation-X` → `pm-conversation-X`. Update any internal `/conversation-start` / `/conversation-resume` / `/conversation-wrap` references to the prefixed form.
- [ ] **Step 3: Update cross-refs in `init-project/SKILL.md`** — any references to `conversation-X` in the file-inventory or substitution list become `pm-conversation-X`.
- [ ] **Step 4: Update `QUICKSTART.md`** — `/conversation-start` scenarios become `/pm-conversation-start` etc.
- [ ] **Step 5: Commit.** `feat: restore pm- prefix on conversation skills`

---

### Task 2: Replace old sprint/decision skills with newer pm-* versions

**Files:**
- Replace contents of: `.claude/skills/start-sprint/SKILL.md` → port from TilesApp's `pm-sprint-start/SKILL.md` + parameterize
- Replace contents of: `.claude/skills/wrap-sprint/SKILL.md` → port from TilesApp's `pm-sprint-wrap/SKILL.md` + parameterize
- Replace contents of: `.claude/skills/decision/SKILL.md` → port from TilesApp's `pm-decision-explore/SKILL.md` + parameterize
- Rename dirs after content swap: `start-sprint` → `pm-sprint-start`, `wrap-sprint` → `pm-sprint-wrap`, `decision` → `pm-decision-explore`.

The newer TilesApp pm-* versions are richer than the older versions currently in the template. Wholesale replace (not merge).

**Hotspot reference** for each — see investigator output appended to handoff thread. Apply Mustache placeholders per the substitution reference table (v1 + v2 keys).

- [ ] **Step 1: pm-sprint-start.** Copy from TilesApp. Apply placeholders. Pay extra attention to:
  - L91 "6 principles" → rewrite to "the north stars" (drop count)
  - Tech-stack references (Expo, dev-client APK, sqlite, RN) → `{{project.tech_stack}}` for one-liner mentions; `{{project.runtime_gate.description}}` for "dev-client APK"
  - Pack-conditional sections: if a step references user-stories / brainstorm-queue, those are core; no gating needed. If it references conversation skill triggering, wrap in `{{#packs.conversation}}…{{/packs.conversation}}` Mustache section (or, simpler, leave as plain text since conversation pack is default-on and downstream user can prune manually if off).
- [ ] **Step 2: pm-sprint-wrap.** Heavier conversion (31 hotspots). Apply placeholders. Key tasks:
  - Replace tech-stack block per investigator L27 — `{{project.tech_stack}}` + `{{project.test_cmd}}`
  - Replace structural-doc enumeration in Step 3(f) per v1 plan T4 Step 5 (read `project.yml#structural_docs` at runtime)
  - Replace co-author line per investigator L168 → parameterize via NEW `{{project.git.coauthor}}` placeholder OR drop entirely (simpler — let user add Claude co-author manually per personal preference)
  - **Decision logged:** drop the co-author line from the template. Users add their own commit conventions per project. Less coupling, fewer placeholders.
  - Pack-conditional drift-flag sections: if `{{project.packs.conversation}}` is false, the conversation Parked-items wrap-check line is irrelevant — wrap in pack guard.
- [ ] **Step 3: pm-decision-explore.** Apply placeholders. Most-cited path is `docs/decisions/` → `{{project.paths.decisions}}`. NS references → drop "6" qualifier.
- [ ] **Step 4: Rename dirs.** `git mv` start-sprint → pm-sprint-start, etc.
- [ ] **Step 5: Verify placeholders.** `grep -nE "TilesApp|tsc --noEmit|Expo|React Native|dev-client APK|migrations/sqlite|src/screens|App\.tsx|app\.json|expo-|on the phone"` returns zero.
- [ ] **Step 6: Verify pm- references in cross-skill text.** Each SKILL.md should refer to OTHER skills by their pm- prefixed names (`/pm-decision-explore`, `/pm-sprint-wrap`, etc.).
- [ ] **Step 7: Commit per skill.** Three commits: `feat: replace start-sprint with pm-sprint-start (parameterized)` etc.

---

### Task 3: Port "clean" pm-* skills (6 new)

**Files:**
- New: `.claude/skills/pm-sprint-plan-add/SKILL.md`
- New: `.claude/skills/pm-backlog-add/SKILL.md`
- New: `.claude/skills/pm-backlog-explore/SKILL.md`
- New: `.claude/skills/pm-brainstorm-add/SKILL.md`
- New: `.claude/skills/pm-user-story-explore/SKILL.md`
- New: `.claude/skills/pm-hold-this/SKILL.md`

These have ≤1 hotspot each per the investigator survey. Copy + lightweight parameterization.

For each:
- [ ] **Step 1: Copy** from `C:/Users/NickWork/Code/TilesApp/.claude/skills/<skill>/SKILL.md`.
- [ ] **Step 2: Apply placeholders** — primarily path references (workflow_doc, brainstorm_queue, user_stories, backlog, decisions, northstar, milestone_plan, sessions_dir). For pm-hold-this: `holds_dir` placeholder.
- [ ] **Step 3: Verify** — no TilesApp-specific strings remain.
- [ ] **Step 4: Commit** — one commit per skill or one per pair (whichever cleaner).

---

### Task 4: Port "needs-rewrite" pm-* skills (2 new)

**Files:**
- New: `.claude/skills/pm-brainstorm-explore/SKILL.md` (18 hotspots)
- New: `.claude/skills/pm-user-story-add/SKILL.md` (15 hotspots — includes "Migraine" example)

These need careful rewrites in addition to placeholder swaps. Spec/plan owns the contract; investigator output gives line-level guide.

- [ ] **pm-brainstorm-explore Step 1: Copy + apply path placeholders** (brainstorm_queue ×3, user_stories, backlog, decisions ×3, northstar — see investigator L8, L34, L37, L38, L75, L110).
- [ ] **pm-brainstorm-explore Step 2: Rewrite "6 north stars" → "the north stars"** wherever phrased with a count.
- [ ] **pm-brainstorm-explore Step 3: Handle data-model.md / ui-map.md references** — use the `structural_docs` mechanism (v1 plan T4 Step 5 wording).
- [ ] **pm-user-story-add Step 1: Copy + apply path placeholders.**
- [ ] **pm-user-story-add Step 2: Genericize "Migraine" example** → e.g., "any in-progress story entry". Investigator L19 + L111.
- [ ] **pm-user-story-add Step 3: Apply M{X}-S{Y} + S{N} + unit_prefix placeholders** (investigator counts 3+3+3 instances; standard replace_all).
- [ ] **pm-user-story-add Step 4: Rewrite Expo references** — 4 mentions. Most likely tech-stack callouts in the user-story examples; drop them or use `{{project.tech_stack}}` for the one-liner mention.
- [ ] Verify + commit each.

---

### Task 5: Port dogfood pack (2 new)

**Files:**
- New: `.claude/skills/pm-dogfood-add/SKILL.md`
- New: `.claude/skills/pm-dogfood-triage/SKILL.md`

Both clean per investigator. Path placeholders only.

- [ ] **Step 1: Copy + apply** `{{project.paths.dogfooding_log}}`, `{{project.paths.user_stories}}`.
- [ ] **Step 2: Verify + commit.**

**Pack-skip implication:** these skills only exist in the rendered project if `packs.dogfood == true`. `/init-project` Step B.5 deletes them otherwise. No internal pack-conditional logic needed inside the skills themselves.

---

### Task 6: Port pack-aware skills (3 new)

**Files:**
- New: `.claude/skills/pm/SKILL.md`
- New: `.claude/skills/pm-help/SKILL.md`
- New: `.claude/skills/pm-in-flight/SKILL.md`

These are the **read-only meta** skills. They list / route / index OTHER skills. When a pack is OFF, the rendered text must NOT mention the missing skills.

**Strategy:** use Mustache `{{#packs.X}}…{{/packs.X}}` section blocks in the template. `/init-project` substitution engine renders these as include/exclude. Lines wrapped in `{{#packs.conversation}}…{{/packs.conversation}}` survive only if `packs.conversation == true`.

- [ ] **Step 1: Port `pm/SKILL.md`** — copy from TilesApp. Wrap conversation-related routing-table rows in `{{#packs.conversation}}…{{/packs.conversation}}`. Wrap dogfood rows in `{{#packs.dogfood}}…{{/packs.dogfood}}`. Parameterize `docs/workflow.md` → `{{project.paths.workflow_doc}}`.
- [ ] **Step 2: Port `pm-help/SKILL.md`** — copy + wrap the conversation skill block + dogfood skill lines in Mustache sections.
- [ ] **Step 3: Port `pm-in-flight/SKILL.md`** — read TilesApp version, identify conversation-section + dogfood-section blocks, wrap them in Mustache sections. **User-requested note:** add explicit comment in the SKILL.md (in a `## Pack notes` subsection) explaining: "Conversation section and Dogfood section only render if the corresponding pack is installed in this project; if missing, the section header is also stripped."
- [ ] **Step 4: Verify** — for each rendered output, check that pack-conditional blocks render correctly under both `packs.X == true` and `packs.X == false` scenarios (manual review of template before bootstrap).
- [ ] **Step 5: Commit per skill.**

---

### Task 7: Add doc-spine templates (4 new)

**Files:**
- New: `docs/workflow.md.template`
- New: `docs/brainstorm-queue.md.template`
- New: `docs/user-stories.md.template`
- New: `docs/dogfooding-log.md.template`

- [ ] **Step 1: `workflow.md.template`** — port from TilesApp's `docs/workflow.md`. Parameterize:
  - All path mentions (workflow_doc itself, brainstorm-queue, user-stories, backlog, dogfooding-log, decisions, NORTHSTAR, milestone-plan, sessions/) → placeholders
  - Unit-of-work mentions (sprint, S{N}, M{X}-S{Y}) → placeholders
  - Skill matrix table → wrap pack-conditional rows in Mustache sections
  - "If you want to do X" table → wrap pack-conditional rows in Mustache sections
  - Drop TilesApp-specific incident references (parallel-walk protocol section L130-146 — keep generic version OR drop entirely since it's incident-history; **decision: drop**, since it's documenting a TilesApp-specific failure)
  - Drop the "6 north stars" wording → "the north stars"
- [ ] **Step 2: `brainstorm-queue.md.template`** — empty file with section headers. Reference TilesApp's `docs/brainstorm-queue.md` for the structure (Status legend, entry format) — port the SCAFFOLD only, drop all actual entries.
- [ ] **Step 3: `user-stories.md.template`** — empty file with section headers + entry format documentation. Same approach as brainstorm-queue.
- [ ] **Step 4: `dogfooding-log.md.template`** — empty file with append-only header explaining the friction-log convention. TilesApp's version is 23 lines; port the scaffold only.
- [ ] **Step 5: Commit per doc.**

---

### Task 8: Extend project.yml schema + update init-project SKILL.md

**Files:**
- Modify: `.claude/skills/init-project/SKILL.md`

Big rewrite of init-project to add Q10/Q11 + pack-strip logic.

- [ ] **Step 1: Update frontmatter** — `template_version` bump to "2.0".
- [ ] **Step 2: Add Q10 (conversation pack) + Q11 (dogfood pack)** to the question flow. Q11 default derived from Q6's runtime_gate.mode answer.
- [ ] **Step 3: Update Step A (write project.yml)** to include `packs.*` block + `paths.*` block per the v2 schema above.
- [ ] **Step 4: Add Step B.5 (strip unselected packs)** — explicit instructions to delete pack dirs + docs + hook entries.
- [ ] **Step 5: Add Step B.7 (pack-aware doc rendering)** — Mustache section processing for `{{#packs.X}}…{{/packs.X}}` blocks in workflow.md + pm-* skills.
- [ ] **Step 6: Update Step B file inventory** — list all 20 skill dirs + the new doc templates.
- [ ] **Step 7: Update Step D rename list** — include new doc templates (workflow, brainstorm-queue, user-stories, dogfooding-log).
- [ ] **Step 8: Update Hard Constraints section** — keep "never run if `.claude/project.yml` exists" + add "never leave Mustache section markers in rendered output" (verify after Step B).
- [ ] **Step 9: Commit.** `feat(v2): pack toggles + pack-strip logic in init-project`

---

### Task 9: Update README.md + QUICKSTART.md for v2

**Files:**
- Modify: `README.md`
- Modify: `QUICKSTART.md`

- [ ] **Step 1: README** — update skill count from 7 to 19, add "Packs" section explaining the 3-pack model, update parameter table with v2 placeholders, update examples to show the 3 pack scenarios (mobile / web / CLI — mobile gets all 3 packs, web gets core+conversation, CLI gets core only).
- [ ] **Step 2: QUICKSTART** — update mocked scenarios to reflect pm- prefix names + add 1-2 scenarios that show pack-conditional behavior (e.g., `/pm` on a no-conversation project lists fewer routing options).
- [ ] **Step 3: Commit per doc.**

---

### Task 10: Smoke test (3 profiles)

**Goal:** end-to-end verify that all 3 packs produce correct output.

Manual test in fresh Claude Code sessions, OR scripted smoke per v1 pattern (`scripts/smoke-test.ps1` if one exists from v1).

**Profile 1 — mobile, all packs:** TilesApp-like. Unit=sprint, prefix=S, milestone=M{X}-S{Y}, runtime=on-device-apk, dogfood=true, conversation=true. Expected: 19 skills + 4 docs render.

**Profile 2 — web, conversation only:** Ledger-like. Unit=iteration, prefix=I, milestone=M{X}-I{Y}, runtime=web-localhost, dogfood=false, conversation=true. Expected: 17 skills (no pm-dogfood-*), no dogfooding-log.md.

**Profile 3 — CLI, core only:** gh-pr-rollup-like. Unit=cycle, prefix=C, milestone=C{N}, runtime=none, dogfood=false, conversation=false. Expected: 13 skills + init-project (self-deletes after), 3 docs (no dogfooding-log, no conversation pieces affect docs since conversation doesn't have its own doc, but the workflow.md should NOT mention pm-conversation-* skills).

- [ ] **Step 1-3: Run each profile.** Check acceptance criteria:
  - `.claude/project.yml` matches profile inputs
  - Zero orphan `{{project.X}}` or `{{#packs.X}}` markers in rendered files
  - Skill dirs match expected count
  - Doc files match expected list
  - `workflow.md` skill matrix table rows match the active pack set
  - `pm-help` output (when fired in the rendered project) matches the active pack set
- [ ] **Step 4: Document outcome** in template repo CLAUDE.md "Smoke-test history" section.

---

### Task 11: Realize spec + ADR + handoff

**Files:**
- Modify (TilesApp): `docs/superpowers/specs/2026-05-13-workflow-skills-template-design.md` — append `## Realized (v2)` note
- New (TilesApp): `docs/decisions/NNNN-template-pack-model.md` — ADR locking the 3-pack v2 design (Core/Conversation/Dogfood split + pack-strip-at-bootstrap)
- Modify (TilesApp): `docs/sessions/conversation-workflow-skills-template/handoff.md` — update with v2 outcomes + open concerns for user review

- [ ] **Step 1: Spec realization note** — date + commit hash + smoke-test profile results.
- [ ] **Step 2: ADR** — record the 3-pack model decision. NS tension: NS-1 (Reusable & modular) wins by gating archetype-specific skills behind opt-in toggles. NS-2 (Earn complexity) considered — packs are not "speculative", they're concrete archetype clusters validated by main TilesApp's existing skill set.
- [ ] **Step 3: Handoff update** — append "v2 done" section with: commit list, concerns log, what's left (smoke test results, real-project bootstrap), any deviations from plan.
- [ ] **Step 4: Commit in TilesApp repo** — `docs: workflow-skills-template v2 realized + ADR`

---

## Concerns to flag for user review

These are calls made while user is asleep. User can override / redirect any of them.

1. **Mustache section blocks** (`{{#packs.X}}…{{/packs.X}}`) introduced for pack-conditional content in pm/pm-help/pm-in-flight/workflow.md. This is a small step beyond v1's flat `{{project.X}}` value substitution. `/init-project` needs a section-renderer pass; should be ~30 lines of explicit instructions to the agent running the skill, no library required. **Risk: low.** Alternative: ship all rows + add "(skip if pack off)" annotation. Cleaner output goes to Mustache sections.

2. **Drop co-author line from pm-sprint-wrap.** TilesApp version hardcodes `Co-Authored-By: Claude Opus 4.7`. Template just doesn't include it. Users add their own commit-trailer prefs. **Risk: low** — orthogonal to template purpose.

3. **Drop "parallel-walk protocol" section from workflow.md.template.** TilesApp's workflow.md L130-146 documents a TilesApp-specific multi-window dogfood incident. Not generally portable. **Risk: very low** — future projects discover this for themselves.

4. **Dogfood pack default = (runtime_gate.mode ≠ none).** This is a heuristic. CLI projects might still want to log friction even with `cli-smoke` gate. User can override Q11 default. **Risk: low.**

5. **pm-user-story-add example genericization.** "Migraine tracking and reporting" referenced twice (L19, L111). Replacing with abstract phrasing. **Risk: very low** — examples are illustrative, not load-bearing.

6. **No conversation pack doc files.** Conversation skills write to `docs/sessions/conversation-{slug}/running.md` + `handoff.md`, which are per-thread files created at thread-start. No template scaffold needed; the `sessions/.gitkeep` from v1 covers it. **Risk: low** — verified against pm-conversation-start TilesApp source.

7. **`{{project.git.coauthor}}` placeholder NOT added.** Per concern #2 — template doesn't ship the co-author line, so no placeholder needed. Skipping. **Risk: low.**

8. **`/pm-in-flight` pack-skip explicit note** per user instruction. Added as a `## Pack notes` subsection in the skill body. **Risk: very low.**

---

## Self-review notes

(Delete this section after the plan has been executed once.)

- Spec coverage: v1 spec's acceptance criteria 1-5 still apply. v2 adds: bootstrap correctly strips unselected packs (test in Profile 3). Skill-pack table in README matches reality post-bootstrap (verified via grep in smoke test).
- Placeholder scan: v2 introduces 13 new placeholders (paths.* + packs.*). All defined in substitution reference table. All consumed in at least one skill or doc template.
- Cross-skill consistency: skills refer to each other by pm- prefixed names. workflow.md skill matrix is the canonical "who-writes-what" — verify match after T1-T6 land.
- Plan dependency order: T1 (rename) before T2 (replace + rename), T1+T2 before T6 (pm-help references the pm-* names), T7 (workflow.md) before T8 (init-project rendering references workflow.md template), T8 before T10 (smoke test exercises init-project end-to-end).
