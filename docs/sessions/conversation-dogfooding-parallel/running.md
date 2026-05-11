# Conversation: dogfooding-parallel

Started: 2026-05-07
Parent: docs/sessions/conversation-type-behavior-from-stories/running.md (side-quest spin-off — dogfood failure surfaced there)

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `-handoff.md`) · `/pm-hold-this` (`## Held` buffer). The four sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` are expected as the conversation evolves.

---

## State

**Retro-open.** Thread already substantive — opened to capture two pieces of work that surfaced during `conversation-type-behavior-from-stories/running.md` execution on 2026-05-07:

1. **Plan for folder-based conversation convention** (was: option B in chat). Sub-docs created under existing `conversation-{slug}-{suffix}.md` naming pattern collide with PM skill auto-detection — skills will pick up `walk-windowA.md`, `walk-windowB.md`, etc. as phantom open conversations. User's proposal: formal conversations become folders (`docs/sessions/conversation-{slug}/`), sub-docs live as siblings inside.
2. **Dogfood lessons from parallel-windows attempt.** Two chat sessions tried to walk 26 user stories in parallel against one shared `## Drafts` matrix. Edit collisions, attribution drift, deleted parallel evidence, and unilateral leans all surfaced. Lessons captured in parent conversation State block (lines 78–86 at time of fork); duplicated here for visibility under `## Drafts → Dogfood lessons`.

**Current state.** Plan written into `## Drafts`. No code changes proposed yet — all skill updates are doc/skill-file-only. Migration of existing `conversation-*.md` files is the riskiest step and needs phased rollout.

**Where this lands.** When picked up: route the plan via `/pm-decision-explore` (or `/pm-backlog-add` if user prefers lighter touch) to formalize. Skill updates need their own mini-sprint or a single PR. Migration is a follow-up.

---

## Parked

_(none)_

---

## Drafts

### Plan: folder convention for formal conversations (Option B)

**Goal.** Replace `docs/sessions/conversation-{slug}.md` (file) with `docs/sessions/conversation-{slug}/` (folder containing canonical files + sub-docs). Eliminate naming-collision risk for sub-docs created during a conversation thread, give parallel-walk artifacts a natural home, and cleanly bound the conversation namespace.

#### 1. Target shape

```
docs/sessions/conversation-{slug}/
├── running.md         # canonical running doc (replaces conversation-{slug}.md)
├── handoff.md         # companion handoff (replaces conversation-{slug}-handoff.md)
└── *.md               # sub-docs at thread author's discretion
                       # (e.g., walk-windowA.md, plan-folder-convention.md, draft-decision-0014.md)
```

Folder existence = signal "this is an active or wrapped conversation."
`running.md` is the always-present canonical doc; `handoff.md` is written by `/pm-conversation-wrap`.
Sub-docs are free-form — naming inside the folder no longer collides with sibling-folder conversations.

#### 2. Skill updates required

| Skill | Change |
|---|---|
| `pm-conversation-start` | Scaffold `conversation-{slug}/running.md` instead of flat `.md`. Create the directory. Side-quest `--from` linkage: append `Children:` line to parent `running.md`. |
| `pm-conversation-resume` | Look for `conversation-{slug}/running.md` first; fall back to legacy `conversation-{slug}.md` for backward compat during migration. Stamp `Last resumed:` on `running.md`. |
| `pm-conversation-wrap` | Write `conversation-{slug}/handoff.md` instead of `conversation-{slug}-handoff.md`. Temp vs perm marker stays the same. |
| `pm-in-flight` | Glob detection switches from `docs/sessions/conversation-*.md` to `docs/sessions/conversation-*/running.md`. Treat folder presence + non-wrapped status as "active." |
| `pm-hold-this` | `## Held` buffer still in `running.md`; no logical change. |
| All other PM skills referencing `docs/sessions/conversation-*.md` | Update doc-path references in skill prompts. (Audit required: `/pm <question>`, brainstorm, backlog, decision, sprint-* skills may name session paths in their flow.) |

#### 3. Migration plan for existing flat-form conversations

Existing files at time of plan write: see `docs/sessions/conversation-*.md` glob. Each is either active (no `-handoff.md`) or wrapped (has handoff).

**Phased rollout:**

1. **Phase 1 — coexistence.** Update all skills to *prefer* folder form, fall back to flat. New conversations land as folders; existing flat docs keep working. No-risk transition.
2. **Phase 2 — migrate wrapped first.** Wrapped conversations are stable (no active editing). Move `conversation-{slug}.md` → `conversation-{slug}/running.md`, and `conversation-{slug}-handoff.md` → `conversation-{slug}/handoff.md`. One PR.
3. **Phase 3 — migrate active.** Active conversations need careful handoff: each running thread gets temp-wrapped, migrated, resumed. Or do during natural wrap points.
4. **Phase 4 — remove flat-form fallback.** Once all migrations done, drop legacy code paths from skills.

#### 4. Migration cost estimate (rough)

- Skill updates: ~6 SKILL.md files touched. Pure doc edits. Low risk if skills tested by invocation in dev.
- File migration: ~7-10 conversation files at present. Mechanical move + rename. Git mv preserves history.
- CLAUDE.md / workflow.md updates: paths in CLAUDE.md Critical Rule 11 reference `docs/sessions/conversation-*-handoff.md` — update to folder form.

#### 5. Open questions to resolve before execution

1. **Filename for canonical running doc.** `running.md` vs `main.md` vs `conversation.md` (echoes parent dir). Lean: `running.md` (matches mental model).
2. **Should `/pm-conversation-resume` accept the folder name with or without `conversation-` prefix?** Slug or full directory name? Lean: slug only (current behavior).
3. **Backward-compat duration.** How long to keep flat-form fallback? Lean: 1 sprint past full migration, then remove.
4. **Sub-doc registry inside folder.** Does `running.md` need a `## Sub-docs` index section auto-maintained, or is `ls` of the folder sufficient? Lean: optional — let thread author decide; PM skills don't auto-index sub-docs.
5. **What about handoff snapshots when a thread wraps multiple times?** Currently flat-form overwrites `-handoff.md` on each wrap. Folder could keep timestamped handoffs (`handoff-2026-05-07.md`) — preserves wrap history. Decide during execution.

#### 6. Suggested execution path

- Route this plan via `/pm-decision-explore` to formalize as ADR (decision 0014: "formal conversations are folders") given the cross-skill impact.
- Or lighter: `/pm-backlog-add` as a deliverable for an upcoming workflow-cleanup sprint, ADR optional.
- Folder convention is reversible (just `git mv` files back), so ADR may be heavier than needed. Lean: backlog item, no ADR unless complexity grows.

---

### Dogfood lessons from parallel-windows attempt (2026-05-07)

Captured here for visibility; same content lives in parent `conversation-type-behavior-from-stories/running.md` State block. Feeds future "running parallel windows on the same slug" workflow design.

1. **Shared `## Drafts` matrix → edit collisions.** Both windows tried to append to one table; concurrent writes triggered repeated "file modified since read" errors. **Fix:** each window writes to its OWN sub-doc from the start (`-windowA.md`, `-windowB.md`). Parent doc keeps an index pointing at sub-docs. Merge happens at synthesis time, not during walk.
2. **State block got rewritten across windows, losing attribution.** Window split labels drifted (A/B/C → A/B/D + C → "this doc + other doc"). **Fix:** State block is append-only during parallel work; each window's findings get a fenced block tagged with author + timestamp; reconciliation is a separate explicit step.
3. **One window deleted "redundant" parallel evidence.** Window B sub-doc was deleted when its rows duplicated other window's rows — losing the parallel-walk artifact that was the whole point. **Fix:** never delete parallel-walk evidence. Redundancy IS the signal — convergence between independent walks is the validation. Archive, don't delete.
4. **Synthesis built on consolidated matrix is NOT peer review.** Without two truly independent walks, "cross-window synthesis" degrades to single-walk meta-analysis with simulated conflicts. **Fix:** synthesis only when two parallel artifacts exist; otherwise label as meta-analysis and don't claim peer review.
5. **Aggressive leans without parallel data → unilateral calls.** Synthesizing without a second voice produced confident leans on 11 open questions that should have stayed TBD. **Fix:** when only one walk exists, "lean" is not a valid output — either "TBD" or "data points on each side."
6. **Process suggestion for next parallel-window run.** Start with `/pm-conversation-start {slug}` per window (not branching mid-thread); each window writes `-windowX.md` from the start; parent doc has only the index; reconciliation is its own step at the end. The shared-matrix model (which felt clever) is the failure mode. **Note:** this suggestion compounds with the folder-convention plan above — under folder form, parallel-walk sub-docs naturally live inside the conversation folder w/o naming collisions.

#### Connection to folder convention plan

The dogfood failure on shared `## Drafts` matrix is what surfaced the folder-convention need:
- Without folders, parallel-walk sub-docs (`conversation-{slug}-windowA.md`) collide with PM-skill globbing → phantom conversations.
- With folders, sub-docs (`conversation-{slug}/walk-windowA.md`) are scoped — no namespace collision, no phantom detection.

Both items are workflow improvements; folder convention is the structural fix that enables the parallel-walk discipline (lesson 6).

---

## Held

_(none)_
