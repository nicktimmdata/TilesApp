# Conversation handoff: workflow-skills-template

Wrapped: 2026-05-14 (v2 done — permanent for v1+v2 work; new chat can pick up for first-real-project bootstrap or v3 work)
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
docs/sessions/conversation-workflow-skills-template/handoff.md first
(specifically the "v2 done" section). v2 is shipped on template repo
main (HEAD 35cb285), 19 pm-* skills across 3 packs, 4-profile smoke
test all green. Next moves are either:
  (a) interactive verification of /pm-sprint-start, /pm-decision-explore
      in a fresh Claude Code session on a downstream clone; OR
  (b) first real-project bootstrap (project #2); OR
  (c) v3 work — flag specifics in /pm with the user.
Template repo: https://github.com/nicktimmdata/claude-project-template.
```

---

## v2 done (2026-05-14)

User went to sleep mid-task; this work was executed solo per "make best
guess, log concerns, we can review after" instruction.

### What shipped

- **Plan written:** [docs/superpowers/plans/2026-05-14-workflow-skills-template-v2.md](../../superpowers/plans/2026-05-14-workflow-skills-template-v2.md).
- **ADR written:** [docs/decisions/0020-template-pack-model.md](../../decisions/0020-template-pack-model.md) — 3-pack model locked (Core 13 / Conversation 4 / Dogfood 2).
- **Spec realized:** [docs/superpowers/specs/2026-05-13-workflow-skills-template-design.md](../../superpowers/specs/2026-05-13-workflow-skills-template-design.md) — `## Realized` section updated with v2 details.
- **Template repo at HEAD `35cb285`** on main, pushed to GitHub. 13 v2 commits beyond v1's last commit (`1fcfa42`).

### Pack model (final, per user redirect mid-session)

User initially saw 3-pack proposal (core / narrative / dogfood). Pushed back:
"Conversation handoff is more of a 'pack'. I wouldn't separate user stories
and brainstorm — brainstorm feeds user stories and backlog. Combine narrative
pack and core pack." Final landed model:

- **Core (13 skills):** pm, pm-help, pm-in-flight, pm-sprint-{start,wrap,plan-add},
  pm-decision-explore, pm-backlog-{add,explore}, pm-brainstorm-{add,explore},
  pm-user-story-{add,explore}.
- **Conversation pack (4 skills, opt-in default Y):** pm-conversation-{start,resume,wrap},
  pm-hold-this (paired with hold-this.ps1 hook).
- **Dogfood pack (2 skills, opt-in default = runtime_gate ≠ none):** pm-dogfood-{add,triage}.

Total: 19 pm-* skills + init-project (self-deletes after bootstrap).

### Doc-spine added

4 new templates in template repo's `docs/`:
- `workflow.template.md` — canonical routing source (pack-aware Mustache sections)
- `brainstorm-queue.template.md` — concept entries scaffold
- `user-stories.template.md` — narrative scaffold
- `dogfooding-log.template.md` — friction log scaffold (only renders if dogfood pack on)

### Schema additions to project.yml

```yaml
template_version: "2.0"

packs:
  conversation: true|false
  dogfood: true|false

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
```

### Smoke test results (`scripts/smoke-test.ps1`)

All 4 profiles GREEN on 2026-05-14, ~30 checks per profile:

| Profile | Skills | Docs | Packs |
|---|---|---|---|
| mobile-full | 19 | 9 | all on |
| web-conv-dogfood | 19 | 9 | all on |
| cli-conv-only | 17 | 8 | conv on, dogfood off |
| library-core-only | 13 | 8 | both off |

Acceptance checks include: project.yml shape, zero orphan `{{project.X}}`
placeholders, zero standalone Mustache pack tags post-render, pack-conditional
skills present/absent per selection, doc files renamed correctly, workflow.md
and pm-help reflect installed packs, clean working tree, init commit lands.

### Concerns logged for user review

These are calls I made while you were asleep. All low risk.

1. **Mustache section blocks** — introduced `{{#packs.X}}…{{/packs.X}}` for pack-conditional content in pm/pm-help/pm-in-flight/workflow.md. New for v2. Init-project's Step B.5 documents the renderer behavior (~30 lines of agent instructions, no library). Alternative was ship-all + annotate; section blocks chosen for cleaner rendered output.

2. **Dropped `Co-Authored-By: Claude` line** from pm-sprint-wrap.template. TilesApp version hardcodes Anthropic attribution; template just doesn't include it. Users add their own commit-trailer prefs.

3. **Dropped "parallel-walk protocol" section** from workflow.md.template. TilesApp's source workflow.md documents a TilesApp-specific multi-window dogfood incident. Not generally portable; downstream projects discover this for themselves.

4. **Dogfood pack default = `runtime_gate.mode ≠ none`.** Heuristic, not a rule. CLI projects with cli-smoke gates might still want dogfood. User overrides at Q11.

5. **pm-user-story-add "Migraine tracking" example** genericized → "the existing entries in user_stories doc". Examples are illustrative not load-bearing.

6. **No conversation pack doc-spine files.** Conversation skills write to `docs/sessions/conversation-{slug}/running.md` and `handoff.md` (per-thread files, created at thread-start). No template scaffold needed; `sessions/.gitkeep` from v1 covers it.

7. **`{{project.git.coauthor}}` placeholder NOT added** (per concern #2 — no co-author line in template, so no placeholder needed).

8. **pm-in-flight Pack notes subsection added** per your instruction. Explains conversation + dogfood pack-skip behavior to anyone reading the rendered SKILL.md.

9. **Doc-template naming normalization.** v1 had inconsistent suffix conventions (root: `CLAUDE.md.template`; subdir: `NORTHSTAR.template.md`). My 4 new doc templates were initially `.md.template` (wrong); renamed to `.template.md` to match subdir convention. Root `CLAUDE.md.template` + `CONTEXT.md.template` untouched — they keep v1's `.md.template` convention. Both work via the substitution + rename steps in init-project.

10. **ADR numbered 0020** (not 0007). Worktree branched from a point with only 6 ADRs; main has 19. 0020 is the next-free post-merge number to avoid future conflict. May need rename on merge if any 0007-0019 has been removed; check at merge time.

11. **/pm-in-flight now has Dogfood log line** (net-new — TilesApp's pm-in-flight didn't have this section). Makes sense once dogfooding-log.md is part of doc-spine; gated on `{{#packs.dogfood}}` so non-dogfood projects don't see the row.

### Out of scope (queued separate)

- **Interactive skill-firing verification on downstream clone.** Smoke test is scripted, but a fresh Claude Code session on a clone is needed to verify /pm-sprint-start, /pm-decision-explore, /pm-conversation-start, etc. fire correctly with the substituted values. Worth doing before the second-real-project bootstrap.
- **First real-project bootstrap.** Spec's `## Realized` lists this as `(pending)`. Will happen organically when you clone the template for project #2.
- **Cross-platform hooks.** Hooks are PowerShell. Bash port queued mentally; not a blocker.
- **Upgrade story for downstream projects.** README explicitly notes: when template changes, downstream projects DON'T auto-pull. Cherry-pick manually. Not a v2/v3 problem unless you prioritize it.

### Drift flags

- **TilesApp's `docs/decisions/`** — 0020 added. Other ADRs untouched.
- **TilesApp's `docs/backlog.md`** — no new entries. v2 plan was self-contained; no items deferred.
- **v1 plan stale.** `docs/superpowers/plans/2026-05-13-workflow-skills-template.md` covers T1-T15 (executed). T17 (full pm-* port) was mentioned but never executed there — realized in v2 plan instead. v1 plan can be retired or marked superseded; left as-is for now (corpus record of the v1 phase).

### Files touched

**TilesApp worktree (`claude/silly-mirzakhani-ad8041`):**
- `docs/superpowers/plans/2026-05-14-workflow-skills-template-v2.md` (new, commit `0883a10`)
- `docs/superpowers/specs/2026-05-13-workflow-skills-template-design.md` (Realized section updated for v2)
- `docs/decisions/0020-template-pack-model.md` (new)
- `docs/sessions/conversation-workflow-skills-template/handoff.md` (this file, v2 done section)

**Template repo (`C:/Users/NickWork/Code/claude-project-template/`, pushed to GitHub):**
- 13 v2 commits: `edd9aab` (pm- prefix restore) through `35cb285` (CLAUDE.md update). Full list via `git log 1fcfa42..main --oneline`.
- 19 pm-* skill dirs + init-project
- 4 new doc templates + 3 v1 doc templates + 0000 ADR template
- 1 new `scripts/smoke-test.ps1` (501 lines, 4 profiles, ~30 acceptance checks each)
- README + QUICKSTART rewritten for pack model
- Template's own CLAUDE.md updated with v2 smoke-test history
