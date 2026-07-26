# PM-Skill Update Plan — bring TilesApp's installed PM skills up to the current template

**Author:** planning session (2026-07-10). **Executor:** a *separate fresh session*.
**Source of truth (new):** `C:/Users/NickWork/Code/claude-project-template/.claude/skills/` (19 `pm-*` + `init-project`, TEMPLATE form — unrendered `{{project.X}}` + `{{#packs.X}}` blocks).
**Target (installed):** `C:/Users/NickWork/Code/TilesApp/.claude/skills/` (19 matching `pm-*` already substituted with real values + **2 extras** `pm-render-companion`, `pm-sidebar`; **no** `.claude/project.yml`).

---

## ⚠️ CRITICAL WARNINGS — READ FIRST, DO NOT SKIP

1. **TilesApp working tree is DIRTY and on a DETACHED HEAD.** At plan-write time:
   - `HEAD detached at 4e02460` (NOT on a branch).
   - Modified: `CLAUDE.md`, `docs/sessions/conversation-bottom-sheet-ux-pattern/running.md`, `src/components/BottomSheet.tsx`, `src/components/forms/FormShell.tsx`.
   - Untracked: `ADR-FRONTMATTER-CLEANUP-HANDOFF.md`, two `docs/design/handoff-drafts/*.html`.
   - **Before touching any skill:** re-run `git -C C:/Users/NickWork/Code/TilesApp status`, get onto a real branch (`git switch -c chore/pm-skill-update`), and commit/stash the unrelated in-flight work. The skill edits must land as their own commits, not tangled with the BottomSheet/FormShell work.

2. **Every skill-file diff / line ref in this plan may be STALE.** The tree was dirty and the template keeps moving. The executor MUST re-diff each skill pair before editing. Treat this doc as the map, not the territory.

3. **A blind re-render REGRESSES TilesApp.** TilesApp's installed `pm-sprint-start`, `pm-sprint-wrap`, `pm-decision-explore`, and several others carry **local features the generic template never had** (design-file mapping via `pm-render-companion`, superpowers execution-mode detection + plan-format fork, UI-mock graduation, `affected_files` wrap-gate + backing-visual capture). The template *omits* these, it does not *supersede* them. **Do NOT overwrite installed skills wholesale from the template.** Every "changed" skill below is a **hand-merge**, not a copy.

4. **The template is BEHIND TilesApp on some skills** (`pm-user-story-*`, all `pm-conversation-*`). TilesApp independently adopted a per-file user-stories model (`docs/user-stories/NNN-slug.md` + README index) and richer conversation-doc pillars. **Leave those installed skills alone** — pulling the template version would be a downgrade.

5. **No `.claude/project.yml` exists.** TilesApp was bootstrapped before the `init-project`/`project.yml` system. The new template skills (esp. `pm-sprint-wrap` Pass C) read values from `project.yml`. Reconstructing one is **recommended** (see §4) but is itself a decision.

---

## 1. TL;DR — what's actually new, and the one decision that gates it

The template's evolution since TilesApp was installed is **one coherent epic: the "backlog" refactor**, in three waves (from `git -C .../claude-project-template log`):

- **Phase-1** (`0bb2507`→`4713873`): backlog moved from a **single file** (`docs/backlog.md`, 4 sections: *Needs-triage / Build-when / Edge cases / Tunables*) to a **per-file work-item directory** (`docs/backlog/NNNN-slug.md`, each with `type:` {bug|feature|enhancement|watch} + `status:` {triage|in-triage|accepted|scheduled|in-build|shipped} frontmatter). Pins moved from a `**Pinned:**` body line to a frontmatter `pinned:` field. Ids allocated by scanning highest `NNNN-` prefix.
- **Phase-2** (`1623704` — the flagged commit): the **sprint lifecycle** wiring — `scheduled`/`in-build`/`shipped` states get writers. schedule-in (`pm-sprint-plan-add` + `pm-sprint-start`), ship-sweep + reconcile (`pm-sprint-wrap`), archive to `docs/backlog/shipped/`, synced `sprint:`/`scheduled:` fields.
- **Two riders:** decisions "pin" converged to frontmatter (`b85f3d6`), and an `in-build` writer + concurrency lock (`build_owner:`/`build_started:` fields; `9d008bb`).

**TilesApp is entirely on the OLD single-file backlog model.** Everything worth pulling is gated on migrating that surface.

### THE gating decision (see Open Questions Q1)
> **Do we adopt the per-file backlog model (`docs/backlog.md` → `docs/backlog/*.md`) at all?**

- **If YES:** it's a **data migration** (split the current `docs/backlog.md` into per-file items with frontmatter) **plus** a coordinated hand-merge of ~11 skills. This is the full update. High value (unlocks the whole sprint lifecycle), real cost.
- **If NO:** there is essentially nothing else to pull — every other template delta is either backlog-model vocab (meaningless without the migration) or a template *regression* vs TilesApp. The update collapses to: optionally add the decisions `pinned:` convention (§ pm-decision-explore) and reconstruct `project.yml`. Everything else is "leave as-is."

**Recommendation:** treat this as **one bundled migration** (backlog surface + the 11 skills together), executed on a branch, verified end-to-end, *or* explicitly defer the whole thing. Do **not** update the backlog-vocab skills piecemeal — they currently correctly describe TilesApp's live single-file backlog; changing their vocab before the data moves would make them reference a `docs/backlog/*.md` structure that doesn't exist.

---

## 2. Per-skill change table (all 21 installed skills)

Legend — **Action:** `HAND-MERGE` = port specific new logic, preserve local features; `REBUILD` = replace flow (still keep any local hooks); `PORT-ADDITIVE` = clean additive, no conflict; `VOCAB-ONLY` = backlog-model wording, gated on migration; `LEAVE` = no change (installed equal-or-richer); `PRESERVE` = TilesApp-local, not in template.

| Skill | Changed? | What changed (template newer) | Action |
|---|---|---|---|
| **pm-backlog-add** | MATERIAL | Storage flips single-file→per-file dir; `type:`+`status:` frontmatter replaces 4-section selector; recursive id scan `docs/backlog/**/*.md` (incl. `shipped/`) for monotonic ids; emits `0000-template.md`-shaped frontmatter (`id/type/status/summary/surfaced/trigger/sprint/scheduled/pinned`, bug→`severity:`+Repro, watch→`trigger:`); pins→frontmatter; never sets `in-triage`. | **REBUILD** (core writer of the new model) |
| **pm-backlog-explore** | MATERIAL | Installed is a "barebones stub"; template is a real flow: refine = in-place `triage→in-triage→accepted` status transition (not a section move); sole writer of `in-triage` WIP marker; **preserves** `pinned:` on accept (installed strips it — opposite); candidate lookup = grep `^status: triage`. | **REBUILD** |
| **pm-sprint-plan-add** | MATERIAL (additive) | New "schedule-in" step: grep backlog for the note's target item; if `status: accepted` → propose flip to `scheduled` + set `sprint: <milestone_format>` + `scheduled: {today}`, and rewrite the prep-doc note to lead `schedule NNNN-slug:` (so wrap reconcile can match note↔item); refuse to schedule `triage`/`in-triage`; never set `sprint:` to a session number. Installed touches backlog not at all. | **PORT-ADDITIVE** (no conflict with installed) |
| **pm-sprint-start** | MIXED | Template adds: (a) dual-source pin scan — backlog pins via frontmatter `pinned:` not `**Pinned:**` body line; (b) Step-1 "sprint-relevant backlog" scan in 3 tiers (`scheduled` w/ `sprint:`==this milestone; `accepted` w/ matching `trigger:`; `in-build` w/ lock owner); (c) **new Step 5.5 "claim committed items → `in-build`"** writing `status/sprint/scheduled/build_owner/build_started` (the concurrency lock). **Local features to PRESERVE:** `docs/design/README.md` read, Step 3.5 design-file mapping (`pm-render-companion`), Step 4.5 superpowers plan-format fork. | **HAND-MERGE** |
| **pm-sprint-wrap** | MIXED | Template adds: (a) conventions rewritten to per-file `type`/`status`; (b) **new "Pass B — backlog lifecycle": ship-sweep** (`scheduled`|`in-build` w/ `sprint:`==delivered slot → `git mv → docs/backlog/shipped/` + `status: shipped`, lazy-create `shipped/`) **+ reconcile** (3 drift cases: orphaned note / stale schedule / scheduled-undelivered); (c) Pass C generalized to a `structural_docs` list from `project.yml` (replaces hardcoded `migrations/sqlite→data-model.md`, `src/screens→ui-map.md`); (d) Pass A routes new edge cases via `/pm-backlog-add type:`; (e) drops the `Co-Authored-By: Claude Opus 4.7` commit trailer. **Local features to PRESERVE:** Step 0 execution-mode detection (superpowers), Pass E UI-mock graduation, user-stories status-flip step. | **HAND-MERGE** |
| **pm-in-flight** | MATERIAL | Backlog reads split into two per-file sources: "Backlog (triage)" (`status: triage`, count) + **new "Backlog (WIP)"** (`status: in-triage`|`in-build`, listed for interruption recovery); pins via frontmatter `pinned:` across `backlog*.md`+`decisions*.md`; stories-in-draft source changes `status:new/shaped`→`maturity: Draft` (⚠ vocab mismatch — see Q4); pack-conditional conversation/dogfood sections (already resolved at bootstrap for TilesApp). | **HAND-MERGE** (re-derive backlog sections; keep TilesApp's story-source unless stories migrate too) |
| **pm-decision-explore** | MIXED | Template ADDS the decisions `pinned:` frontmatter convention (pin-frontmatter-convergence): `pinned:` field + prose "meaningful only while `status: open`; auto-unpin on terminal"; adds a self-check clause (history +1 per amend; resolving carve-out net-decreases `open_specifics`). Template **DROPS** (TilesApp-only, keep!) the `affected_files:` manifest + mandatory-manifest section wired to `/pm-conversation-wrap` gate, and the `/pm-render-companion` visual-aid + backing-visual capture. | **HAND-MERGE** (add `pinned:` + self-check; PRESERVE `affected_files` + visuals) |
| **pm** | VOCAB | Routing table + pin mechanics reference the new `type:`/`status:` model + frontmatter-vs-body-line pin split. Correctly describes TilesApp's *current* single-file backlog today. | **VOCAB-ONLY** (only alongside migration) |
| **pm-help** | VOCAB | Verb glossary + pin block reference new model (`status: triage`, "refine triage→accepted"). | **VOCAB-ONLY** |
| **pm-brainstorm-explore** | VOCAB | Deliverable-routing line: "pick `type`+`status`" replaces "pick the section". Installed otherwise richer (has Example flow). | **VOCAB-ONLY** |
| **pm-dogfood-triage** | VOCAB | Routing: "pick `type`/`status`" replaces "pick section". | **VOCAB-ONLY** |
| **pm-brainstorm-add** | cosmetic | Only a vocab echo in the Inputs list ("triage/accepted" vs "build-when"). Installed adds real logic template lacks (`Tied to`/`Intended outcome` required fields, Step 1.5 gate, Example flow). | **LEAVE** (optional 1-line vocab touch w/ migration) |
| **pm-user-story-add** | none | Template is on the OLD single-file H2-section stories model; **installed is newer** (per-file `docs/user-stories/NNN-slug.md` + frontmatter + README index). | **LEAVE** |
| **pm-user-story-explore** | none | Template is an explicit "barebones stub"; installed vastly richer (status-graduation table, `related_to`, backing-visual capture, README lockstep). | **LEAVE** |
| **pm-conversation-start** | none | Installed richer (5 sections incl. `## Working artifact`+`## Held`, `affected_files` coupling) vs template's 3. | **LEAVE** |
| **pm-conversation-resume** | none | Installed adds `## Held` stale-buffer check. Template lacks it. | **LEAVE** |
| **pm-conversation-wrap** | none | Installed adds affected_files audit / permanent-wrap gate / visuals triage / Held check. Template lacks all. | **LEAVE** |
| **pm-dogfood-add** | none | Identical flow; installed's abort message (line ~47) is a stale one-time-bootstrap reference — trivial optional cleanup only. | **LEAVE** |
| **pm-hold-this** | none | Byte-identical logic modulo path placeholder. | **LEAVE** (but see hook-wiring flag §5) |
| **pm-render-companion** | n/a | **Not in template.** TilesApp-local service skill (HTML decision aids; hard-codes `docs/design/handoff-drafts/`, `G:\My Drive\Claude\TilesApp\...`, `docs/visuals-lifecycle.md`). Called by sprint-start/decision-explore/brainstorm-explore/user-story-explore. | **PRESERVE** |
| **pm-sidebar** | n/a | **Not in template.** TilesApp-local subagent-offload skill (routes to `delegating-isolated-decisions`, cavecrew investigator/reviewer; cites TilesApp docs). | **PRESERVE** |

**Count: ~11 skills need material change** — 6 core backlog/sprint (`pm-backlog-add`, `pm-backlog-explore`, `pm-sprint-plan-add`, `pm-sprint-start`, `pm-sprint-wrap`, `pm-in-flight`), 1 decisions (`pm-decision-explore`, the `pinned:` add), 4 vocab-only (`pm`, `pm-help`, `pm-brainstorm-explore`, `pm-dogfood-triage`). **8 leave-as-is. 2 extras preserved.**

---

## 3. The backlog data migration (`docs/backlog.md` → `docs/backlog/*.md`)

This is the prerequisite for all "MATERIAL/VOCAB" skill edits. It is a *content* migration, separate from skill edits.

**Current state:** `docs/backlog.md` — 4 sections (Needs triage / Build-when / Edge cases / Tunables). Entries are `### Title` blocks with `**Surfaced:**`, `**Trigger:**`, optional `**Pinned:**` body lines.

**Target state (from `claude-project-template/docs/backlog/`):**
- One file per item: `docs/backlog/NNNN-slug.md`, ids zero-padded from `0001`.
- `docs/backlog/0000-template.md` (copy the template's, substitute TilesApp values) + `docs/backlog/README.md` (the type/status model + the **live-corpus invariant**: `docs/backlog/*.md` is live, `docs/backlog/shipped/*.md` is archive).
- Per-item frontmatter: `id / type / status / summary / surfaced / trigger / sprint / scheduled / pinned` (+ `severity:`+Repro for bugs; `build_owner`/`build_started` only when `in-build`).
- **Section→field mapping** for the migration:
  | Old section | New `type` | New `status` |
  |---|---|---|
  | Needs triage | best-guess (bug/feature/enhancement/watch) | `triage` |
  | Build-when | feature (usually) | `accepted` |
  | Edge cases | `watch` | `accepted` |
  | Tunables | `enhancement` | `accepted` |
  - `**Pinned:**` body line → frontmatter `pinned: YYYY-MM-DD`.
  - `**Trigger:**` → `trigger:` field.
- **Reference files to copy+substitute** (from template): `docs/backlog/0000-template.md`, `docs/backlog/README.md`. Substitute `{{project.*}}` with TilesApp values (see §4).

**Decision points inside the migration:** see Q2 (big-bang vs lazy migration), Q3 (how much to hand-classify old entries' `type`).

**Note the existing `docs/backlog.md` head already documents its own 4-section model + pin semantics** — that prose is what the new `docs/backlog/README.md` replaces.

---

## 4. Reconstruct `.claude/project.yml` (recommended)

Without it, the new `pm-sprint-wrap` Pass C (structural_docs) and any future `/init`-style tooling have no config to read. Reconstruct from values already baked into the installed skills. **Inferred values (verify each before writing):**

```yaml
template_version: "2.0"

must_enter:
  project_name: "TilesApp"
  unit_label: "sprint"
  unit_prefix: "S"
  context_doc: "CONTEXT.md"          # confirmed: C:/Users/NickWork/Code/TilesApp/CONTEXT.md exists (32KB)

seeded_commonly_changed:
  milestone_format: "M{X}-S{Y}"      # confirmed in installed skills + backlog (M1-S7 etc.)
  tech_stack: "React Native + Expo, TypeScript, SQLite"   # verify against CLAUDE.md/CONTEXT.md
  test_cmd: "npx tsc --noEmit"       # installed skills also run jest; project.yml holds the one-liner
  runtime_gate:
    mode: "on-device-apk"            # confirmed: "on-device verification", "dev-client APK"
    description: "dogfood on phone via dev-client APK"
  structural_docs:                    # NEW — feeds template pm-sprint-wrap Pass C
    - { path: "migrations/sqlite/", doc: "docs/data-model.md" }
    - { path: "src/screens/",       doc: "docs/ui-map.md" }
  critical_rules:
    migrations_append_only: <find in CLAUDE.md — TilesApp CR#5>
    one_feature_per_unit: <find in CLAUDE.md — TilesApp CR#3/#8>

packs:
  conversation: true                  # pm-conversation-* + pm-hold-this installed
  dogfood: true                       # pm-dogfood-* installed + docs/dogfooding-log.md exists

paths:
  workflow_doc: "docs/workflow.md"
  brainstorm_queue: "docs/brainstorm-queue.md"
  user_stories: "docs/user-stories/"  # ⚠ TilesApp is a DIR (per-file), template default is a single .md
  backlog: "docs/backlog/"            # ⚠ TARGET after migration; TODAY it is docs/backlog.md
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

**Caveats to surface:**
- `structural_docs` is a **schema guess** — the template's exact YAML shape for it is not pinned in `init-project` (which ships `structural_docs: []`). Read the template `pm-sprint-wrap` to see exactly how it consumes the list, and match that shape.
- `paths.user_stories` and `paths.backlog` diverge from template defaults because TilesApp customized them. If you write `project.yml`, these must reflect TilesApp reality, not template defaults.
- The installed skills are *already substituted* — `project.yml` here is **documentation/config for the new template skills**, not a re-render trigger. Do **not** run `/init-project` against TilesApp (it would try to re-substitute already-real values and self-delete; TilesApp has no `init-project` skill anyway).

---

## 5. Doc-spine drift (what the current template skills assume vs what TilesApp has)

| Concern | Template assumes | TilesApp has | Impact |
|---|---|---|---|
| Backlog | `docs/backlog/` dir (per-file) + `0000-template.md` + `README.md` + lazy `shipped/` | `docs/backlog.md` single file | **Blocking** for all backlog/sprint skill edits — §3 migration |
| User stories | `docs/user-stories.md` single file | `docs/user-stories/` dir + `NNN-slug.md` + `README.md` | TilesApp ahead; leave. `project.yml` path must reflect the dir |
| Decisions | `docs/decisions/` per-file + `pinned:` frontmatter | `docs/decisions/` per-file, **no `pinned:` field yet** | Add `pinned:` convention w/ `pm-decision-explore` (Q5) |
| `hold-this.ps1` hook | wired in `settings.json` `UserPromptSubmit` | file **exists** at `.claude/hooks/hold-this.ps1` but **NOT wired** in `settings.json` (only `chunk-discipline.ps1` is) | `/pm-hold-this` fast-buffer path may be inert — **verify + optionally wire** (Q6) |
| Extra local hooks | n/a | `convo-lock-reminder.ps1`, `workflow-rules.ps1` present | TilesApp-local; leave |
| TilesApp-only docs | n/a | `data-model.md`, `invariants.md`, `ui-map.md`, `portfolio-summary.md`, `visuals-lifecycle.md`, `design/` | Local; referenced by preserved skills — leave |

---

## 6. Recommended execution order (once Q1 = "yes, migrate")

1. **Safety.** Re-check `git status`; branch (`git switch -c chore/pm-skill-update`); commit/stash the unrelated dirty files. Confirm clean baseline. Tag the pre-change commit for rollback.
2. **Re-diff.** For each of the 11 skills, re-run the structural diff against the current template (this plan's line refs are advisory). Confirm nothing shifted.
3. **project.yml** (§4) — write it first; the skill edits reference it. Verify each inferred value against `CLAUDE.md`/`CONTEXT.md`.
4. **Backlog data migration** (§3) — create `docs/backlog/` (0000-template + README + per-item files), split `docs/backlog.md`, keep the old file until skills are cut over (or `git mv` it aside). Commit as its own commit.
5. **Backlog CRUD skills** — `pm-backlog-add` (REBUILD), `pm-backlog-explore` (REBUILD). Verify against migrated data.
6. **Sprint lifecycle skills** — `pm-sprint-plan-add` (PORT-ADDITIVE), then `pm-sprint-start` + `pm-sprint-wrap` (HAND-MERGE — preserve every local feature listed in §2). This is the meat; go slow.
7. **`pm-in-flight`** (HAND-MERGE) — re-derive the two backlog sections; decide the `maturity:Draft` vs `status:new/shaped` story-source question (Q4).
8. **`pm-decision-explore`** — add `pinned:`, keep `affected_files`/visuals (can ship independently of backlog — see Q5).
9. **Vocab skills** — `pm`, `pm-help`, `pm-brainstorm-explore`, `pm-dogfood-triage` (+ optional 1-liner in `pm-brainstorm-add`). Do these LAST, after the data actually moved.
10. **Verify end-to-end** (§7) before any commit-to-main / merge.

Each numbered group = its own commit. Never `git add -A` blindly (the wrap skill's own ethos).

---

## 7. Verification (before declaring done)

TilesApp has no headless smoke harness (that lives in the template). Verify by exercise:
- `grep -rnE "Needs.triage|Build-when|Tunables" .claude/skills/pm-*/SKILL.md` → should return nothing after the vocab pass (except any legitimate historical mention). Template's own acceptance criterion.
- `grep -rn "\*\*Pinned:\*\*" .claude/skills/pm-*/SKILL.md` → backlog pin reads should be gone (frontmatter `pinned:`); brainstorm/user-stories body-line pins may legitimately remain.
- Confirm no skill references `docs/backlog.md` (single file) after cutover; all point at `docs/backlog/*.md`.
- Dry-run the flows in a scratch conversation: `/pm-backlog-add` writes a per-file item with correct frontmatter + monotonic id; `/pm-in-flight` renders the new triage + WIP sections; `/pm-sprint-start` surfaces scheduled/accepted items and its Step 5.5 claim; `/pm-sprint-wrap` ship-sweeps to `shipped/`. **The template's own note: interactive skill-firing can't be verified headlessly — do it in a live session.**
- Confirm PRESERVED local features still fire: `pm-render-companion` still called by sprint-start Step 3.5; `pm-decision-explore` still writes `affected_files`; `pm-sidebar` intact.

---

## 8. Open Questions / Decisions for the user

- **Q1 (gating). Adopt the per-file backlog model at all?** Everything of value is downstream of this. YES = full migration (§3) + 11-skill hand-merge, one branch. NO = update collapses to optional decisions-`pinned:` + `project.yml`; skip the rest. *Recommendation: YES, as one bundled effort, or explicitly defer.*
- **Q2. Big-bang vs lazy backlog migration.** Split all of `docs/backlog.md` up front, or stand up `docs/backlog/` + skills and migrate entries opportunistically as each is touched? (Lazy = less churn but two models coexist temporarily.)
- **Q3. How much to hand-classify old entries?** The Needs-triage→`type` mapping is a judgment call per entry. Auto-default everything to `feature`/`watch` and refine later, or classify carefully during the split?
- **Q4. `pm-in-flight` story source.** Template reads `maturity: Draft`; TilesApp stories use `status: new`/`shaped`. Keep TilesApp's vocab (don't touch stories), or also migrate story frontmatter to `maturity:`? *Recommendation: keep TilesApp's; stories are ahead of the template and out of scope.*
- **Q5. Decisions `pinned:` convergence — bundle or separate?** The `pm-decision-explore` `pinned:` add is independent of the backlog migration and could ship as its own small commit even if Q1 = NO. Also: decisions currently have no `pinned:` field on any of the ~27 ADRs — adding the convention is skill-only unless you want to backfill.
- **Q6. `hold-this.ps1` hook wiring.** The file exists but isn't registered in `settings.json`. Intentional (TilesApp uses a different buffer path), or a gap to fix? Verify whether `/pm-hold-this`'s fast-path actually works today.
- **Q7. `project.yml` — write it now or skip?** It's advisory config for the new template skills (esp. wrap Pass C). Writing it makes future updates clean; skipping means hardcoding structural_docs pairs into the wrap skill as today. *Recommendation: write it (§4) — cheap insurance.*
- **Q8. `structural_docs` YAML shape.** Confirm the exact shape the template `pm-sprint-wrap` expects before committing §4's guess.

---

## 9. Risk / rollback

- **Rollback unit:** the pre-change tagged commit on the `chore/pm-skill-update` branch. Because every group in §6 is its own commit, you can `git revert` any single stage. Never force-push; never touch `main` until verified.
- **Detached-HEAD risk:** editing skills while detached means commits are unreachable if you check out elsewhere. **Get on a branch first** (Warning #1). If you already committed while detached, `git switch -c chore/pm-skill-update` immediately to capture them.
- **Dirty-tree risk:** the BottomSheet/FormShell/CLAUDE.md edits are unrelated in-flight work. Commit or stash them separately so the skill update is a clean, revertable diff.
- **Regression risk (highest):** overwriting `pm-sprint-start`/`pm-sprint-wrap`/`pm-decision-explore` from the template deletes TilesApp-local features (design mapping, superpowers modes, UI-mock graduation, `affected_files` gate, backing visuals). Mitigation: **hand-merge only**, and run the §7 "PRESERVED features still fire" check.
- **Half-migration risk:** skills pointing at `docs/backlog/*.md` while data still lives in `docs/backlog.md` (or vice-versa) breaks every backlog read. Mitigation: migrate data (§6.4) before cutting over readers (§6.5+), verify with the §7 grep for stray `docs/backlog.md` references.
- **project.yml drift risk:** a wrong inferred value (esp. `structural_docs` shape, `critical_rules` numbers) silently misroutes the wrap skill. Mitigation: verify each value against source (CLAUDE.md/CONTEXT.md) before writing; Q8.

---

### Appendix — provenance of this plan
- Template git log read at `4713873`; Phase-2 design read from `claude-project-template/docs/superpowers/specs/2026-07-10-backlog-work-item-surface-phase2-design.md`.
- Substitution model from `claude-project-template/.claude/skills/init-project/SKILL.md` + `claude-project-template/CLAUDE.md`.
- Per-skill diffs from a 3-way structural comparison (backlog/sprint group, backlog-CRUD/decisions group, brainstorm/story/convo/misc group). Line refs are advisory — **re-verify before editing** (tree was dirty at plan time).
</content>
</invoke>
