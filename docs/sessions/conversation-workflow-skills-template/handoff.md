# Conversation handoff: workflow-skills-template

Wrapped: 2026-05-14 (temp)
Running doc: (none — this thread ran without a prior `/pm-conversation-start`; this handoff IS the corpus record)

---

## What's done

- **v1 template repo shipped.** `https://github.com/nicktimmdata/claude-project-template` (private, on `main` at commit `1fcfa42`).
- **7 skills parameterized + cross-wired.**
  - 3 sprint-level: `start-sprint`, `wrap-sprint`, `decision` (ported from this worktree's older `.claude/skills/`, NOT from main TilesApp's newer `pm-*` versions)
  - 3 conversation-level: `conversation-start`, `conversation-resume`, `conversation-wrap` (ported from main TilesApp's `pm-conversation-*` BUT renamed without `pm-` prefix and rewired to use the 3 non-prefixed sprint skills)
  - 1 bootstrap: `init-project` (9-question flow, self-deletes after running)
- **Doc spine scaffolded.** CLAUDE.md.template, CONTEXT.md.template, NORTHSTAR.template.md (4 seed principles), milestone-plan.template.md, backlog.template.md, decisions/0000-template.md, sessions/.gitkeep — all parameterized with `{{project.X}}` Mustache placeholders against an 11-key schema (project_name, unit_label, unit_prefix, context_doc, milestone_format, tech_stack, test_cmd, runtime_gate.{mode,description}, critical_rules.{migrations_append_only,one_feature_per_unit}).
- **Hooks shipped.** `chunk-discipline.ps1`, `hold-this.ps1` wired via `${CLAUDE_PROJECT_DIR}` paths in settings.json.
- **Scripted smoke test passed.** All 6 acceptance criteria green (project.yml correct, zero orphan placeholders, 5 .template files renamed, init-project self-deleted, init commit landed, working tree clean). Profile used: `SmokeTest / sprint / cli-smoke`.
- **README + QUICKSTART written.** README has parameter table + 3 bootstrap example profiles (mobile / web / CLI). QUICKSTART has 6 mocked prompt/response scenarios showing value-add.
- **TilesApp spec marked Realized.** `docs/superpowers/specs/2026-05-13-workflow-skills-template-design.md` updated on branch `claude/silly-mirzakhani-ad8041` (commit `e4f3d12`) with repo URL + smoke-test date.

## What's next

**The user surfaced two pushbacks at end of session:**

1. **More skills.** Main TilesApp ships 19 `pm-*` skills (~2,253 lines total); template currently ships only 7. The 12 pm-* skills NOT yet in template: `pm` (meta-router), `pm-backlog-add`, `pm-backlog-explore`, `pm-brainstorm-add`, `pm-brainstorm-explore`, `pm-dogfood-add`, `pm-dogfood-triage`, `pm-help`, `pm-hold-this`, `pm-in-flight`, `pm-sprint-plan-add`, `pm-user-story-add`, `pm-user-story-explore`. Plus the 3 conversation skills should be renamed back to `pm-conversation-*` and the 3 sprint/decision skills should be REPLACED with main TilesApp's newer `pm-sprint-start` / `pm-sprint-wrap` / `pm-decision-explore` versions.

2. **Keep `pm-` prefix.** User likes it. Renaming was wrong — undo.

**Recommendation given (not yet executed):** don't roll back GitHub state, write a v2 plan first. Design questions to resolve before any code:
- **Subset selection.** Do all 19 pm-* skills ship to every project? Some are project-archetype-specific (dogfood-* needs a runtime-gate friction log; user-story-* assumes narrative-story corpus). Probably needs an `/init-project` Q like "want brainstorm + user-story families?"
- **Schema additions.** brainstorm-queue path, user-story file family path, dogfood-log path — new doc-spine entries.
- **File structure.** flat `.claude/skills/pm-*` (matches main TilesApp) or grouped `.claude/skills/pm/<verb>/` ? Lean flat.
- **Cross-ref policy.** If all pm-* ship together, `/pm-X` refs stay literal. Cleaner than current T16 rewires.
- **`pm-hold-this` ↔ `hold-this.ps1` hook coupling.** Skill says "Hook-handled buffer." Verify the existing template hook IS the partner (likely yes, both come from TilesApp).
- **`pm` meta-router skill.** Should ship if full family present; useless otherwise.

**User asked:** "can we do a handoff for a fresh context window" — they want to switch chats before tackling the v2 plan. This doc is the handoff.

## Files touched

**TilesApp worktree (branch `claude/silly-mirzakhani-ad8041`):**
- `docs/superpowers/specs/2026-05-13-workflow-skills-template-design.md` — added `## Realized` section (commit `e4f3d12`)
- `docs/sessions/conversation-workflow-skills-template/handoff.md` — this file

**Template repo (`C:/Users/NickWork/Code/claude-project-template/`, separate git repo, pushed to GitHub):**
- 17 commits from `4946def` (init) through `1fcfa42` (latest). Full log via `git log --oneline` in that dir, OR `gh repo view nicktimmdata/claude-project-template`.

## Files to read first (next agent)

In this order — should take ~10-15 minutes:

1. **This handoff doc** — you are here.
2. **`docs/superpowers/specs/2026-05-13-workflow-skills-template-design.md`** — original spec. Read the `## Realized` section at top for current state.
3. **`docs/superpowers/plans/2026-05-13-workflow-skills-template.md`** — v1 plan, fully executed. T1-T15 are done. T16 (conversation port) was extra-plan and is done. T17 (full pm-* ecosystem port) was created but never executed — the user paused for replanning.
4. **`C:/Users/NickWork/Code/claude-project-template/QUICKSTART.md`** — current value-framing doc (6 mocked scenarios). Read to understand what the template currently does well.
5. **`C:/Users/NickWork/Code/claude-project-template/.claude/skills/`** — the 7 currently-shipped skill SKILL.md files. Skim to internalize the parameterization conventions.
6. **`C:/Users/NickWork/Code/TilesApp/.claude/skills/pm/SKILL.md`** and **`pm-help/SKILL.md`** — read these first when you start the v2 plan to understand the meta-shape of the full pm-* ecosystem.

## Key locked conventions / decisions

- **Mustache placeholder syntax** — `{{project.X}}` and `{{project.X.Y}}`. No nesting. No new keys without schema extension.
- **Schema = 11 keys** (see top of v1 plan at lines 48-72). Schema additions for v2 are an open decision.
- **Slash-command names stay literal** in skill text (e.g., `/wrap-sprint` not `{{project.X-skill}}/wrap`). Skills name each other directly.
- **YAML field name `sprint:` in ADR frontmatter is parameterized** — uses `{{project.unit_label}}:` so `iteration: M1-I3` is valid for projects that pick `iteration` as the unit-of-work word.
- **Cross-skill consistency on `sprint`.** Where the word "sprint" appears as a unit-of-work concept (not a slash-command name), it gets parameterized to `{{project.unit_label}}`. Reviewer caught 6 missed instances in `decision/SKILL.md` at T5 — re-verify when porting newer pm- versions.
- **Grammar of mid-sentence substitutions.** Verb-phrase values for `runtime_gate.description` (e.g., `dogfood on phone via dev-client`) must be parenthesized when used mid-sentence, OR rephrased to read as standalone clause. T3 + T16 both caught + fixed these.
- **`runtime_gate.mode` enum** is `on-device-apk | web-localhost | cli-smoke | deploy-staging | none`.
- **`structural_docs` is empty by default** in project.yml. Pairs (`{source, doc}`) get added via `/decision` as the project discovers structural docs that need maintenance. This is how `wrap-sprint` Step 3(f) and `conversation-wrap` Step 2b drift-flag scan iterate.
- **`docs/decisions/0000-template.md` stays as-is during bootstrap** — leading-zero ID marks it as the template; first real decision is `0001`.
- **`/init-project` self-deletes** after Step F. Never run in the template repo itself; only in downstream clones.
- **The `pm-` prefix is preferred.** v1 dropped it on the 3 conversation-* skills. v2 should restore it.

## Out of scope (queued separate)

- **TilesApp's own sprint work** (M1-S7 Goals etc.) is unrelated. This conversation has been entirely about the template repo.
- **Upgrade story for downstream projects.** README explicitly notes: when template changes, downstream projects DON'T auto-pull. Cherry-pick manually. Not a v2 problem unless user prioritizes it.
- **Cross-platform hooks.** Hooks are PowerShell. A bash port is queued mentally but not on the plan.
- **First real-project bootstrap.** Spec's `## Realized` lists this as `(pending)`. Will happen organically when the user clones the template for project #2.

## Drift flags surfaced

- **`docs/superpowers/plans/2026-05-13-workflow-skills-template.md`** — v1 plan now stale relative to current state. The plan covers T1-T15; T16 (conversation port) executed without plan update. T17 (full pm-* port) created but not executed. Next session should either retire the v1 plan or supersede it with v2.
- **TilesApp `docs/decisions/`** — no ADRs created for "drop pm- prefix on ported skills" (T16) or "rename back" (v2 question). Both are reasonable `/decision` candidates if you want a corpus record. Currently the reasoning lives only in this handoff + the relevant commits.
- **TilesApp `docs/backlog.md`** — could log "v2 template = full pm-* ecosystem port" as a build-when item if you don't want to start it immediately.

## Suggested startup prompt for new chat

```
Resume the workflow-skills-template work. Read
docs/sessions/conversation-workflow-skills-template/handoff.md first.
Then look at the v1 plan + spec + current template repo state. The
user wants a v2 implementation plan that (a) restores the pm- prefix
on all skills, (b) ports the remaining ~13 pm-* skills from main
TilesApp (`/Users/NickWork/Code/TilesApp/.claude/skills/pm-*`), and
(c) handles subset selection + schema extensions + cross-ref policy
for the larger ecosystem. Do NOT start porting code yet — produce the
v2 plan and walk decisions first. Template repo is at
`C:/Users/NickWork/Code/claude-project-template/` (separate repo,
pushed to https://github.com/nicktimmdata/claude-project-template).
```
