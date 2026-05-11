# Conversation Folders + Parallel-Walk Protocol Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Migrate `docs/sessions/conversation-*.md` flat files to `docs/sessions/conversation-{slug}/` folders. Update 5 PM skills, workflow.md, and CLAUDE.md to reference the new structure. Add a `## Parallel-walk protocol` section to workflow.md capturing the 6 dogfood lessons from the 2026-05-07 parallel-windows failure.

**Architecture:** Each conversation becomes a folder containing `running.md` (canonical doc), `handoff.md` (companion wrap doc, written by `/pm-conversation-wrap`), and free-form sub-docs at the thread author's discretion. Phased rollout with backward-compat fallback (skills prefer folder form, fall back to flat for legacy convos). Folder convention is the structural enabler for the parallel-walk protocol's "each window owns its sub-doc from turn 1" rule — sub-docs inside a conversation folder don't collide with sibling folder globbing.

**Tech Stack:** Markdown docs, `git mv` for file moves, no application code changes. Skill prompts are markdown; verification is manual invocation against test convos.

**Open Qs locked at plan write (from `docs/sessions/conversation-dogfooding-parallel.md` Drafts §5):**

1. Canonical doc filename: `running.md`
2. Resume arg: slug only (no `conversation-` prefix; current behavior preserved)
3. Backward-compat duration: drop fallback in Phase 5 once all migrations done (no time-bound; gated on coverage)
4. Sub-doc auto-index inside folder: no — thread author maintains a `## Sub-docs` index in `running.md` if desired
5. Timestamped handoff snapshots: no — `handoff.md` overwrites on each wrap (current behavior preserved)

---

## File inventory

**Skills modified (5):**

- `.claude/skills/pm-conversation-start/SKILL.md`
- `.claude/skills/pm-conversation-resume/SKILL.md`
- `.claude/skills/pm-conversation-wrap/SKILL.md`
- `.claude/skills/pm-in-flight/SKILL.md`
- `.claude/skills/pm-hold-this/SKILL.md`

**Docs modified (2):**

- `docs/workflow.md` (lines 49-51, 219-221 — path table updates; new `## Parallel-walk protocol` section)
- `CLAUDE.md` (lines 130, 148 — path glob references)

**Conversations migrated (11 — flat → folder):**

Permanent-wrapped (Phase 2, low risk):
- `conversation-workflow-refactor.md` + `-handoff.md`
- `conversation-in-flight-refinement.md` + `-handoff.md`
- `conversation-hold-this-hook.md` + `-handoff.md`
- `conversation-user-stories.md` + `-handoff.md`

Temp-wrapped (Phase 3 — resume-capable, treat carefully):
- `conversation-deepdive-item-types.md` + `-handoff.md`
- `conversation-type-behavior-from-stories.md` + `-handoff.md` + 6 sub-docs (`-windowA`, `-windowB`, `-windowC`, `-synthesis`, `-windowB-synthesis`, `-paired-synthesis`)
- `conversation-dogfooding-parallel.md` + `-handoff.md`
- `conversation-friday-logoff-deepdive.md` + `-handoff.md`
- `conversation-snowflake-smoke-test-design.md` + `-handoff.md`

Active (Phase 4 — temp-wrap → migrate → resume each):
- `conversation-schema-dbml-adoption.md`
- `conversation-habit-routine-tracker.md`

Bonus (created during type-behavior thread, naturally subordinate):
- `conversation-type-behavior-from-stories-{windowA,windowB,windowC,synthesis,windowB-synthesis,paired-synthesis}.md` → become sub-docs inside the parent folder (renamed: walk-windowA.md, walk-windowB.md, walk-windowC.md, synthesis.md, synthesis-windowB.md, synthesis-paired.md).

---

## Phase 1: Skill updates with backward-compat fallback

Goal: skills prefer folder form, fall back to flat. New conversations land as folders. No file moves yet.

### Task 1: Update `pm-conversation-start` skill

**Files:**
- Modify: `.claude/skills/pm-conversation-start/SKILL.md`

- [ ] **Step 1: Read current skill content** to capture flow.

Run: read the file end-to-end. Note every `conversation-{slug}.md` reference.

- [ ] **Step 2: Replace scaffold target with folder form**

Replace every `docs/sessions/conversation-{slug}.md` with `docs/sessions/conversation-{slug}/running.md`. Add a step before scaffold: "Create directory `docs/sessions/conversation-{slug}/` if it does not exist."

Concrete diff target (from line 49 of `docs/workflow.md` mapping table for shape):
```
old: docs/sessions/conversation-{slug}.md
new: docs/sessions/conversation-{slug}/running.md
```

- [ ] **Step 3: Update side-quest linkage (`--from` flag)**

When `--from {parent-slug}` is passed, append `Children: {child-slug} (started YYYY-MM-DD)` line to `docs/sessions/conversation-{parent-slug}/running.md`. Fall back to `docs/sessions/conversation-{parent-slug}.md` if folder form not yet migrated.

- [ ] **Step 4: Update doc-header `Writers:` block in scaffold template**

`> **Writers:** /pm-conversation-start (scaffold) · /pm-conversation-resume (Last resumed line) · /pm-conversation-wrap (writes companion handoff.md) · /pm-hold-this (## Held buffer).` — replace `conversation-{slug}-handoff.md` references with `handoff.md` (folder-local).

- [ ] **Step 5: Manual verification**

Invoke `/pm-conversation-start test-folder-migration` in a scratch context. Expected: directory `docs/sessions/conversation-test-folder-migration/` created with `running.md` inside. Then delete the test folder.

- [ ] **Step 6: Commit**

```bash
git add .claude/skills/pm-conversation-start/SKILL.md
git commit -m "pm-conversation-start: scaffold folder form (Phase 1)

Skill now creates docs/sessions/conversation-{slug}/running.md
instead of flat conversation-{slug}.md. Phase 1 of folder migration
plan (docs/superpowers/plans/2026-05-11-conversation-folders.md)."
```

---

### Task 2: Update `pm-conversation-resume` skill

**Files:**
- Modify: `.claude/skills/pm-conversation-resume/SKILL.md`

- [ ] **Step 1: Read current skill content.**

- [ ] **Step 2: Add folder-first lookup**

Replace the resume target lookup with this fallback chain:
1. If `docs/sessions/conversation-{slug}/running.md` exists → resume there.
2. Else if `docs/sessions/conversation-{slug}.md` exists (legacy flat form) → resume there.
3. Else error: "No conversation found for slug `{slug}`."

`Last resumed: YYYY-MM-DD` line stamps whichever doc was found.

- [ ] **Step 3: Update handoff-detection lookup (for paused-state context)**

If folder form: `docs/sessions/conversation-{slug}/handoff.md`. If flat form: `docs/sessions/conversation-{slug}-handoff.md`. Skill outputs which form was used.

- [ ] **Step 4: Manual verification**

Test folder form: create `docs/sessions/conversation-resume-test/running.md` with minimal body, invoke `/pm-conversation-resume resume-test`. Expected: `Last resumed: 2026-05-11` line stamped. Then delete.

Test flat fallback: pick any existing flat conversation (e.g., `conversation-deepdive-item-types.md` pre-migration), invoke `/pm-conversation-resume deepdive-item-types`. Expected: legacy flat doc updated.

- [ ] **Step 5: Commit**

```bash
git add .claude/skills/pm-conversation-resume/SKILL.md
git commit -m "pm-conversation-resume: folder-first w/ flat fallback (Phase 1)

Skill now looks for conversation-{slug}/running.md first, falls back
to flat conversation-{slug}.md for legacy convos. Phase 1 of folder
migration plan."
```

---

### Task 3: Update `pm-conversation-wrap` skill

**Files:**
- Modify: `.claude/skills/pm-conversation-wrap/SKILL.md`

- [ ] **Step 1: Read current skill content.**

- [ ] **Step 2: Add folder-first write target**

Wrap-doc write target:
1. If `docs/sessions/conversation-{slug}/running.md` exists → write `docs/sessions/conversation-{slug}/handoff.md`.
2. Else (legacy flat form) → write `docs/sessions/conversation-{slug}-handoff.md`.

Both temp and permanent wrap modes preserve current behavior; only path resolution changes.

- [ ] **Step 3: Update the handoff-doc header template**

Header line `Running doc: docs/sessions/conversation-{slug}.md` becomes `Running doc: docs/sessions/conversation-{slug}/running.md` when folder form. Legacy form preserves old header text.

- [ ] **Step 4: Manual verification**

Pick the most recently temp-wrapped conversation (`conversation-dogfooding-parallel` works — it has temp handoff). Invoke `/pm-conversation-wrap` in a no-op rewrap context. Expected: existing flat-form `conversation-dogfooding-parallel-handoff.md` re-written in-place; no folder created. Roll back any change.

- [ ] **Step 5: Commit**

```bash
git add .claude/skills/pm-conversation-wrap/SKILL.md
git commit -m "pm-conversation-wrap: folder-first w/ flat fallback (Phase 1)

Skill writes handoff.md inside conversation-{slug}/ folder when
present; falls back to flat conversation-{slug}-handoff.md.
Phase 1 of folder migration plan."
```

---

### Task 4: Update `pm-in-flight` skill

**Files:**
- Modify: `.claude/skills/pm-in-flight/SKILL.md`

- [ ] **Step 1: Read current skill content.**

- [ ] **Step 2: Update conversation glob in the canonical-sources table**

Currently the skill (at line 26 area) says: `docs/sessions/conversation-*.md` (running doc exists). Sub-state: active if no companion handoff; paused if companion `conversation-{slug}-handoff.md` exists with `Wrapped: ... (temp)` header.

Replace with:
```
docs/sessions/conversation-*/running.md (folder form) OR docs/sessions/conversation-*.md (legacy flat form). Sub-state: active if no companion handoff.md (folder) / -handoff.md (flat); paused if companion handoff exists with Wrapped: ... (temp) header.
```

Glob detection union: combine `glob("docs/sessions/conversation-*/running.md")` results with `glob("docs/sessions/conversation-*.md")` minus those that are sub-docs of folder-form conversations (deduplicate by slug — folder-form wins).

- [ ] **Step 3: Update sub-doc dedup rule**

Today's skill has no rule for `conversation-{slug}-{suffix}.md` patterns (windowA, synthesis, etc.). Under folder convention, these become sub-docs inside the folder and don't show up in the glob. Add a section to the "What NOT to do" list:

```
- Don't surface sub-docs inside conversation folders (e.g., docs/sessions/conversation-{slug}/walk-windowA.md) as separate active conversations. The folder's running.md is the conversation entry; sub-docs are subordinate.
```

- [ ] **Step 4: Manual verification**

Invoke `/pm-in-flight`. Expected: same output as current run (no migrations yet, all convos are flat-form). Verify glob fallback works.

- [ ] **Step 5: Commit**

```bash
git add .claude/skills/pm-in-flight/SKILL.md
git commit -m "pm-in-flight: support folder + flat conversation forms (Phase 1)

Glob union of conversation-*/running.md (folder) + conversation-*.md
(legacy). Sub-docs inside folders don't surface as phantom convos.
Phase 1 of folder migration plan."
```

---

### Task 5: Update `pm-hold-this` skill

**Files:**
- Modify: `.claude/skills/pm-hold-this/SKILL.md`

- [ ] **Step 1: Read current skill content.**

- [ ] **Step 2: Update active-conversation lookup**

`## Held` section append target resolution:
1. Detect current active conversation (most recent `Last resumed:` across all conversation docs).
2. If active doc is `docs/sessions/conversation-{slug}/running.md` → append to that.
3. Else (legacy flat form) → append to `docs/sessions/conversation-{slug}.md`.

- [ ] **Step 3: Manual verification**

Type `hold this test-string` in a scratch context after running `/pm-conversation-resume` on any active convo. Expected: string lands in active doc's `## Held` section. Clear after.

- [ ] **Step 4: Commit**

```bash
git add .claude/skills/pm-hold-this/SKILL.md
git commit -m "pm-hold-this: folder + flat lookup (Phase 1)

Skill appends to running.md (folder form) or flat doc (legacy).
Phase 1 of folder migration plan."
```

---

### Task 6: Update `docs/workflow.md` path table

**Files:**
- Modify: `docs/workflow.md:49-51` (canonical doc shapes table)
- Modify: `docs/workflow.md:219-221` (PM skill catalog table)

- [ ] **Step 1: Read current file content** around lines 40-70 and 215-240.

- [ ] **Step 2: Update canonical-doc table (lines 49-51)**

Replace:
```
| `docs/sessions/conversation-{slug}.md` | Running doc — `## State` / `## Parked` / `## Drafts` / `## Held` (ephemeral buffer) | /pm-conversation-start · /pm-conversation-resume · /pm-hold-this |
| `docs/sessions/conversation-{slug}-{YYYYMMDD_HHMMSS}.md` | Timestamped child when one slug splits across multiple chats | /pm-conversation-start --from |
| `docs/sessions/conversation-{slug}-handoff.md` | Terse re-entry summary for next chat | /pm-conversation-wrap |
```

With:
```
| `docs/sessions/conversation-{slug}/running.md` | Running doc — `## State` / `## Parked` / `## Drafts` / `## Held` (ephemeral buffer) | /pm-conversation-start · /pm-conversation-resume · /pm-hold-this |
| `docs/sessions/conversation-{slug}/{sub-doc}.md` | Sub-doc inside conversation folder (parallel-walk windows, draft fragments, etc.) | Thread author |
| `docs/sessions/conversation-{slug}/handoff.md` | Terse re-entry summary for next chat | /pm-conversation-wrap |
```

- [ ] **Step 3: Update PM skill catalog (lines 219-221)**

Replace `conversation-{slug}.md` with `conversation-{slug}/running.md`. Replace `conversation-{slug}-handoff.md` with `conversation-{slug}/handoff.md`. Preserve all other text in each row.

- [ ] **Step 4: Verify rendering** by reading the file back; tables align.

- [ ] **Step 5: Commit**

```bash
git add docs/workflow.md
git commit -m "workflow: update conversation paths to folder form (Phase 1)

Canonical-doc table + PM-skill-catalog rows updated to reflect
folder-based conversations (conversation-{slug}/running.md +
handoff.md + sub-docs). Phase 1 of folder migration plan."
```

---

### Task 7: Update `CLAUDE.md` Critical Rule references

**Files:**
- Modify: `CLAUDE.md:130` (Read-the-doc-header rule)
- Modify: `CLAUDE.md:148` (Critical Rule 11 path glob)

- [ ] **Step 1: Read CLAUDE.md** around lines 125-155.

- [ ] **Step 2: Update line 130 glob**

Replace `docs/sessions/conversation-*.md` with `docs/sessions/conversation-*/running.md`.

- [ ] **Step 3: Update line 148 handoff glob**

Replace `docs/sessions/conversation-*-handoff.md` with `docs/sessions/conversation-*/handoff.md`.

- [ ] **Step 4: Verify** by reading the file back.

- [ ] **Step 5: Commit**

```bash
git add CLAUDE.md
git commit -m "CLAUDE.md: update conversation globs to folder form (Phase 1)

CR11 + read-doc-header rule updated for folder structure.
Phase 1 of folder migration plan."
```

---

## Phase 2: Migrate permanent-wrapped conversations

Low-risk batch — these convos won't be resumed, so a clean `git mv` is mechanical.

### Task 8: Migrate 4 permanent-wrapped convos

**Files:**
- Move (×4): `conversation-workflow-refactor.md` + `-handoff.md`
- Move (×4): `conversation-in-flight-refinement.md` + `-handoff.md`
- Move (×4): `conversation-hold-this-hook.md` + `-handoff.md`
- Move (×4): `conversation-user-stories.md` + `-handoff.md`

- [ ] **Step 1: Create destination folders**

```powershell
New-Item -ItemType Directory -Path docs/sessions/conversation-workflow-refactor, docs/sessions/conversation-in-flight-refinement, docs/sessions/conversation-hold-this-hook, docs/sessions/conversation-user-stories
```

- [ ] **Step 2: Move running docs**

```bash
git mv docs/sessions/conversation-workflow-refactor.md docs/sessions/conversation-workflow-refactor/running.md
git mv docs/sessions/conversation-in-flight-refinement.md docs/sessions/conversation-in-flight-refinement/running.md
git mv docs/sessions/conversation-hold-this-hook.md docs/sessions/conversation-hold-this-hook/running.md
git mv docs/sessions/conversation-user-stories.md docs/sessions/conversation-user-stories/running.md
```

- [ ] **Step 3: Move handoff docs**

```bash
git mv docs/sessions/conversation-workflow-refactor-handoff.md docs/sessions/conversation-workflow-refactor/handoff.md
git mv docs/sessions/conversation-in-flight-refinement-handoff.md docs/sessions/conversation-in-flight-refinement/handoff.md
git mv docs/sessions/conversation-hold-this-hook-handoff.md docs/sessions/conversation-hold-this-hook/handoff.md
git mv docs/sessions/conversation-user-stories-handoff.md docs/sessions/conversation-user-stories/handoff.md
```

- [ ] **Step 4: Update internal cross-references**

Grep each migrated `running.md` + `handoff.md` for hardcoded paths to other convo docs. Update any `conversation-{slug}.md` references to `conversation-{slug}/running.md` and `-handoff.md` to `/handoff.md` form.

Run:
```bash
grep -rn "conversation-workflow-refactor\.md\|conversation-workflow-refactor-handoff\.md\|conversation-in-flight-refinement\.md\|conversation-in-flight-refinement-handoff\.md\|conversation-hold-this-hook\.md\|conversation-hold-this-hook-handoff\.md\|conversation-user-stories\.md\|conversation-user-stories-handoff\.md" docs/
```

Update each hit.

- [ ] **Step 5: Manual verification**

Run `/pm-in-flight`. Expected: same output as before migration — these convos are permanent-wrapped, so they don't appear in Active conversations section. No phantom rows.

- [ ] **Step 6: Commit**

```bash
git add docs/sessions/conversation-workflow-refactor docs/sessions/conversation-in-flight-refinement docs/sessions/conversation-hold-this-hook docs/sessions/conversation-user-stories docs/
git commit -m "sessions: migrate 4 permanent-wrapped convos to folder form

Phase 2 of folder migration plan. Mechanical git mv:
- conversation-workflow-refactor
- conversation-in-flight-refinement
- conversation-hold-this-hook
- conversation-user-stories

Cross-references updated."
```

---

## Phase 3: Migrate temp-wrapped conversations

These have `Wrapped: ... (temp)` headers — user expects to resume. Migration is `git mv` but extra care needed for sub-docs (type-behavior-from-stories has 6).

### Task 9: Migrate `deepdive-item-types`, `dogfooding-parallel`, `friday-logoff-deepdive`, `snowflake-smoke-test-design`

**Files:**
- Move (×4): `conversation-{slug}.md` → `conversation-{slug}/running.md` for each
- Move (×4): `conversation-{slug}-handoff.md` → `conversation-{slug}/handoff.md` for each

- [ ] **Step 1: Create destination folders**

```powershell
New-Item -ItemType Directory -Path docs/sessions/conversation-deepdive-item-types, docs/sessions/conversation-dogfooding-parallel, docs/sessions/conversation-friday-logoff-deepdive, docs/sessions/conversation-snowflake-smoke-test-design
```

- [ ] **Step 2: Move running docs**

```bash
git mv docs/sessions/conversation-deepdive-item-types.md docs/sessions/conversation-deepdive-item-types/running.md
git mv docs/sessions/conversation-dogfooding-parallel.md docs/sessions/conversation-dogfooding-parallel/running.md
git mv docs/sessions/conversation-friday-logoff-deepdive.md docs/sessions/conversation-friday-logoff-deepdive/running.md
git mv docs/sessions/conversation-snowflake-smoke-test-design.md docs/sessions/conversation-snowflake-smoke-test-design/running.md
```

- [ ] **Step 3: Move handoff docs**

```bash
git mv docs/sessions/conversation-deepdive-item-types-handoff.md docs/sessions/conversation-deepdive-item-types/handoff.md
git mv docs/sessions/conversation-dogfooding-parallel-handoff.md docs/sessions/conversation-dogfooding-parallel/handoff.md
git mv docs/sessions/conversation-friday-logoff-deepdive-handoff.md docs/sessions/conversation-friday-logoff-deepdive/handoff.md
git mv docs/sessions/conversation-snowflake-smoke-test-design-handoff.md docs/sessions/conversation-snowflake-smoke-test-design/handoff.md
```

- [ ] **Step 4: Update cross-references**

Grep + replace cross-references in each migrated doc + parent docs (M1-S6.5-prep.md, M1-S7-prep.md, etc.) that reference moved paths.

- [ ] **Step 5: Manual verification**

Run `/pm-in-flight`. Expected: these 4 convos appear in Active conversations section with `(paused, resumable)` status, paths now point at folder form. Verify each `(paused YYYY-MM-DD)` date preserved.

- [ ] **Step 6: Commit**

```bash
git commit -m "sessions: migrate 4 temp-wrapped convos to folder form

Phase 3 of folder migration plan:
- conversation-deepdive-item-types
- conversation-dogfooding-parallel
- conversation-friday-logoff-deepdive
- conversation-snowflake-smoke-test-design

Cross-references updated. Resume behavior preserved."
```

---

### Task 10: Migrate `type-behavior-from-stories` with its 6 sub-docs

**Files:**
- Move: `conversation-type-behavior-from-stories.md` → folder/running.md
- Move: `conversation-type-behavior-from-stories-handoff.md` → folder/handoff.md
- Move: 6 sub-docs (`-windowA`, `-windowB`, `-windowC`, `-synthesis`, `-windowB-synthesis`, `-paired-synthesis`)

- [ ] **Step 1: Create destination folder**

```powershell
New-Item -ItemType Directory -Path docs/sessions/conversation-type-behavior-from-stories
```

- [ ] **Step 2: Move running + handoff**

```bash
git mv docs/sessions/conversation-type-behavior-from-stories.md docs/sessions/conversation-type-behavior-from-stories/running.md
git mv docs/sessions/conversation-type-behavior-from-stories-handoff.md docs/sessions/conversation-type-behavior-from-stories/handoff.md
```

- [ ] **Step 3: Move the 6 sub-docs (drop the parent-slug prefix)**

```bash
git mv docs/sessions/conversation-type-behavior-from-stories-windowA.md docs/sessions/conversation-type-behavior-from-stories/walk-windowA.md
git mv docs/sessions/conversation-type-behavior-from-stories-windowB.md docs/sessions/conversation-type-behavior-from-stories/walk-windowB.md
git mv docs/sessions/conversation-type-behavior-from-stories-windowC.md docs/sessions/conversation-type-behavior-from-stories/walk-windowC.md
git mv docs/sessions/conversation-type-behavior-from-stories-synthesis.md docs/sessions/conversation-type-behavior-from-stories/synthesis.md
git mv docs/sessions/conversation-type-behavior-from-stories-windowB-synthesis.md docs/sessions/conversation-type-behavior-from-stories/synthesis-windowB.md
git mv docs/sessions/conversation-type-behavior-from-stories-paired-synthesis.md docs/sessions/conversation-type-behavior-from-stories/synthesis-paired.md
```

- [ ] **Step 4: Update all sub-doc cross-references in running.md**

Read `docs/sessions/conversation-type-behavior-from-stories/running.md`. Replace every `conversation-type-behavior-from-stories-{suffix}.md` reference (link text + URL) with the new in-folder path (`walk-windowA.md`, `synthesis.md`, etc.). The State block has many such references — search for `conversation-type-behavior-from-stories-`.

- [ ] **Step 5: Update upstream cross-references**

Grep all of `docs/` for any reference to the 6 old sub-doc filenames:
```bash
grep -rn "conversation-type-behavior-from-stories-window\|conversation-type-behavior-from-stories-synthesis\|conversation-type-behavior-from-stories-paired-synthesis\|conversation-type-behavior-from-stories-windowB-synthesis" docs/
```

Replace each hit with the new folder-relative path.

- [ ] **Step 6: Add `## Sub-docs` index section to running.md**

After the `## State` header, add a `## Sub-docs` section (optional per the open-Q lock, but useful for this thread given 6 sub-docs):

```markdown
## Sub-docs

- `walk-windowA.md` — Window B's pass at stories 1-13
- `walk-windowB.md` — Window B's pass at stories 14-19
- `walk-windowC.md` — Window B's pass at stories 20-26
- `synthesis.md` — first cross-window synthesis (caveat: built on consolidated matrix, not 2 independent walks)
- `synthesis-windowB.md` — Window B's synthesis of his B-range walk
- `synthesis-paired.md` — paired row-by-row synthesis (authoritative for S6.5-prep + dec-0013)
```

- [ ] **Step 7: Manual verification**

Run `/pm-in-flight`. Expected: `type-behavior-from-stories` appears once in Active conversations (paused 2026-05-07), no phantom sub-doc entries.

- [ ] **Step 8: Commit**

```bash
git commit -m "sessions: migrate type-behavior-from-stories + 6 sub-docs to folder

Phase 3 of folder migration plan. Sub-docs renamed (drop parent-slug prefix):
- conversation-...-windowA → walk-windowA.md (etc.)
- conversation-...-synthesis → synthesis.md
- conversation-...-paired-synthesis → synthesis-paired.md
- conversation-...-windowB-synthesis → synthesis-windowB.md

Cross-refs updated; Sub-docs index added to running.md State block."
```

---

## Phase 4: Migrate active conversations

Active = currently mid-thread. Pattern: temp-wrap → migrate → resume.

### Task 11: Migrate `schema-dbml-adoption` (active)

**Files:**
- Move: `conversation-schema-dbml-adoption.md` → folder/running.md

- [ ] **Step 1: Temp-wrap the active thread**

Invoke `/pm-conversation-wrap` in temp mode for the active `schema-dbml-adoption` thread. Verify `conversation-schema-dbml-adoption-handoff.md` written w/ `Wrapped: 2026-05-11 (temp)`.

- [ ] **Step 2: Migrate to folder form**

```powershell
New-Item -ItemType Directory -Path docs/sessions/conversation-schema-dbml-adoption
```
```bash
git mv docs/sessions/conversation-schema-dbml-adoption.md docs/sessions/conversation-schema-dbml-adoption/running.md
git mv docs/sessions/conversation-schema-dbml-adoption-handoff.md docs/sessions/conversation-schema-dbml-adoption/handoff.md
```

- [ ] **Step 3: Update cross-refs**

Grep + replace. Special-attention paths: parent thread reference (line 5 of running.md says `Parent: docs/sessions/conversation-snowflake-smoke-test-design.md`) — update to `docs/sessions/conversation-snowflake-smoke-test-design/running.md`.

- [ ] **Step 4: Resume in the new location**

Invoke `/pm-conversation-resume schema-dbml-adoption`. Verify `Last resumed: 2026-05-11` line stamped in folder-form running.md.

- [ ] **Step 5: Commit**

```bash
git commit -m "sessions: migrate active schema-dbml-adoption to folder form

Temp-wrap → git mv → resume. Phase 4 of folder migration plan."
```

---

### Task 12: Migrate `habit-routine-tracker` (active)

Same pattern as Task 11. Note: this convo has 3 queued action items in Drafts that should be flushed before migration if user has agreed — but migration itself doesn't require it.

**Files:**
- Move: `conversation-habit-routine-tracker.md` → folder/running.md

- [ ] **Step 1: Temp-wrap.** `/pm-conversation-wrap` temp mode for habit-routine-tracker.

- [ ] **Step 2: Migrate.**

```powershell
New-Item -ItemType Directory -Path docs/sessions/conversation-habit-routine-tracker
```
```bash
git mv docs/sessions/conversation-habit-routine-tracker.md docs/sessions/conversation-habit-routine-tracker/running.md
git mv docs/sessions/conversation-habit-routine-tracker-handoff.md docs/sessions/conversation-habit-routine-tracker/handoff.md
```

- [ ] **Step 3: Update cross-refs.** Grep + replace.

- [ ] **Step 4: Resume.** `/pm-conversation-resume habit-routine-tracker`.

- [ ] **Step 5: Commit**

```bash
git commit -m "sessions: migrate active habit-routine-tracker to folder form

Temp-wrap → git mv → resume. Phase 4 of folder migration plan."
```

---

## Phase 5: Drop backward-compat fallback

Once Tasks 1-12 are done, no flat-form convos remain. Skills can drop the fallback paths.

### Task 13: Verify no flat-form convos remain

- [ ] **Step 1: Glob check**

```bash
ls docs/sessions/conversation-*.md
```

Expected: no matches (or only `*-handoff.md` files left over by accident — those would be bugs to clean up).

- [ ] **Step 2: Inventory check**

```bash
ls docs/sessions/conversation-*/running.md | wc -l
```

Expected: 11 (matches inventory at plan top).

---

### Task 14: Drop flat-form fallback from 4 skills

**Files:**
- Modify: `.claude/skills/pm-conversation-resume/SKILL.md`
- Modify: `.claude/skills/pm-conversation-wrap/SKILL.md`
- Modify: `.claude/skills/pm-in-flight/SKILL.md`
- Modify: `.claude/skills/pm-hold-this/SKILL.md`

(`pm-conversation-start` doesn't need fallback removal — it never reads flat form, only writes folder.)

- [ ] **Step 1: pm-conversation-resume — remove "else if conversation-{slug}.md exists" branch**

The skill now errors if folder form not found, instead of falling back.

- [ ] **Step 2: pm-conversation-wrap — remove flat-form write path**

Always write `conversation-{slug}/handoff.md`. Error if folder doesn't exist.

- [ ] **Step 3: pm-in-flight — collapse glob union to folder-only**

Drop the `conversation-*.md` glob; keep only `conversation-*/running.md`.

- [ ] **Step 4: pm-hold-this — drop flat-form lookup**

Resolve target only via folder-form running.md.

- [ ] **Step 5: Manual verification**

Invoke each updated skill against any folder-form convo. Expected: works as before. Invoke `/pm-conversation-resume nonexistent-slug` — expected error: "No conversation folder found for slug `nonexistent-slug`."

- [ ] **Step 6: Commit**

```bash
git add .claude/skills/pm-conversation-resume .claude/skills/pm-conversation-wrap .claude/skills/pm-in-flight .claude/skills/pm-hold-this
git commit -m "pm-skills: drop flat-form fallback (Phase 5)

All conversation docs now in folder form (Phases 2-4 complete).
Fallback paths removed from 4 skills. Phase 5 of folder migration plan."
```

---

## Phase 6: Add parallel-walk protocol to workflow.md

Capture the 6 dogfood lessons from 2026-05-07 as a workflow rule. Folder convention (Phases 1-5) makes lesson 6 viable.

### Task 15: Add `## Parallel-walk protocol` section to workflow.md

**Files:**
- Modify: `docs/workflow.md` — append new section after existing "Rules of engagement" content (find the right insertion point on read)

- [ ] **Step 1: Read workflow.md** to find the natural insertion point. The new section should land near "Rules of engagement" or in a workflow-discipline section. Read lines 1-100 + skim the rest.

- [ ] **Step 2: Add section**

Append after the natural insertion point:

```markdown
## Parallel-walk protocol

When running 2+ chat windows on the same conversation slug (parallel walks), follow these rules. Captured 2026-05-07 from the parallel-windows dogfood failure on `type-behavior-from-stories` — see `docs/sessions/conversation-dogfooding-parallel/running.md` for the source incident.

1. **One sub-doc per window from turn 1.** Never share `## Drafts` matrix across windows. Each window writes its OWN sub-doc inside the conversation folder (`docs/sessions/conversation-{slug}/walk-windowA.md`). Parent `running.md` keeps an index. Merge at synthesis time, never during the walk. *(Folder convention is the structural enabler.)*

2. **State block append-only during parallel work.** Each window's findings get a fenced block tagged with `**Author:**` + `**Timestamp:**`. Reconciliation is a separate, explicit step.

3. **Never delete parallel-walk evidence.** Redundancy IS the signal — convergence between independent walks = validation. Archive (preserve in sub-doc), don't delete, even if rows duplicate.

4. **Synthesis only valid with 2 truly independent walks.** A walk on top of a consolidated matrix ≠ second walk. Label single-walk meta-analysis as "meta-analysis," not "cross-window synthesis."

5. **No leans without parallel data.** Single-walk output is "TBD" or "data points on each side." "Lean" is only valid output when 2 walks have produced independent artifacts to converge.

6. **Start each window via `/pm-conversation-start {slug}` at turn 1.** Do not branch mid-thread. Each window owns its sub-doc immediately. Parent doc has only the index. Reconciliation is its own explicit synthesis step at the end.

**Why this protocol exists:** A previous parallel walk attempted to use a single `## Drafts` matrix as shared state across two windows. Edit collisions ("file modified since read" errors), attribution drift (window labels A/B/C drifted to A/B/D), and one window deleting "redundant" evidence — all surfaced. The shared-matrix model felt clever, but is the failure mode.
```

- [ ] **Step 3: Verify rendering** by reading workflow.md back. Section appears in TOC if workflow.md has one; otherwise just check headers render.

- [ ] **Step 4: Commit**

```bash
git add docs/workflow.md
git commit -m "workflow: add parallel-walk protocol section (Phase 6)

6 rules for multi-window parallel walks, captured from the
2026-05-07 dogfood failure on type-behavior-from-stories.
Folder convention (Phases 1-5) enables rule 1 + rule 6.
Phase 6 of folder migration plan."
```

---

## Phase 7: Wrap dogfooding-parallel conversation

The conversation that surfaced both items is now resolved. Wrap it permanent.

### Task 16: Permanent-wrap `dogfooding-parallel`

- [ ] **Step 1: Invoke `/pm-conversation-wrap` in permanent mode**

Skill writes `docs/sessions/conversation-dogfooding-parallel/handoff.md` (folder form by this point) with `Wrapped: 2026-05-11 (permanent)` header. Outstanding items list points at this plan doc as the implementation reference.

- [ ] **Step 2: Manual verification**

Run `/pm-in-flight`. Expected: `dogfooding-parallel` no longer in Active conversations section (permanent wrap excludes it).

- [ ] **Step 3: Commit**

```bash
git add docs/sessions/conversation-dogfooding-parallel
git commit -m "conversation-wrap: dogfooding-parallel (permanent)

Folder convention + parallel-walk protocol both shipped (Phases 1-6
of docs/superpowers/plans/2026-05-11-conversation-folders.md).
Conversation goal fully delivered."
```

---

## Self-review checklist (for executor)

After Phase 6 ships, verify:

- [ ] `ls docs/sessions/conversation-*.md` returns no matches (no flat-form orphans).
- [ ] `ls docs/sessions/conversation-*/running.md | wc -l` returns 11.
- [ ] `/pm-in-flight` runs cleanly; no phantom sub-doc convos surface.
- [ ] All 5 PM skills updated; no flat-form fallback code remains.
- [ ] `docs/workflow.md` path table reflects folder form (lines ~49-51 + ~219-221).
- [ ] `docs/workflow.md` has `## Parallel-walk protocol` section.
- [ ] `CLAUDE.md:130` + `:148` globs reference folder form.
- [ ] No grep hits for `conversation-{slug}-handoff.md` or `conversation-{slug}-window*.md` patterns outside this plan doc or historical commit messages.

## Risks + reversibility

- **Reversible:** every Phase 2-4 task is `git mv`. Reverting = `git mv` back; no data loss possible.
- **Skill regressions:** Phase 1 backward-compat fallback ensures legacy convos keep working through Phases 2-4. Drop fallback only in Phase 5, after all migrations are verified done.
- **Cross-reference rot:** the biggest practical risk is missing a grep hit and leaving a dead link. Manual grep step in each migration task catches most; final self-review checklist catches stragglers.

## Out of scope

- ADR for folder convention — plan lean is "no ADR" (reversible enough). If user wants formal record, write decision 0015 after Phase 6 lands.
- Timestamped handoff snapshots (open Q #5) — overwrite behavior preserved. Revisit if/when "handoff history" becomes a real need.
- Sub-doc auto-indexing (open Q #4) — `## Sub-docs` index in `running.md` is optional, written by thread author. Skills don't generate it.
- Other doc paths in skills (`docs/decisions/*`, `docs/backlog.md`, etc.) — unchanged; this plan touches only `conversation-*` paths.
