# Workflow Skills Template Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create a standalone, GitHub-distributable template repo that bootstraps a new project with TilesApp-style workflow skills (`start-sprint`, `wrap-sprint`, `decision`), hooks, and doc spine — fully parameterized so a second project can adopt them with project-specific values.

**Architecture:** Hybrid template. Skills + hooks + doc-spine stubs live in one repo. Each new project clones the repo (delete `.git`, reinit) and runs `/init-project` — a Claude-driven bootstrap skill that walks question prompts, writes `.claude/project.yml`, substitutes `{{project.X}}` Mustache placeholders, renames `.template.md` files, auto-commits, and self-deletes. Skills are plain text per-project after bootstrap; no runtime config-loading.

**Tech Stack:** PowerShell hooks (Windows host), Markdown skill definitions, Git, GitHub. No build step. No package manager. No tests beyond a manual smoke test.

**Source spec:** `docs/superpowers/specs/2026-05-13-workflow-skills-template-design.md`.

**Working directory:** All tasks operate in `C:/Users/NickWork/Code/claude-project-template/` unless otherwise stated. Reference files from the existing TilesApp checkout live at `C:/Users/NickWork/Code/TilesApp/`.

---

## File Structure

```
claude-project-template/
├── README.md                          # Template usage + examples appendix (T13)
├── CLAUDE.md                          # Template repo's OWN agent instructions (T1)
├── CLAUDE.md.template                 # Downstream CLAUDE.md (T6)
├── CONTEXT.md.template                # Downstream architecture doc (T7)
├── .gitignore                         # Generic (T1)
├── .claude/
│   ├── settings.json                  # Wires hooks via ${CLAUDE_PROJECT_DIR} (T2)
│   ├── hooks/
│   │   ├── chunk-discipline.ps1       # Copied as-is (T2)
│   │   └── hold-this.ps1              # Copied as-is (T2)
│   └── skills/
│       ├── start-sprint/SKILL.md      # Parameterized from TilesApp (T3)
│       ├── wrap-sprint/SKILL.md       # Parameterized from TilesApp (T4)
│       ├── decision/SKILL.md          # Parameterized from TilesApp (T5)
│       └── init-project/SKILL.md      # Bootstrap flow, net-new (T12)
└── docs/
    ├── NORTHSTAR.template.md          # 4 curated seed principles (T8)
    ├── milestone-plan.template.md     # Empty table format (T9)
    ├── backlog.template.md            # 3 section headers (T10)
    ├── decisions/
    │   └── 0000-template.md           # ADR shape (T11)
    └── sessions/
        └── .gitkeep
```

---

## Substitution Reference

All skill files and `.template.md` files use Mustache-style placeholders that `init-project` substitutes from `.claude/project.yml`:

| Placeholder | Source key in project.yml | Example value |
|---|---|---|
| `{{project.project_name}}` | `must_enter.project_name` | `TilesApp` |
| `{{project.unit_label}}` | `must_enter.unit_label` | `sprint` |
| `{{project.unit_prefix}}` | `must_enter.unit_prefix` | `S` |
| `{{project.context_doc}}` | `must_enter.context_doc` | `CONTEXT.md` |
| `{{project.milestone_format}}` | `seeded_commonly_changed.milestone_format` | `M{X}-S{Y}` |
| `{{project.test_cmd}}` | `seeded_commonly_changed.test_cmd` | `npx tsc --noEmit` |
| `{{project.runtime_gate.mode}}` | `seeded_commonly_changed.runtime_gate.mode` | `on-device-apk` |
| `{{project.runtime_gate.description}}` | `seeded_commonly_changed.runtime_gate.description` | `dogfood on phone via dev-client` |
| `{{project.tech_stack}}` | derived from bootstrap Q4 | `React Native + Expo, TypeScript, SQLite` |
| `{{project.critical_rules.migrations_append_only}}` | `seeded_commonly_changed.critical_rules.migrations_append_only` | `5` |
| `{{project.critical_rules.one_feature_per_unit}}` | `seeded_commonly_changed.critical_rules.one_feature_per_unit` | `8` |

**Composite placeholders** (rendered before substitution by `init-project`):

- `{{project.unit_prefix}}{N}` — for commit prefix references like `S7` (renders to `S{N}`, `I{N}`, etc. depending on prefix). The literal `{N}` stays as-is in skill text (it's a doc-text placeholder, not a Mustache var).

- `{{project.milestone_format}}` — substitute whole format string. `M{X}-S{Y}` in TilesApp becomes whatever the user chose. The `{X}` and `{Y}` are literal text-placeholders within the format string, kept as-is.

**Structural docs** are NOT parameterized in skills. The wrap-sprint Step 3(f) section that lists `migrations/sqlite/` → `data-model.md` etc. gets REWRITTEN to a generic instruction that reads `.claude/project.yml`'s `structural_docs` list at runtime. See T4 for exact rewrite.

---

## Tasks

### Task 1: Initialize template repo with skeleton

**Files:**
- Create: `C:/Users/NickWork/Code/claude-project-template/.gitignore`
- Create: `C:/Users/NickWork/Code/claude-project-template/README.md` (placeholder, real content in T13)
- Create: `C:/Users/NickWork/Code/claude-project-template/CLAUDE.md` (template repo's OWN)

- [ ] **Step 1: Verify parent dir exists**

```bash
ls "C:/Users/NickWork/Code/"
```

Expected: shows `TilesApp` among entries. If `claude-project-template` already exists, abort and ask.

- [ ] **Step 2: Create repo dir and init git**

```bash
mkdir -p "C:/Users/NickWork/Code/claude-project-template"
cd "C:/Users/NickWork/Code/claude-project-template"
git init -b main
```

Expected: `Initialized empty Git repository in .../claude-project-template/.git/`.

- [ ] **Step 3: Write `.gitignore`**

```
# OS junk
.DS_Store
Thumbs.db
desktop.ini

# Per-session Claude buffer (hold-this hook)
.claude/holds/

# IDE
.vscode/
.idea/
*.swp
*.swo

# Common build artifacts (project-specific gitignores add more)
node_modules/
dist/
build/
.cache/
```

- [ ] **Step 4: Write template repo's OWN `CLAUDE.md`**

This file is for the agent maintaining the template, NOT for downstream projects. It must NOT contain `{{project.X}}` placeholders (the template repo isn't a "project" in the bootstrap sense).

```markdown
# CLAUDE.md — Template repo agent instructions

This is the workflow-skills template repo. Cloning this and running `/init-project`
produces a new project with parameterized skills + doc spine.

## When working on this repo

- The skills under `.claude/skills/{start-sprint, wrap-sprint, decision}/SKILL.md`
  contain `{{project.X}}` Mustache placeholders. Leave them as placeholders here;
  they get substituted only when `/init-project` runs in a downstream clone.
- Files ending in `.template.md` (e.g. `CLAUDE.md.template`, `CONTEXT.md.template`,
  `docs/NORTHSTAR.template.md`) are downstream scaffolds. Do NOT remove the suffix —
  bootstrap strips it after substitution.
- `.claude/skills/init-project/SKILL.md` is the bootstrap flow. It self-deletes
  on successful run in a downstream clone.
- The template repo's `.claude/hooks/` work normally if you happen to open this
  repo with Claude Code (the hooks are project-coupling-free).

## When testing a change

Smoke test = clone this repo into a temp dir, run `/init-project` with mock
answers, verify acceptance criteria in
`docs/superpowers/specs/2026-05-13-workflow-skills-template-design.md`.

## Hard rules

- Never substitute placeholders in this repo (only downstream clones do that).
- Never auto-update the spec doc on a feature commit. Spec changes are their
  own commit.
- Never push to remote without explicit user confirmation.
```

- [ ] **Step 5: Write `README.md` placeholder**

Real content lands in T13. Temporary stub for T1's commit:

```markdown
# claude-project-template

Workflow-skills + doc-spine template for new Claude Code projects.

Status: under construction. See `CLAUDE.md` for maintainer notes.
```

- [ ] **Step 6: Initial commit**

```bash
cd "C:/Users/NickWork/Code/claude-project-template"
git add .gitignore README.md CLAUDE.md
git commit -m "init: empty template repo skeleton"
```

Expected: commit succeeds, working tree clean.

---

### Task 2: Copy hooks + settings.json

**Files:**
- Create: `C:/Users/NickWork/Code/claude-project-template/.claude/hooks/chunk-discipline.ps1`
- Create: `C:/Users/NickWork/Code/claude-project-template/.claude/hooks/hold-this.ps1`
- Create: `C:/Users/NickWork/Code/claude-project-template/.claude/settings.json`

The hooks are 100% generic per the audit; copy as-is.

- [ ] **Step 1: Create `.claude/hooks/` dir**

```bash
mkdir -p "C:/Users/NickWork/Code/claude-project-template/.claude/hooks"
```

- [ ] **Step 2: Copy hooks from TilesApp**

```bash
cp "C:/Users/NickWork/Code/TilesApp/.claude/hooks/chunk-discipline.ps1" \
   "C:/Users/NickWork/Code/claude-project-template/.claude/hooks/chunk-discipline.ps1"

cp "C:/Users/NickWork/Code/TilesApp/.claude/hooks/hold-this.ps1" \
   "C:/Users/NickWork/Code/claude-project-template/.claude/hooks/hold-this.ps1"
```

Verify: `diff` the originals to confirm bit-identical copies.

```bash
diff "C:/Users/NickWork/Code/TilesApp/.claude/hooks/chunk-discipline.ps1" \
     "C:/Users/NickWork/Code/claude-project-template/.claude/hooks/chunk-discipline.ps1"
```

Expected: no output (files identical).

- [ ] **Step 3: Write `.claude/settings.json`**

The TilesApp version has an absolute Windows path. Replace with `${CLAUDE_PROJECT_DIR}`:

```json
{
  "hooks": {
    "UserPromptSubmit": [
      {
        "hooks": [
          {
            "type": "command",
            "command": "pwsh -NoProfile -ExecutionPolicy Bypass -File \"${CLAUDE_PROJECT_DIR}/.claude/hooks/chunk-discipline.ps1\"",
            "timeout": 5
          },
          {
            "type": "command",
            "command": "pwsh -NoProfile -ExecutionPolicy Bypass -File \"${CLAUDE_PROJECT_DIR}/.claude/hooks/hold-this.ps1\"",
            "timeout": 5
          }
        ]
      }
    ]
  }
}
```

Note: TilesApp's current settings.json only wires `chunk-discipline.ps1`. Including `hold-this.ps1` here makes the template ship both. Downstream projects can prune if they don't want hold-this.

- [ ] **Step 4: Commit**

```bash
cd "C:/Users/NickWork/Code/claude-project-template"
git add .claude/
git commit -m "feat: hooks + settings with CLAUDE_PROJECT_DIR paths"
```

---

### Task 3: Parameterize `start-sprint` skill

**Files:**
- Create: `C:/Users/NickWork/Code/claude-project-template/.claude/skills/start-sprint/SKILL.md`
- Reference: `C:/Users/NickWork/Code/TilesApp/.claude/skills/start-sprint/SKILL.md`

Approach: copy TilesApp's SKILL.md as starting point, then apply find-replace operations to introduce placeholders.

- [ ] **Step 1: Create dir and copy source**

```bash
mkdir -p "C:/Users/NickWork/Code/claude-project-template/.claude/skills/start-sprint"
cp "C:/Users/NickWork/Code/TilesApp/.claude/skills/start-sprint/SKILL.md" \
   "C:/Users/NickWork/Code/claude-project-template/.claude/skills/start-sprint/SKILL.md"
```

- [ ] **Step 2: Apply find-replace operations (use Edit tool with `replace_all: true`)**

In the COPIED file at `C:/Users/NickWork/Code/claude-project-template/.claude/skills/start-sprint/SKILL.md`:

| Find | Replace |
|---|---|
| `M{X}-S{Y-1}` | `{{project.milestone_format}} (previous)` |
| `M{X}-S{Y+1}` | `{{project.milestone_format}} (next)` |
| `M{X}-S{Y}` | `{{project.milestone_format}}` |
| `CONTEXT.md` | `{{project.context_doc}}` |
| `project Critical Rule #5` | `Critical Rule #{{project.critical_rules.migrations_append_only}}` |
| `dev-client APK` | `{{project.runtime_gate.description}}` |
| `Critical Rule #8 ("one working feature *on the phone*")` | `Critical Rule #{{project.critical_rules.one_feature_per_unit}} ("one working {{project.unit_label}} = one feature")` |
| `the phone` | `{{project.runtime_gate.description}}` (only the standalone "the phone" reference in Step 6 — be careful, do NOT use replace_all blindly; do it as a single targeted Edit) |

**Important:** "the phone" appears in `Critical Rule #8 ("one working feature *on the phone*")` already. Order matters — do the longer Critical Rule #8 replacement FIRST, then handle remaining "the phone" mentions explicitly.

- [ ] **Step 3: Manual review**

Read the resulting file. Look for any remaining TilesApp-specific strings that slipped through:

```bash
grep -nE "TilesApp|tsc|Expo|React Native|dev-client|migrations/sqlite" \
  "C:/Users/NickWork/Code/claude-project-template/.claude/skills/start-sprint/SKILL.md"
```

Expected: no matches. If any appear, evaluate whether they're project-coded (replace) or generic mention (leave). Most likely zero matches — start-sprint is the least project-coded of the three skills.

- [ ] **Step 4: Verify all placeholders are syntactically correct**

```bash
grep -nE "\{\{project\." \
  "C:/Users/NickWork/Code/claude-project-template/.claude/skills/start-sprint/SKILL.md"
```

Expected: lists every placeholder. Each line should match the syntax `{{project.X}}` or `{{project.X.Y}}` with no unclosed braces.

- [ ] **Step 5: Commit**

```bash
cd "C:/Users/NickWork/Code/claude-project-template"
git add .claude/skills/start-sprint/SKILL.md
git commit -m "feat: parameterize start-sprint skill"
```

---

### Task 4: Parameterize `wrap-sprint` skill

**Files:**
- Create: `C:/Users/NickWork/Code/claude-project-template/.claude/skills/wrap-sprint/SKILL.md`
- Reference: `C:/Users/NickWork/Code/TilesApp/.claude/skills/wrap-sprint/SKILL.md`

This is the heaviest skill conversion — wrap-sprint has the most project-coded content (~30% per audit).

- [ ] **Step 1: Create dir and copy source**

```bash
mkdir -p "C:/Users/NickWork/Code/claude-project-template/.claude/skills/wrap-sprint"
cp "C:/Users/NickWork/Code/TilesApp/.claude/skills/wrap-sprint/SKILL.md" \
   "C:/Users/NickWork/Code/claude-project-template/.claude/skills/wrap-sprint/SKILL.md"
```

- [ ] **Step 2: Apply find-replace operations (simple swaps first)**

Use Edit tool with `replace_all: true` in the COPIED file:

| Find | Replace |
|---|---|
| `TilesApp` | `{{project.project_name}}` |
| `M{X}-S{Y-1}` | `{{project.milestone_format}} (previous)` |
| `M{X}-S{Y+1}` | `{{project.milestone_format}} (next)` |
| `M{X}-S{Y}` | `{{project.milestone_format}}` |
| `S{N+1}` | `{{project.unit_prefix}}{N+1}` |
| `S{N}` | `{{project.unit_prefix}}{N}` |
| `CONTEXT.md` | `{{project.context_doc}}` |
| `npx tsc --noEmit` | `{{project.test_cmd}}` |
| `dev-client APK` | `{{project.runtime_gate.description}}` |
| `on the phone` | `via {{project.runtime_gate.description}}` |
| `Critical Rule #8 ("one working feature *on the phone*")` | `Critical Rule #{{project.critical_rules.one_feature_per_unit}} ("one shippable feature per {{project.unit_label}}")` |
| `project Critical Rule #5` | `Critical Rule #{{project.critical_rules.migrations_append_only}}` |

**Order matters** for "the phone" — do the longer Critical Rule #8 quote first.

- [ ] **Step 3: Replace Step 1 tech-stack paragraph**

Find this block in the copied file:

```
- Tech stack: React Native + Expo, TypeScript. Typecheck via `npx tsc --noEmit`. Jest is deferred (the project doesn't have it yet — skip the test step gracefully).
```

Replace with:

```
- Tech stack: {{project.tech_stack}}. Typecheck via `{{project.test_cmd}}` (skip if `{{project.test_cmd}}` is empty). Test runner skipped if `package.json` has no `test` script.
```

- [ ] **Step 4: Rewrite Step 1.5 (test gate) to be runtime-gate-agnostic**

Find Step 1.5's "Substantive sprint" definition and the test-checklist instructions. Replace the diff-path enumeration with a runtime-gate-aware version.

Find:

```
- **Tooling-only sprint** — diff touches only `.claude/`, `docs/`, scripts, package.json/lockfile, or test files. No runtime behavior changed. Skip the gate, note in chat: "Tooling-only — no on-device test plan." Proceed to Step 2.
- **Substantive sprint** — diff touches `src/`, `migrations/`, `App.tsx`, `app.json`, native plugins, or anything that affects what the user sees. Gate applies.
```

Replace with:

```
- **Tooling-only {{project.unit_label}}** — diff touches only `.claude/`, `docs/`, scripts, package.json/lockfile, or test files. No runtime behavior changed. Skip the gate, note in chat: "Tooling-only — no test plan." Proceed to Step 2.
- **Substantive {{project.unit_label}}** — diff touches anything that affects user-visible behavior. Gate applies.

If `runtime_gate.mode` in `.claude/project.yml` is `none`, the gate auto-skips for substantive {{project.unit_label}}s too — note "No runtime gate configured." in chat.
```

- [ ] **Step 5: Rewrite Step 3(f) structural-doc drift section**

Find:

```
**f) Structural-doc drift — schema, screens, navigation.** If any of these changed this sprint, propose updates to the matching doc:

- **`migrations/sqlite/`** → `docs/data-model.md` (Mermaid ER diagram + entity blurb). Index- or column-only changes usually don't move the diagram, but the blurb may still need a sentence if the change shifts what the entity *represents*.
- **`src/screens/` added, removed, or renamed**, OR a new navigation edge between existing screens → `docs/ui-map.md` (Mermaid flowchart + screen inventory). New components, bottom sheets, or per-behavior body variants inside an existing screen are NOT screen-level changes — only fullscreen destinations move the diagram.
- **Cross-check**: when the change is informed by an accepted decision in `docs/decisions/` (especially one that sets terminology, like 0001), make sure the doc's wording matches the decision. An accepted decision wins over an older milestone-plan line.
```

Replace with:

```
**f) Structural-doc drift.** Read `.claude/project.yml`'s `structural_docs` list. For each `{source, doc}` pair, check whether files under `source` changed this {{project.unit_label}} — if so, propose updates to the matching doc.

If `structural_docs` is empty (typical day-1 state), skip this check. Pairs get added via `/decision` as the project discovers them — e.g., when a Mermaid ER diagram or screen-map first becomes worth maintaining.

**Cross-check**: when a change is informed by an accepted decision in `docs/decisions/`, make sure the doc's wording matches the decision. An accepted decision wins over an older milestone-plan line.
```

- [ ] **Step 6: Verify no stragglers**

```bash
grep -nE "TilesApp|tsc --noEmit|Expo|React Native|dev-client APK|migrations/sqlite|src/screens|App\.tsx|app\.json|expo-" \
  "C:/Users/NickWork/Code/claude-project-template/.claude/skills/wrap-sprint/SKILL.md"
```

Expected: zero matches. If any appear, evaluate context. Most should already be gone after T4 Steps 2-5.

- [ ] **Step 7: Verify placeholder syntax**

```bash
grep -nE "\{\{project\." \
  "C:/Users/NickWork/Code/claude-project-template/.claude/skills/wrap-sprint/SKILL.md"
```

Expected: numerous matches, all valid `{{project.X}}` shapes.

- [ ] **Step 8: Commit**

```bash
cd "C:/Users/NickWork/Code/claude-project-template"
git add .claude/skills/wrap-sprint/SKILL.md
git commit -m "feat: parameterize wrap-sprint skill"
```

---

### Task 5: Parameterize `decision` skill

**Files:**
- Create: `C:/Users/NickWork/Code/claude-project-template/.claude/skills/decision/SKILL.md`
- Reference: `C:/Users/NickWork/Code/TilesApp/.claude/skills/decision/SKILL.md`

Lightest conversion — decision skill is ~90% generic.

- [ ] **Step 1: Create dir and copy source**

```bash
mkdir -p "C:/Users/NickWork/Code/claude-project-template/.claude/skills/decision"
cp "C:/Users/NickWork/Code/TilesApp/.claude/skills/decision/SKILL.md" \
   "C:/Users/NickWork/Code/claude-project-template/.claude/skills/decision/SKILL.md"
```

- [ ] **Step 2: Apply find-replace operations**

| Find | Replace |
|---|---|
| `M{X}-S{Y}` | `{{project.milestone_format}}` |
| `M1-SX` | `{{project.milestone_format}}` |
| `M2` | `{{project.milestone_format}} (later)` |
| `post-M1-SX` | `post-{{project.milestone_format}}` |
| `dogfood-week-X` | `{{project.runtime_gate.mode}}-week-X` |

- [ ] **Step 3: Verify**

```bash
grep -nE "M1-|M2|dogfood" \
  "C:/Users/NickWork/Code/claude-project-template/.claude/skills/decision/SKILL.md"
```

Expected: zero matches.

```bash
grep -nE "\{\{project\." \
  "C:/Users/NickWork/Code/claude-project-template/.claude/skills/decision/SKILL.md"
```

Expected: several matches, all valid.

- [ ] **Step 4: Commit**

```bash
cd "C:/Users/NickWork/Code/claude-project-template"
git add .claude/skills/decision/SKILL.md
git commit -m "feat: parameterize decision skill"
```

---

### Task 6: Write `CLAUDE.md.template`

**Files:**
- Create: `C:/Users/NickWork/Code/claude-project-template/CLAUDE.md.template`

This is the downstream CLAUDE.md. After bootstrap rename and substitution, this becomes the new project's CLAUDE.md.

- [ ] **Step 1: Write the file**

```markdown
# CLAUDE.md

Behavioral guidelines for Claude when working on {{project.project_name}}.

## Project Overview
{{project.tech_stack}} project. See `{{project.context_doc}}` for the architecture spec.

## Current Status
- **Last completed:** (none yet — first {{project.unit_label}} pending)
- **Next:** {{project.milestone_format}} — kick off via `/start-sprint`.
- **{{project.unit_label}} history:** `git log --oneline --grep='^{{project.unit_prefix}}[0-9]'` for the per-{{project.unit_label}} commits.
- **Full milestone plan:** [docs/milestone-plan.md](docs/milestone-plan.md).

## North Star

Principles to check decisions against. Full statements + tension tests in `docs/NORTHSTAR.md`. Read when invoking `/decision` or when an option may be in tension with one. Past decisions are recorded in `docs/decisions/` (queryable by `{{project.unit_label}}:` frontmatter).

## Critical Rules

1. **Read `{{project.context_doc}}` at the start of every session.**
2. **Surgical changes** — touch only what the task requires. Don't refactor adjacent code.
3. **One {{project.unit_label}} = one shippable feature.** If scope is too big, cut it.
4. **Tests for critical logic.** Pure-logic functions get unit tests. Component/integration tests deferred until a real bug class demands them.
5. **Migrations are append-only.** Never edit a migration after it's run. Add new numbered files. (Skip this rule if your project has no migration system.)
6. **Event-sourced state, where it fits.** Prefer derived state over mutable fields when history matters.
7. **"Where were we?"** — when asked, synthesize from `git log -10`, the Current Status block above, `docs/milestone-plan.md`, open decisions in `docs/decisions/`, and any active TodoWrite list. Don't fabricate state.
8. **Forward-plan notes** — when surfacing a note about a future {{project.unit_label}}, append a one-liner to `docs/sessions/{{project.milestone_format}}-prep.md` for that {{project.unit_label}}. Create the file lazily.

(These are the curated seeds. Adjust during bootstrap or after via direct edit. The numbering is referenced by other skills via `.claude/project.yml#critical_rules` — keep the named bindings in sync if you reorder.)

## Design

(Project-specific. Populate as design decisions land.)
```

- [ ] **Step 2: Commit**

```bash
cd "C:/Users/NickWork/Code/claude-project-template"
git add CLAUDE.md.template
git commit -m "feat: downstream CLAUDE.md template"
```

---

### Task 7: Write `CONTEXT.md.template`

**Files:**
- Create: `C:/Users/NickWork/Code/claude-project-template/CONTEXT.md.template`

This is the downstream architecture doc. Bootstrap renames it based on the user's `context_doc` answer (default `CONTEXT.md`).

- [ ] **Step 1: Write the file**

```markdown
# {{project.project_name}} — Project Context

> The architecture spec. Reads alongside `CLAUDE.md` (behavior rules) every session.

---

## 1. Vision in One Sentence

(Fill: one sentence on what this product does and who it's for.)

### Why it exists

(Fill: 3-5 bullet examples of the problem this solves, written as user scenarios not feature lists.)

### The mechanic that makes it different

(Fill: the load-bearing idea. The one rule that makes everything else flow.)

---

## 2. Scope

### In scope for the first dogfood-ready release

(Fill: bulleted list of features in scope.)

### Explicitly out of scope

(Fill: bulleted list of features deferred — and why.)

---

## 3. Architectural Principles (the load-bearing decisions)

These are the calls worth getting right before any code is written. Everything else can change.

| # | Principle | Why it matters |
|---|---|---|
| 1 | (fill principle) | (why) |
| 2 | (fill principle) | (why) |
| 3 | (fill principle) | (why) |

---

## 4. The Data Schema

(Fill: list of tables/entities/collections with one-line purposes. Add per-entity detail below as schema firms up.)

---

## 5. Tech Stack

(Fill: the actual stack — language, runtime, key libraries, persistence, testing, deployment.)

---

## 6. (Reserved for project-specific section — UX patterns, gesture model, design system, etc.)

---

## 7. Implementation Conventions

(Fill: code-level conventions — naming, ID generation, indexing, FK pragmas, validation patterns, etc. The rules that keep code consistent across {{project.unit_label}}s.)

---

## 8. Dev Plan — {{project.unit_label}}s and sessions

(Fill: rough milestone outline. Detailed {{project.unit_label}}-by-{{project.unit_label}} sequence lives in `docs/milestone-plan.md`.)

---

## 9. (Optional) Future migration / scaling notes

(Fill if relevant: how today's local/simple shape maps to tomorrow's cloud/multi-user/etc.)
```

- [ ] **Step 2: Commit**

```bash
cd "C:/Users/NickWork/Code/claude-project-template"
git add CONTEXT.md.template
git commit -m "feat: downstream architecture doc template"
```

---

### Task 8: Write `docs/NORTHSTAR.template.md`

**Files:**
- Create: `C:/Users/NickWork/Code/claude-project-template/docs/NORTHSTAR.template.md`

Ships with 4 curated generic principles. Bootstrap's "pick subset" UX lets the user keep all/some/none.

- [ ] **Step 1: Create docs dir**

```bash
mkdir -p "C:/Users/NickWork/Code/claude-project-template/docs"
```

- [ ] **Step 2: Write the file**

```markdown
# {{project.project_name}} — North Star

Principles to check decisions and suggestions against. These are values, not rules. They can be argued — but arguing one is itself a decision worth recording.

When evaluating any non-trivial choice, ask: which of these does the decision touch, and is any option in tension with a tension test?

---

## 1. Earn complexity

Every new table, abstraction, screen, or feature must be forced into existence by real pressure — a query that hurts, a bug class, repeated user pain. Default is "don't add it." Three similar lines beat a premature abstraction.

**Tension test:** "We might want this later."

---

## 2. User mental model wins

What the user sees should match how the user thinks. Code names are internal. The user sees product concepts, not implementation concepts. Don't leak code-side abstractions into UI.

**Tension test:** A user-facing string mentions a code-side concept.

---

## 3. Reusable, modular

Prefer one general primitive over many specific ones, even when the specific version is simpler in isolation. New concepts should fit into existing systems before they get their own.

**Tension test:** "This needs its own dedicated table/component" usually means we haven't tried hard enough to fit it into an existing one.

---

## 4. State derives from events (where it fits)

When history matters, prefer immutable event logs over mutable state fields. Current state becomes a derived query. Migrations are append-only — new files, never edits.

**Tension test:** "Just update this field" instead of "log this event."

---

(Add project-specific principles below. Each numbered, with a name, a paragraph, and a one-line tension test. Resolved via `/decision` when introduced.)
```

- [ ] **Step 3: Commit**

```bash
cd "C:/Users/NickWork/Code/claude-project-template"
git add docs/NORTHSTAR.template.md
git commit -m "feat: NORTHSTAR template with 4 curated seeds"
```

---

### Task 9: Write `docs/milestone-plan.template.md`

**Files:**
- Create: `C:/Users/NickWork/Code/claude-project-template/docs/milestone-plan.template.md`

- [ ] **Step 1: Write the file**

```markdown
# {{project.project_name}} — Milestone Plan

Single source of truth for {{project.unit_label}} sequencing.

## Milestone 1 — (fill: working title)

| ID | Goal | Status |
|---|---|---|
| {{project.milestone_format}} | (fill: first {{project.unit_label}} goal) | pending |

## Milestone 2 — (fill if planned)

| ID | Goal | Status |
|---|---|---|

## Status legend

- `pending` — not started
- `in-flight` — currently being worked on
- `✓ <date>` — shipped, with commit date

## Conventions

- {{project.unit_label}} IDs follow `{{project.milestone_format}}`.
- Commits prefixed with `{{project.unit_prefix}}{N}: <title>` — session number N can diverge from milestone number.
- `/wrap-sprint` flips the `✓` marker for the just-finished {{project.unit_label}}.
```

- [ ] **Step 2: Commit**

```bash
cd "C:/Users/NickWork/Code/claude-project-template"
git add docs/milestone-plan.template.md
git commit -m "feat: milestone-plan template"
```

---

### Task 10: Write `docs/backlog.template.md`

**Files:**
- Create: `C:/Users/NickWork/Code/claude-project-template/docs/backlog.template.md`

- [ ] **Step 1: Write the file**

```markdown
# {{project.project_name}} — Backlog

Items that don't fit a {{project.unit_label}} yet but shouldn't be forgotten.

Each entry has a **Trigger** line that says when it becomes relevant — `/start-sprint` reads this file at {{project.unit_label}} kickoff and surfaces matching entries.

---

## Open design decisions

Prior decisions where new evidence suggests they may not survive contact with later milestones. Use `Reconsider:` prefix.

(none yet)

---

## Edge cases to watch

Symptoms or scenarios identified during a {{project.unit_label}} but not addressed in that {{project.unit_label}}'s scope.

(none yet)

---

## Build-when items

Features deferred until a triggering condition is met.

(none yet)

---

## Tunables

Values worth revisiting after dogfooding (animation durations, timeout windows, default counts, etc.).

(none yet)

---

## Entry format

```
- **<short name>** — <one-line description>. **Trigger:** <when this becomes relevant>. **Why:** <what breaks or surfaces if ignored>.
```
```

- [ ] **Step 2: Commit**

```bash
cd "C:/Users/NickWork/Code/claude-project-template"
git add docs/backlog.template.md
git commit -m "feat: backlog template"
```

---

### Task 11: Write `docs/decisions/0000-template.md` + `docs/sessions/.gitkeep`

**Files:**
- Create: `C:/Users/NickWork/Code/claude-project-template/docs/decisions/0000-template.md`
- Create: `C:/Users/NickWork/Code/claude-project-template/docs/sessions/.gitkeep`

- [ ] **Step 1: Create dirs**

```bash
mkdir -p "C:/Users/NickWork/Code/claude-project-template/docs/decisions"
mkdir -p "C:/Users/NickWork/Code/claude-project-template/docs/sessions"
```

- [ ] **Step 2: Write ADR template**

```markdown
---
id: 0000
title: Decision template — copy this file as NNNN-<slug>.md
date: YYYY-MM-DD
status: template
{{project.unit_label}}: {{project.milestone_format}}
revisit_at:
supersedes:
north_stars: []
---

## What's being decided
One sentence.

## Why now
What triggered this.

## Options considered

### A — <label>
- App: <what the user sees>
- Data: <what changes structurally>
- North star fit: <alignment or tension>
- Tradeoff: <one line>

### B — <label>
(same shape)

## Decision
What was picked, in one line. (Omit or write "Pending" if status is open.)

## Reasoning
2–3 sentences max. Reference north stars by number when they were the deciding factor.

## Consequences
What this commits to. What it forecloses. What it leaves open.

## Notes
Optional — links to related discussion, follow-up decisions, etc.
```

- [ ] **Step 3: Write `.gitkeep`**

Empty file at `docs/sessions/.gitkeep`. Single newline content.

```bash
echo "" > "C:/Users/NickWork/Code/claude-project-template/docs/sessions/.gitkeep"
```

- [ ] **Step 4: Commit**

```bash
cd "C:/Users/NickWork/Code/claude-project-template"
git add docs/decisions/0000-template.md docs/sessions/.gitkeep
git commit -m "feat: ADR template + sessions dir"
```

---

### Task 12: Write `init-project` skill

**Files:**
- Create: `C:/Users/NickWork/Code/claude-project-template/.claude/skills/init-project/SKILL.md`

This is the bootstrap orchestrator. It walks the question flow, writes `project.yml`, substitutes placeholders, renames `.template.md` files, auto-commits, and self-deletes.

- [ ] **Step 1: Create skill dir**

```bash
mkdir -p "C:/Users/NickWork/Code/claude-project-template/.claude/skills/init-project"
```

- [ ] **Step 2: Write SKILL.md**

```markdown
---
name: init-project
description: One-shot bootstrap for a freshly-cloned claude-project-template repo. Walks question prompts, writes `.claude/project.yml`, substitutes `{{project.X}}` placeholders across skills + doc-spine stubs, renames `.template.md` files, auto-commits, and self-deletes. Use when the user has just cloned the template into a new directory and wants to initialize a project from it. Trigger phrases include "init project", "bootstrap template", "/init-project". Do NOT run if `.claude/project.yml` already exists — the template has already been bootstrapped.
---

# /init-project

One-shot bootstrap. Runs once per freshly-cloned template clone, then deletes itself.

## Why this skill exists

The template repo ships generic skills with `{{project.X}}` placeholders + doc-spine stubs with `.template.md` suffixes. This skill turns those scaffolds into a working project by collecting a small set of decisions from the user, writing them to `.claude/project.yml`, and substituting everywhere.

## Pre-flight check

Before asking any questions, verify:

1. `.claude/project.yml` does NOT exist. If it does, the template was already bootstrapped — abort with: "Already bootstrapped. Edit `.claude/project.yml` and skill files directly if you need to change values."
2. The working tree is clean (`git status` returns no modifications). If not, ask the user to commit or stash first.

## The flow

Nine questions, asked one at a time. Use multiple-choice where listed. Track answers internally; write to `project.yml` after all are collected.

### Q1 — Project name?

Free text. Example: "MyApp", "ledger-cli", "design-system".

→ stores as `must_enter.project_name`.

### Q2 — Unit-of-work term?

Multiple choice:
- **A. sprint** — Scrum-flavored, widely understood
- **B. iteration** — neutral, Agile-generic
- **C. cycle** — Linear-style
- **D. session** — matches commit prefix style, but collides with "chat session"
- **E. custom** — free text

Also ask: commit prefix? Defaults to first capital letter of the term (sprint → `S`, iteration → `I`, cycle → `C`). Confirm or override.

→ stores as `must_enter.unit_label` + `must_enter.unit_prefix`.

### Q3 — Milestone layer?

Multiple choice:
- **A. Yes, two-level** — milestones contain {{unit_label}}s. Format like `M{X}-S{Y}`.
- **B. No, flat** — just sequential {{unit_label}}s. Format like `{N}` or `{{unit_prefix}}{N}`.

If A: ask for format string. Default `M{X}-{{unit_prefix}}{Y}`.
If B: format defaults to `{{unit_prefix}}{N}`.

→ stores as `seeded_commonly_changed.milestone_format`.

### Q4 — Tech stack one-liner?

Free text. Example: "React Native + Expo, TypeScript, SQLite". Used in the rendered CLAUDE.md.

→ stores as `seeded_commonly_changed.tech_stack`.

### Q5 — Test command?

Free text or "none". Example: `npx tsc --noEmit`, `pnpm typecheck`, `pytest -q`, `cargo check`.

→ stores as `seeded_commonly_changed.test_cmd`. Empty string if "none".

### Q6 — Runtime verification gate?

Multiple choice:
- **A. on-device-apk** — manual smoke on a physical device (e.g. mobile app)
- **B. web-localhost** — manual smoke in a browser
- **C. cli-smoke** — run the CLI against a known input
- **D. deploy-staging** — push to staging environment
- **E. none** — skip the gate; tests + types are enough

Then ask for a one-line description of how to perform it. Example: "dogfood on phone via dev-client".

→ stores as `seeded_commonly_changed.runtime_gate.mode` + `seeded_commonly_changed.runtime_gate.description`.

### Q7 — Architecture doc name?

Free text. Default: `CONTEXT.md`. Common alternatives: `ARCHITECTURE.md`, `SPEC.md`, `HANDBOOK.md`.

→ stores as `must_enter.context_doc`. Used at file-rename time too — `CONTEXT.md.template` gets renamed to this value (sans `.template` suffix).

### Q8 — Adopt seeded NORTHSTAR principles?

The template ships 4 generic seeds in `docs/NORTHSTAR.template.md`:

1. Earn complexity
2. User mental model wins
3. Reusable, modular
4. State derives from events (where it fits)

For each one, ask `[y/n]`: keep this principle, or drop it?

Kept principles get renumbered sequentially in the rendered `docs/NORTHSTAR.md`. Dropped principles are removed.

→ stores nothing in yml; modifies the rendered file directly.

### Q9 — Adopt seeded Critical Rules?

The template ships 8 generic rules in `CLAUDE.md.template`:

1. Read CLAUDE.md and `{{project.context_doc}}` at session start
2. Surgical changes
3. One {{project.unit_label}} = one shippable feature
4. Tests for critical logic
5. Migrations are append-only
6. Event-sourced state where it fits
7. "Where were we?" synthesis
8. Forward-plan notes write to `docs/sessions/`

For each, ask `[y/n]`. Kept rules get renumbered. The named bindings in `project.yml#critical_rules` (`migrations_append_only`, `one_feature_per_unit`) point at the NEW numbers after subset selection. If a named rule is dropped, the binding becomes `null` (and skill text referencing it gracefully degrades — the `{{project.critical_rules.X}}` substitution yields an empty/no-op string).

→ stores final numbers in `seeded_commonly_changed.critical_rules.*` bindings; modifies the rendered file directly.

## After all questions answered

### Step A — Write `.claude/project.yml`

```yaml
template_version: "1.0"

must_enter:
  project_name: "<Q1 answer>"
  unit_label: "<Q2 answer>"
  unit_prefix: "<Q2 answer>"
  context_doc: "<Q7 answer>"

seeded_commonly_changed:
  milestone_format: "<Q3 answer>"
  tech_stack: "<Q4 answer>"
  test_cmd: "<Q5 answer>"
  runtime_gate:
    mode: "<Q6 mode>"
    description: "<Q6 description>"
  structural_docs: []
  critical_rules:
    migrations_append_only: <renumbered or null>
    one_feature_per_unit: <renumbered or null>

unlikely_to_change:
  placeholder_syntax: "mustache"
  hook_paths_relative: true
```

### Step B — Substitute placeholders

For each of these files (full paths from repo root), use the Edit tool with `replace_all: true` for each placeholder:

- `.claude/skills/start-sprint/SKILL.md`
- `.claude/skills/wrap-sprint/SKILL.md`
- `.claude/skills/decision/SKILL.md`
- `CLAUDE.md.template`
- `CONTEXT.md.template`
- `docs/NORTHSTAR.template.md`
- `docs/milestone-plan.template.md`
- `docs/backlog.template.md`
- `docs/decisions/0000-template.md`

Substitutions (apply ALL to each file — files without a given placeholder no-op):

| Placeholder | Value source |
|---|---|
| `{{project.project_name}}` | `must_enter.project_name` |
| `{{project.unit_label}}` | `must_enter.unit_label` |
| `{{project.unit_prefix}}` | `must_enter.unit_prefix` |
| `{{project.context_doc}}` | `must_enter.context_doc` |
| `{{project.milestone_format}}` | `seeded_commonly_changed.milestone_format` |
| `{{project.tech_stack}}` | `seeded_commonly_changed.tech_stack` |
| `{{project.test_cmd}}` | `seeded_commonly_changed.test_cmd` |
| `{{project.runtime_gate.mode}}` | `seeded_commonly_changed.runtime_gate.mode` |
| `{{project.runtime_gate.description}}` | `seeded_commonly_changed.runtime_gate.description` |
| `{{project.critical_rules.migrations_append_only}}` | binding value or empty string if null |
| `{{project.critical_rules.one_feature_per_unit}}` | binding value or empty string if null |

After all substitutions: grep the working tree for any remaining `{{project.` strings. Report any orphans to the user — they're bugs.

### Step C — Apply NORTHSTAR + CLAUDE.md subset selections

For each NS principle the user said "n" to in Q8: remove the corresponding `##` section + its trailing tension test block from `docs/NORTHSTAR.template.md`. Renumber remaining sections sequentially.

Same for Critical Rules in Q9, applied to `CLAUDE.md.template`. Renumber remaining rules. Update `project.yml#critical_rules` named bindings to point at the new numbers.

### Step D — Rename `.template.md` files

For each file with `.template.md` suffix:

- `CLAUDE.md.template` → `CLAUDE.md`
- `CONTEXT.md.template` → `<Q7 answer>` (default `CONTEXT.md`)
- `docs/NORTHSTAR.template.md` → `docs/NORTHSTAR.md`
- `docs/milestone-plan.template.md` → `docs/milestone-plan.md`
- `docs/backlog.template.md` → `docs/backlog.md`
- `docs/decisions/0000-template.md` stays as-is (the leading zero ID marks it as the template; first real decision is 0001).

Use the Bash tool: `mv <from> <to>`.

### Step E — Self-delete

```bash
rm -rf .claude/skills/init-project/
```

### Step F — Auto-commit

```bash
git add .
git commit -m "init: project scaffold from template"
```

Show the user the commit hash. Suggest: "Run `/start-sprint` to begin the first {{project.unit_label}}."

## Hard constraints

- Never run if `.claude/project.yml` already exists.
- Never run if working tree is dirty.
- Never push to remote.
- Never leave orphan `{{project.X}}` placeholders after Step B — if any remain, abort before self-delete and surface them.

## When this skill should NOT fire

- The repo already has `.claude/project.yml` (bootstrapped).
- The user is in the template repo itself, not a clone (check: does this repo contain `init-project/SKILL.md` AND a top-level `CLAUDE.md` that says "Template repo agent instructions"?). If yes — refuse, this is the template, not a project.
```

- [ ] **Step 3: Commit**

```bash
cd "C:/Users/NickWork/Code/claude-project-template"
git add .claude/skills/init-project/SKILL.md
git commit -m "feat: init-project bootstrap skill"
```

---

### Task 13: Write template repo `README.md` with examples appendix

**Files:**
- Modify: `C:/Users/NickWork/Code/claude-project-template/README.md` (replace placeholder from T1)

- [ ] **Step 1: Write the file**

```markdown
# claude-project-template

Workflow + doc-spine template for new Claude Code projects. Ships:

- 3 workflow skills: `/start-sprint`, `/wrap-sprint`, `/decision`
- 2 hooks: `chunk-discipline.ps1` (response-length discipline), `hold-this.ps1` (per-session quick-buffer)
- Doc spine: CLAUDE.md, an architecture doc, NORTHSTAR (4 curated seed principles), milestone-plan, decisions/, sessions/, backlog
- 1 bootstrap skill: `/init-project` (walks questions, substitutes placeholders, self-deletes)

## Quick start

```bash
# 1. Clone the template
git clone <this-repo-url> ~/Code/my-new-project
cd ~/Code/my-new-project

# 2. Reinit git (so the new project's history starts clean)
rm -rf .git
git init -b main

# 3. Open in Claude Code, run the bootstrap
# > /init-project
```

`/init-project` walks 9 questions, writes `.claude/project.yml`, substitutes `{{project.X}}` placeholders across the skills + doc-spine stubs, renames `.template.md` files, auto-commits, and self-deletes. After it runs you have a working project skeleton — type `/start-sprint` to begin the first cycle of work.

## What gets parameterized

| Placeholder | What it controls |
|---|---|
| `{{project.project_name}}` | Headers in CLAUDE.md / architecture doc / NORTHSTAR |
| `{{project.unit_label}}` | The word for unit-of-work — `sprint`, `iteration`, `cycle`, etc. |
| `{{project.unit_prefix}}` | Commit-message prefix — `S7:`, `I3:`, `C12:`. |
| `{{project.milestone_format}}` | ID shape — `M{X}-S{Y}`, `{{project.unit_prefix}}{N}`, etc. |
| `{{project.context_doc}}` | Name of the architecture doc — `CONTEXT.md`, `ARCHITECTURE.md`, etc. |
| `{{project.tech_stack}}` | One-liner shown in CLAUDE.md |
| `{{project.test_cmd}}` | Command for the typecheck/test preflight — `npx tsc --noEmit`, `pytest -q`, etc. |
| `{{project.runtime_gate.{mode,description}}}` | How the user verifies a unit-of-work actually works — on-device, web localhost, CLI smoke, none |
| `{{project.critical_rules.{migrations_append_only,one_feature_per_unit}}}` | Numbered references in skill text (named binding survives renumbering) |

## Examples

### Example 1 — TilesApp (mobile app, on-device gate)

Bootstrap answers:

- Project name: `TilesApp`
- Unit-of-work: `sprint`, prefix `S`
- Milestone layer: yes, `M{X}-S{Y}`
- Tech stack: `React Native + Expo, TypeScript, SQLite`
- Test command: `npx tsc --noEmit`
- Runtime gate: `on-device-apk`, description: `dogfood on phone via dev-client`
- Architecture doc: `CONTEXT.md`
- NS seeds: keep all 4, add project-specific later
- Critical rules: keep all 8

### Example 2 — Web app (browser gate)

Bootstrap answers:

- Project name: `Ledger`
- Unit-of-work: `iteration`, prefix `I`
- Milestone layer: yes, `M{X}-I{Y}`
- Tech stack: `Next.js, TypeScript, Postgres`
- Test command: `pnpm typecheck && pnpm test`
- Runtime gate: `web-localhost`, description: `localhost:3000 smoke test`
- Architecture doc: `ARCHITECTURE.md`
- NS seeds: keep 1, 2, 3 (drop "state derives from events" — not relevant here)
- Critical rules: keep all 8

### Example 3 — CLI tool (no runtime gate)

Bootstrap answers:

- Project name: `gh-pr-rollup`
- Unit-of-work: `cycle`, prefix `C`
- Milestone layer: no, flat `C{N}`
- Tech stack: `Go, cobra`
- Test command: `go test ./...`
- Runtime gate: `none`
- Architecture doc: `SPEC.md`
- NS seeds: keep 1, 2, 3
- Critical rules: keep 1, 2, 3, 4, 7, 8 (drop migrations + event-sourced)

## Maintaining the template

The template repo has its OWN `CLAUDE.md` (different from `CLAUDE.md.template`). The own one is for agents working ON the template; the `.template` one is for downstream projects.

When you ship a change to the template, downstream projects DON'T auto-pull it (no upgrade story — by design, for now). If a change should propagate, cherry-pick into each project manually.

## Files included

See `CLAUDE.md` (template's own) for the full file inventory.
```

- [ ] **Step 2: Commit**

```bash
cd "C:/Users/NickWork/Code/claude-project-template"
git add README.md
git commit -m "docs: README with quick-start + examples appendix"
```

---

### Task 14: Smoke test

**Goal:** End-to-end verify that cloning the template + running `/init-project` produces a working project.

Manual test (no automation — the bootstrap is Claude-driven, no script to run headlessly). Performed in a fresh Claude Code session opened on a temp clone of the template.

- [ ] **Step 1: Create temp clone**

```bash
git clone "C:/Users/NickWork/Code/claude-project-template" "C:/tmp/smoke-test-project"
cd "C:/tmp/smoke-test-project"
rm -rf .git
git init -b main
```

- [ ] **Step 2: Open the temp clone in a NEW Claude Code session**

(Manual — open the new directory in Claude Code. The hooks should fire on first prompt.)

- [ ] **Step 3: Run `/init-project` with these answers (simulating TilesApp-like profile)**

- Q1 project name: `SmokeTest`
- Q2 unit-of-work: `sprint`, prefix `S`
- Q3 milestone layer: yes, `M{X}-S{Y}`
- Q4 tech stack: `Node.js, TypeScript`
- Q5 test command: `npx tsc --noEmit`
- Q6 runtime gate: `cli-smoke`, description: `run the CLI against fixtures`
- Q7 architecture doc: `CONTEXT.md`
- Q8 NS seeds: keep all 4
- Q9 critical rules: keep all 8

- [ ] **Step 4: Verify acceptance criteria**

After `/init-project` finishes, check:

```bash
cd "C:/tmp/smoke-test-project"

# 4a. project.yml exists with correct values
cat .claude/project.yml
# Expected: matches answers from Step 3, template_version: "1.0"

# 4b. No orphan placeholders anywhere
grep -rn "{{project\." . --include="*.md" --include="*.yml" 2>&1
# Expected: zero matches

# 4c. .template.md files are renamed
ls -la CLAUDE.md CONTEXT.md docs/NORTHSTAR.md docs/milestone-plan.md docs/backlog.md
# Expected: all files exist, none have .template suffix

# 4d. init-project skill is gone
ls .claude/skills/
# Expected: lists start-sprint, wrap-sprint, decision — NOT init-project

# 4e. Initial commit exists
git log --oneline
# Expected: single commit "init: project scaffold from template"

# 4f. Working tree clean
git status
# Expected: nothing to commit
```

If any check fails, debug → fix in the template repo (not in the smoke-test dir) → re-run smoke test from Step 1.

- [ ] **Step 5: Verify skills actually work**

In the same Claude Code session on the smoke-test dir:

- Run `/start-sprint`. Expected: detects "no previous sprint", asks to start `M1-S1`. The output should reference "sprint" (not "iteration"), "M1-S1" (matching `M{X}-S{Y}` format), and `SmokeTest` (project name).
- Cancel `/start-sprint` before it modifies anything.
- Run `/decision`. Expected: prompts framing, options, etc. References "sprint" naming.
- Cancel before recording.

If skills reference TilesApp-specific strings (`React Native`, `Expo`, `dev-client APK`, etc.) — bug in T3/T4/T5 substitutions. Fix in template, re-test.

- [ ] **Step 6: Clean up**

```bash
rm -rf "C:/tmp/smoke-test-project"
```

- [ ] **Step 7: Document smoke-test outcome**

Append a brief note to the template repo's CLAUDE.md (the OWN one, not `.template`):

```markdown
## Smoke-test history

- 2026-05-13: first end-to-end pass. Profile: TilesApp-like. All acceptance criteria green.
```

Commit:

```bash
cd "C:/Users/NickWork/Code/claude-project-template"
git add CLAUDE.md
git commit -m "docs: log first smoke-test outcome"
```

---

### Task 15: Push to GitHub

**Goal:** Make the template publicly accessible (or private with collaborator access — user's call) for cloning into future projects.

- [ ] **Step 1: Decide public vs private**

Ask the user. Default to **private** (safer; can flip to public later). If shared with a small group of collaborators, private + invites works.

- [ ] **Step 2: Create the remote repo**

```bash
gh repo create claude-project-template --private --source="C:/Users/NickWork/Code/claude-project-template" --remote=origin --push
```

(Replace `--private` with `--public` if user chose public.)

Expected: prints repo URL, pushes main branch.

- [ ] **Step 3: Verify push succeeded**

```bash
cd "C:/Users/NickWork/Code/claude-project-template"
git remote -v
# Expected: origin shows the new repo URL
git log --oneline origin/main
# Expected: matches local main
```

- [ ] **Step 4: Update spec doc with repo URL**

In TilesApp's spec doc at `docs/superpowers/specs/2026-05-13-workflow-skills-template-design.md`, add a "Realized" section near the top noting the repo URL and the smoke-test date.

```bash
cd "C:/Users/NickWork/Code/TilesApp"
```

Edit the spec — add right after the frontmatter:

```markdown
## Realized

- Template repo: `https://github.com/<user>/claude-project-template` (private)
- First smoke-test pass: 2026-05-13
- First real-project bootstrap: (pending)
```

Commit (in TilesApp repo, not template repo):

```bash
git add docs/superpowers/specs/2026-05-13-workflow-skills-template-design.md
git commit -m "docs: mark template spec as realized"
```

---

## Self-Review Notes

(Delete this section after the plan has been executed once.)

- Spec coverage: each acceptance criterion in the spec maps to a task — repo init (T1), skills parameterized (T3-T5), doc-spine rendered (T6-T11), bootstrap skill (T12), smoke test (T14), distribution (T15).
- Placeholder scan: no "TBD" / "TODO" / "fill in details" markers in task content. The architecture spec acknowledges "public/private TBD" as a runtime user choice (T15 Step 1), which is appropriate.
- Type consistency: placeholder names match across spec ↔ skills ↔ project.yml schema ↔ init-project skill. The shared reference table at top of this plan is the source of truth.
- The structural-doc list is handled by rewrite-not-substitute (T4 Step 5) since it's a runtime list-iteration, not a simple value swap.
- T2 ships `hold-this.ps1` wired in settings.json even though TilesApp's current settings.json doesn't wire it. This is a deliberate template improvement; flag in T13 README if users want to drop it.
