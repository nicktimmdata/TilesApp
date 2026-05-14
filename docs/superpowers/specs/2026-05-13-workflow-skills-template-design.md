---
title: Workflow & PM Skills Template
date: 2026-05-13
status: draft
source: TilesApp workflow stack (`.claude/skills/{start-sprint, wrap-sprint, decision}` + hooks + doc spine)
purpose: Package TilesApp's project-management workflow as a reusable template so a second project can bootstrap with the same skills, doc structure, and conventions.
---

## Realized

- Template repo: `https://github.com/nicktimmdata/claude-project-template` (private)
- **v1** smoke-test pass: 2026-05-13 (scripted bootstrap simulation; 7 skills, 4 doc templates, single SmokeTest profile)
- **v2** smoke-test pass: 2026-05-14 (`scripts/smoke-test.ps1`, 4 profiles all green: mobile-full / web-conv-dogfood / cli-conv-only / library-core-only). Final state at commit `35cb285`: 19 pm-* skills across 3 packs (core 13 + conversation 4 + dogfood 2), 4 new doc-spine templates (workflow / brainstorm-queue / user-stories / dogfooding-log), Mustache section processing for pack-conditional rendering, init-project Q10/Q11 pack toggles. See `docs/superpowers/plans/2026-05-14-workflow-skills-template-v2.md` for the v2 plan and `docs/decisions/0014-template-pack-model.md` for the pack-model decision.
- Interactive `/pm-sprint-start` verification pending fresh Claude Code session on a downstream clone.
- First real-project bootstrap: (pending — user choice when project #2 starts).

## Goal

Create a standalone template repository that, when cloned into a new project, produces a working `.claude/` skill suite (`start-sprint`, `wrap-sprint`, `decision`), supporting hooks, and a parameterized doc spine (CLAUDE.md, CONTEXT-equivalent, NORTHSTAR, milestone-plan, decisions/, sessions/, backlog) — all wired together and ready to use.

The trigger is the second project. Long-term, the template should scale to N projects without forking the skills per project beyond what's strictly project-specific.

## Background

The TilesApp `.claude/` workflow stack consists of:

- **3 skills**: `start-sprint`, `wrap-sprint`, `decision`
- **2 hooks**: `chunk-discipline.ps1`, `hold-this.ps1` (PowerShell, UserPromptSubmit)
- **1 settings file**: `.claude/settings.json` wires the hooks
- **Doc spine**: `CLAUDE.md`, `CONTEXT.md`, `docs/NORTHSTAR.md`, `docs/milestone-plan.md`, `docs/decisions/`, `docs/sessions/`, `docs/backlog.md`, `docs/data-model.md`, `docs/ui-map.md`

An audit (this session) found:

- Hooks: 100% generic, copy-as-is
- Skills: 70-90% generic structure; project-coded content concentrated in 5 hotspots:
  1. Sprint/unit naming convention (`S{N}` + `M{X}-S{Y}`)
  2. Test gate command (`npx tsc --noEmit`)
  3. Runtime verification mode (dev-client APK)
  4. Structural-doc path pairs (e.g. `migrations/sqlite/` → `data-model.md`)
  5. Critical Rule citations by number
- Doc spine: shape is generic, content is per-project

## Design decisions (locked)

### Form factor

- **Hybrid template** — generic skills + doc-spine stubs ship together in one repo. Per-project copies after clone. Doc-spine content stays per-project (NORTHSTAR/CLAUDE/milestone-plan content differs per product).
- **Distribution**: GitHub repo. Clone + reinit git for each new project. Public/private TBD.
- **Not a plugin** — per-project files own their copies; no shared runtime source.

### File layout (template repo root)

```
claude-project-template/
├── README.md                          # template usage + examples appendix
├── CLAUDE.md                          # template repo's OWN instructions (not for downstream)
├── CLAUDE.md.template                 # downstream CLAUDE.md with Critical Rules (curated) + Current Status block
├── CONTEXT.md.template                # downstream architecture doc (filename parameterized via init-project)
├── .gitignore                         # generic; covers .claude/holds/, OS junk, common build artifacts
├── .claude/
│   ├── settings.json                  # uses ${CLAUDE_PROJECT_DIR}, NOT absolute paths
│   ├── hooks/
│   │   ├── chunk-discipline.ps1       # copied as-is
│   │   └── hold-this.ps1              # copied as-is
│   └── skills/
│       ├── start-sprint/SKILL.md      # contains {{project.x}} placeholders
│       ├── wrap-sprint/SKILL.md       # contains {{project.x}} placeholders
│       ├── decision/SKILL.md          # contains {{project.x}} placeholders
│       └── init-project/SKILL.md      # bootstrap flow; self-deletes after run
└── docs/
    ├── NORTHSTAR.template.md          # frontmatter + section headers + curated seed principles
    ├── milestone-plan.template.md     # table format only
    ├── backlog.template.md            # section headers (Open decisions / Edge cases / Build-when)
    ├── decisions/
    │   └── 0000-template.md           # ADR template with frontmatter
    └── sessions/
        └── .gitkeep
```

Note: if user picks a non-default architecture doc name during bootstrap (e.g. `ARCHITECTURE.md`), `CONTEXT.md.template` is renamed accordingly. Same substitution mechanic as suffix-stripping, plus a base rename.

Naming convention: files with `.template.md` suffix are scaffolds for downstream projects. Files without the suffix (skills, hooks, settings, template repo's own README/CLAUDE) are functional in the template repo itself. Bootstrap strips the `.template` suffix after substitution.

### Parameterization

**Substitution syntax**: `{{project.unit_label}}` (Mustache-style).

**Substitution timing**: one-shot at bootstrap. Skills end up as plain text in each project — no runtime config-loading.

**`project.yml` location & lifetime**: `.claude/project.yml`, written at bootstrap, **kept** as a record of choices. Editing yml after bootstrap does NOT auto-update skill files (one-shot model). User edits skill files directly if mid-flight rename needed.

**Organization**: grouped by likelihood-of-change.

```yaml
# .claude/project.yml — written by /init-project at bootstrap. Record of choices.
# Editing this file does NOT re-substitute skills (one-shot model). Hand-edit skills directly.

template_version: "1.0"

must_enter:
  project_name: "TilesApp"
  unit_label: "sprint"              # the user-facing word
  unit_prefix: "S"                  # commit prefix
  context_doc: "CONTEXT.md"         # parameterized architecture doc filename

seeded_commonly_changed:
  milestone_format: "M{X}-S{Y}"     # or "{N}" / "I{N}" / etc.
  test_cmd: "npx tsc --noEmit"      # or "" for none
  runtime_gate:
    mode: "on-device-apk"           # or web-localhost / cli-smoke / deploy-staging / none
    description: "dogfood on phone via dev-client"
  structural_docs: []               # populated organically via /decision over time
  critical_rules:                   # named bindings (rule keys); numbers shift if user adds/removes
    migrations_append_only: 5
    one_feature_per_unit: 8

unlikely_to_change:
  placeholder_syntax: "mustache"    # {{project.x}}
  hook_paths_relative: true         # use ${CLAUDE_PROJECT_DIR}
```

### Bootstrap flow (`/init-project`)

Skill in `.claude/skills/init-project/SKILL.md`. Runs once on freshly-cloned template. Walks question prompts → writes `project.yml` → substitutes placeholders → auto-commits → self-deletes.

**Question order:**

1. Project name
2. Unit-of-work term + prefix → `unit_label`, `unit_prefix`
3. Milestone layer? Y/N → `milestone_format` or just `{N}`
4. Tech stack one-liner → seeds CLAUDE.md
5. Test command (or "none") → `test_cmd`
6. Runtime verification gate → `on-device-apk` / `web-localhost` / `cli-smoke` / `deploy-staging` / `none`
7. Architecture doc name → defaults to `CONTEXT.md`
8. Adopt seeded NS principles? → keep all / pick subset / blank
9. Adopt seeded Critical Rules? → keep all / pick subset / blank

**Structural-doc pairs** are intentionally NOT collected at bootstrap. Most projects don't know them day 1. They get added organically via `/decision` as the project discovers them.

**"I don't know yet" handling**: sensible defaults that mean "no opinion." Skills degrade gracefully — e.g., `wrap-sprint` Step 1.5 (test gate) skips itself when `runtime_gate.mode == none`; `test_cmd: ""` causes preflight to skip the typecheck step silently.

**Re-runnability**: one-shot. Skill self-deletes at end. If user needs to change params later, they hand-edit `project.yml` (record) and the skill files (where substitution landed).

**Auto-commit**: bootstrap stages all files (including its own deletion) and commits with message `init: project scaffold from template`. User can amend if they want a different message.

### Seeded content (the "curated starter pack")

Template ships **structure + a curated generic seed** for NS principles and Critical Rules. Not blank (cold start), not full-TilesApp (biases new project).

**Seeded North Star principles** (generic, applies to most software projects):
1. Earn complexity (default = don't add it)
2. User mental model wins (code names stay internal)
3. Reusable & modular (prefer one general thing over many specific ones)
4. State derives from events (history > mutable fields, where it fits)

User picks any subset or all, or starts blank. Adds project-specific NS via `/decision` later.

**Seeded Critical Rules** (generic):
1. Read CLAUDE.md and `{{context_doc}}` at session start
2. Migrations are append-only (skip if project has no migrations)
3. Surgical changes — touch only what the task requires
4. One unit-of-work = one shippable feature
5. Tests for critical logic
6. Forward-plan notes write to `docs/sessions/{{milestone_format}}-prep.md`

Same pick-subset-or-blank UX.

**"Pick subset" mechanic**: bootstrap shows each seeded item with `[y/n]`. User answers per item. Kept items go into the rendered `CLAUDE.md` / `NORTHSTAR.md` and get renumbered sequentially. The `critical_rules` keys in `project.yml` (`migrations_append_only: 5`, etc.) reflect the final numbering after subset selection — so wrap-sprint's "Critical Rule #5" references stay correct via the named binding.

### Override path

- Skills are plain text per-project after bootstrap. Edit directly.
- No upstream-pull helper. Manual cherry-pick if template improves later. Build `/upgrade-template` only when there's evidence of pain (YAGNI for now).
- `template_version` in `project.yml` lets future-you know which template-vintage spawned this project.

## Out of scope

- iOS/Android stack scaffolding (no `package.json`, no `app.json`) — template is workflow-only
- CI configs — project-specific
- Examples library inside dropped projects — examples live in template repo's README appendix
- Plugin packaging — explicitly rejected
- Cross-project sync of skill changes — accepted divergence
- Visual design system (`docs/design/`) — TilesApp-specific, not template-able

## Acceptance criteria

The template is "done" when:

1. Cloning the template repo + running `/init-project` produces a new project with:
   - `.claude/settings.json` referencing hooks via `${CLAUDE_PROJECT_DIR}`
   - `.claude/skills/{start-sprint, wrap-sprint, decision}/SKILL.md` with all `{{project.x}}` placeholders substituted
   - `.claude/project.yml` recording the chosen values + `template_version`
   - `CLAUDE.md`, `CONTEXT.md` (or chosen name), `docs/NORTHSTAR.md`, `docs/milestone-plan.md`, `docs/backlog.md` rendered from templates with project-specific content
   - `docs/decisions/0000-template.md` present, `docs/sessions/` empty
   - `init-project/SKILL.md` deleted
   - Initial commit: `init: project scaffold from template`
2. Running `/start-sprint` in the new project succeeds — reads the rendered docs, performs the workflow correctly with the chosen `unit_label` and `milestone_format`.
3. Running `/wrap-sprint` in the new project succeeds — uses the chosen `test_cmd`, applies the chosen `runtime_gate` mode (or skips the gate when `mode == none`).
4. `/decision` works against the rendered `docs/decisions/` and writes heavy/light decisions with the chosen naming.
5. TilesApp's own `.claude/` continues to work unchanged — template work does NOT modify TilesApp's skills in place.

## Implementation pointers

Roughly in order. Detailed plan in a follow-up via writing-plans skill.

1. Create new repo `claude-project-template` (local first; GitHub later).
2. Copy TilesApp hooks + settings.json → adjust paths to `${CLAUDE_PROJECT_DIR}`.
3. Copy TilesApp skills → introduce `{{project.x}}` placeholders at the 5 hotspots. Diff each skill against the original to verify only project-coded strings became placeholders.
4. Write `CLAUDE.md.template`, `CONTEXT.md.template`, `docs/NORTHSTAR.template.md`, `docs/milestone-plan.template.md`, `docs/backlog.template.md`, `docs/decisions/0000-template.md` as scaffolds with the curated seeds.
5. Write `init-project/SKILL.md` — the question flow, substitution logic, auto-commit, self-deletion.
6. Build a smoke test: clone template into a throwaway dir, run `/init-project` with mock answers, verify acceptance criteria pass.
7. Iterate skills against the smoke test until clean.
8. Spawn second project via the template.

## Open questions

None. All design forks resolved during brainstorming (2026-05-13 session).

## Notes

- Spec lives in TilesApp's `docs/superpowers/specs/` because the brainstorming originated here. Once the template repo exists, this spec can be copied/moved into it as the inception doc.
- Caveman mode was active during brainstorming; this spec is written in standard prose (per caveman mode boundaries: docs read months later need clarity).
