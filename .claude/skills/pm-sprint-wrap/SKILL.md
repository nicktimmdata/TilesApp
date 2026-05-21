---
name: pm-sprint-wrap
description: End-of-sprint routine. Triggers: "/pm-sprint-wrap", "wrap up sprint", "end of session", "ready for next chat". Skip when mid-implementation.
---

# pm-sprint-wrap

End-of-sprint routine for TilesApp. The user has finished a session's worth of work and wants to: ship it, persist what was learned, and hand off cleanly to a new chat.

## Why this skill exists

A development session in TilesApp produces three kinds of artifact:
1. **Code** — the visible deliverable, gets committed.
2. **Decisions and conventions** — gesture models, naming rules, architectural notes, edge cases identified. These live only in conversation context unless deliberately persisted to `CLAUDE.md` / `CONTEXT.md`. When the chat closes, they're lost.
3. **Forward-looking notes** — deferred decisions, open questions, gotchas the next session needs to know. Without these, the next chat starts cold and re-litigates settled questions.

This skill closes all three loops in one pass. The doc-review step is non-skippable — it's the only chance to capture (2) before context is gone.

## Project conventions you'll lean on

These live in `CLAUDE.md` — read it once at the start of the routine. Highlights:
- Sessions are numbered `S1, S2, ...` and committed with messages prefixed `S{N}: <title>`. Session numbers and milestone numbers (`M1-S1, M1-S2, ...`) can diverge — e.g. session S4 may deliver milestone M1-S3.
- Sprint ordering and status live in `docs/milestone-plan.md` (single source of truth). Per-sprint detail lives in `docs/sessions/M{X}-S{Y}-prep.md`.
- The `Current Status` block in `CLAUDE.md` lists what's complete and what's next; it tends to go stale.
- `docs/backlog.md` is the natural home for items to reconsider (open design decisions), edge cases to watch, build-when items, and tunables. Each entry has a **Trigger** line that says when it becomes relevant.
- Critical Rule #1: read `CLAUDE.md` and `CONTEXT.md` every session. Critical Rule #8: one working feature per session.
- Tech stack: React Native + Expo, TypeScript. Typecheck via `npx tsc --noEmit`. Jest is deferred (the project doesn't have it yet — skip the test step gracefully).

## The routine

Seven steps (0, 1, 1.5, 2, 3, 4, 5), executed in order. Pause for user confirmation between steps when noted.

### Step 0 — Detect execution mode (superpowers-aware short-circuits)

Before anything else, check whether this sprint was executed via the
`superpowers:writing-plans` + `subagent-driven-development`/`executing-plans`
path (Path A of `/pm-sprint-start` Step 4.5). If yes, some wrap steps are
already pre-covered and the routine adjusts accordingly.

**Detection heuristic:**

- Look for a plan doc at `docs/superpowers/plans/*M{X}-S{Y}*.md` matching
  the sprint detected in Step 1. If absent → **standalone mode**, run the
  routine as-is.
- If present → **superpowers mode**. Open the plan and read its tail tasks
  (typically the last 2-4 tasks cover doc refresh, verification gate,
  and the sprint-wrap handoff stub). Also read `git log --oneline` since
  the prior sprint wrap to see which commits already landed.

**General guidance (don't cite plan tasks by number — they shift sprint to
sprint):**

For each wrap step below, scan the plan for pre-coverage by *category*,
not task number. Categories to look for:

- **Verification (Step 2 pre-coverage):** plan has a final task running
  `npx tsc --noEmit` + `npm test`? If yes, cite the plan + commit SHA and
  re-run only if the working tree changed after that commit.
- **Doc refresh (Step 3 Pass C pre-coverage):** plan has a doc-refresh task
  enumerating which files it touched (`docs/data-model.md`, prep doc,
  others)? Pre-exclude those exact files from Pass C; still walk the rest.
- **Per-task caveman reviewers:** plan was executed w/ subagent-driven
  development → assume each task got a fresh reviewer pass. No need for
  an additional pre-commit review step.
- **Per-task commits:** plan committed per task w/ `S{N}:` prefix. There
  will be no single sprint-summary commit; Step 4 below adjusts.

**What is NEVER pre-covered by superpowers** (irreplaceable wrap value):

- **Step 1.5 on-device phone test (CR8).** Plan ran tsc/jest only.
  Phone-side verification stays mandatory for substantive sprints.
- **Step 3 Pass A — decisions from THIS conversation.** Subagents had
  narrow per-task context; cross-task synthesis only lives in the
  user's main session.
- **Step 3 Pass B — workflow cross-refs** (brainstorm-queue, ADR
  `revisit_at`, forward-plan watch, parked convo items, user-stories
  status flip, pinned-entry sweep). Subagents don't touch these.
- **Step 3 Pass C beyond what the plan's doc-refresh task touched**
  (typically: ui-map.md, NORTHSTAR.md candidates, new ADRs, backlog
  edits, decision-wording cross-check, workflow.md stamp).
- **Step 3 Pass D — `revisit_at` firing across `docs/decisions/*`.**
- **CLAUDE.md Current Status block flip.**
- **Step 5 — next-sprint startup prompt.**

**Surface to the user compactly:**

```
Execution mode: superpowers (plan at <path>, executed via subagent-driven).
Pre-covered:
  - Verification: plan task "<title>" ran tsc + npm test at commit <sha>.
  - Doc refresh: plan task "<title>" touched <files>.
  - Per-task reviewer passes: assumed via subagent-driven mode.
Wrap focus: Step 1.5 (phone test), Step 3 Passes A/B/D + remaining C, Step 5.
Step 4 commit only if Pass A/B/C/D produces new doc deltas.
Proceed?
```

Or, for standalone mode:

```
Execution mode: standalone (no superpowers plan doc found).
Full routine applies.
Proceed?
```

### Step 1 — Detect state

Read `CLAUDE.md` (Current Status block, Critical Rules), `docs/milestone-plan.md`, and run `git log --oneline -10` to see recent commits.

Compute:
- **Just-finished session** — highest `S{N}:` in `git log` if working tree is clean, else `N+1` (the in-progress one matches uncommitted changes).
- **Next session** — the next bullet in `docs/milestone-plan.md` after the highest-shipped one. Be careful with the S{N} ↔ M1-S{N} mapping; both numbers may be needed in output.

Surface compactly to the user, then pause:
```
Wrapping S{N} ('<title from commit msg or working-tree inference>')
→ next is S{N+1} ('<goal from milestone table>').
Proceed?
```

If the user is wrapping a session that doesn't match any milestone (e.g., tooling, refactor), ask them what session label to use rather than guessing.

### Step 1.5 — Test gate (on-device verification)

`tsc` and Jest cover types and pure logic. User-facing behavior is verified manually on the dev-client APK — Critical Rule #8 ("one working feature *on the phone*"). This step is the workflow gate between implementation and commit.

**First**, decide whether the gate applies:
- **Tooling-only sprint** — diff touches only `.claude/`, `docs/`, scripts, package.json/lockfile, or test files. No runtime behavior changed. Skip the gate, note in chat: "Tooling-only — no on-device test plan." Proceed to Step 2.
- **Substantive sprint** — diff touches `src/`, `migrations/`, `App.tsx`, `app.json`, native plugins, or anything that affects what the user sees. Gate applies.

**When the gate applies**, generate a focused test checklist from the diff. Group as:

- **Golden path** — the headline user flow this sprint shipped. Should map 1:1 to the sprint goal in `docs/milestone-plan.md` or the prep doc.
- **Edge cases** — non-default conditions that the new code branches on (empty states, allows_multiple variants, cycle/duplicate rejection, etc.). Pull from the diff itself, not from imagined scenarios.
- **Regressions** — earlier-sprint flows the diff might have brushed against. Any file that was *modified* (not created) this sprint is a candidate; flag the user-facing flows it owns.

Each checklist item is a one-line action with a `[ ]` checkbox so the user can copy it elsewhere if useful.

Surface the checklist and pause. The user may:
- **Run it now** — work through manually on the phone, report back outcomes.
- **Already done** — confirm; proceed to Step 2.
- **Skip** — explicit override (rare; only with reason). Note the waiver in the eventual commit body.

**If the user reports failures**, do *not* proceed to Step 2:
- *Bug* — fix in code, re-run typecheck, then re-invoke `/pm-sprint-wrap`. The skill restarts from Step 1 and the test gate re-fires with an updated checklist.
- *Design surprise* — invoke `/pm-decision-explore` to record the divergence (per the user's intended workflow loop). Then decide whether to fix this sprint, defer to backlog, or open a follow-up sprint. Either way, re-test before re-invoking.

The test gate is the difference between "code compiled" and "feature shipped." Don't let speed compress it.

### Step 2 — Preflight checks

Run in parallel where possible. Don't auto-fix — surface results compactly.

- `git status` — list uncommitted modifications and untracked files. Distinguish "expected for this sprint" (matches the work just discussed) from "stragglers" (unrelated files).
- `npx tsc --noEmit` — must exit 0.
- If `package.json` has a `test` script, run it. If not, skip silently. Do not introduce a test runner here.
- Compare the `Current Status` block in `CLAUDE.md` against actual git state. Flag if stale (e.g., it says "Next: M1-S1" but S3 is committed) — this is fixed in Step 3 as a doc edit.

**Superpowers-mode short-circuit (Step 0 detected a plan w/ a verification
task that already ran tsc + jest):** if the working tree has not changed
since that task's commit, skip the local re-run and cite the plan +
commit SHA instead. `git status` and the `Current Status` staleness check
always run regardless of mode — they're checking *current* state, not
build correctness.

If anything fails, surface the failure and pause. Let the user decide whether to fix in this turn or proceed.

### Step 3 — Full doc & workflow review (highest-value step — never skip)

Walk the **current conversation context AND live workflow surfaces** for things that should be persisted in docs but haven't been. One pass; one approval; ride-along in the commit. This step is why the skill exists: captures decisions before context dies AND catches surfaces that are now stale because of what shipped.

**Pass A — From conversation context (decisions surfaced this session):**

a. **Decisions made or refined this session** — gesture models, naming conventions, behavior rules, schema interpretations, render strategies. Cross-reference against `CLAUDE.md` and `CONTEXT.md`. Stale wording → propose specific edit (file + line + new text).
b. **Conventions or invariants newly established** — propose where they belong (Critical Rules / `CONTEXT.md` §7 / §4 schema notes).
c. **Items to reconsider later** — *prior* decisions where new evidence suggests they may not survive later milestones. Route to either `/pm-decision-explore` as a `status: open` ADR (when the reconsider-framing is clear: trigger condition + named options) OR `/pm-brainstorm-add` as a brainstorm/idea entry (when the framing is still mushy). Don't propose backlog entries for these — backlog "Open design decisions" section was removed; significant design questions live in `decisions/` or `brainstorm-queue.md`.
d. **Newly-identified edge cases** — propose `docs/backlog.md` Edge cases entry with the *why* alongside the *what*. (Or Build-when if feature gap, not bug.)
e. **Stale references** — code/function/design that's gone but still mentioned in a doc.

**Pass B — Cross-references against live workflow surfaces:**

f. **`docs/brainstorm-queue.md`** — entries whose topic the sprint touched. Promote (`promoted-to-X`), drop, or upgrade idea→brainstorm. (Auto-unpin on terminal status.)
g. **`docs/decisions/` status:open ADRs** — any whose `revisit_at` trigger fired this sprint. Surface for resolution via `/pm-decision-explore` (Pass D below).
h. **Forward-plan watch** (run `/pm-in-flight` or scan prep docs) — any note addressed to this sprint. Mark resolved (delete in prep doc) or carry forward.
i. **Active conversation `## Parked` items** (this sprint's convo + any side-quests still active) — walk each. Unblocked by what shipped → resolve. Should migrate → propose route (brainstorm / backlog / decisions / forward-plan / drop).
j. **`docs/user-stories/`** — stories with `status: planned` + `sprint: M{X}-S{Y}` matching this sprint → flip to `status: resolved` + `resolution: shipped` (update both file frontmatter and `docs/user-stories/README.md` Index row). Also note uncovered paths from shipped scenarios.
k. **Pinned entries** across `brainstorm-queue.md`, `backlog.md` Needs-triage, `docs/user-stories/*.md` (grep `**Pinned:**`) — surface pins addressed by what shipped (unpin) or stale (>6 months unpin or re-confirm). Stale-pin sweep: future TODO; for now, surface any pin date older than ~3 months for user attention.

**Pass C — Structural-doc drift (announce-first; propose, don't auto-edit):**

k. **`migrations/sqlite/`** → `docs/data-model.md` (Mermaid ER + entity blurb). Column-only changes usually don't move the diagram; blurb may still need a sentence.
l. **`src/screens/` added/removed/renamed** OR new navigation edge → `docs/ui-map.md`. Components / bottom sheets / per-behavior body variants are NOT screen-level changes.
m. **`docs/NORTHSTAR.md`** — any decision this sprint surfaces a new candidate NS? Strengthens / weakens existing?
n. **`docs/decisions/`** — locked decision from this sprint that should be a fresh ADR? (Skip if `/pm-decision-explore` already invoked mid-sprint.)
o. **`docs/backlog.md`** — deferred concern that should land in Build-when / Edge cases / Tunables?
p. **Cross-check decision wording**: when a change is informed by an accepted decision (esp. one that sets terminology like 0001), make sure docs match the decision. Accepted decision wins over older milestone-plan line.

**Pass D — Decisions marked for revisit:**

q. Query `docs/decisions/` for files where `revisit_at` matches the just-completed sprint (`M{X}-S{Y}`, `post-M{X}-S{Y}`, or a trigger that fired). For each: surface ID + title + status + `revisit_at`. Per match, user chooses **Keep** (optionally update `revisit_at`) / **Update** (rare in-place edit) / **Supersede** (use `/pm-decision-explore` for replacement; mark this one `status: superseded`) / **Mark accepted** (for `status: open` items the sprint resolved).

**Pass E — UI mock graduation (handoff-drafts):**

r. List `docs/design/handoff-drafts/*.html` files in scope (any file used during this sprint's planning or impl — match by datetime > sprint-start date OR by convo_slug for any active convo this sprint).

Per file, prompt one of:
- **Promote to `docs/design/project/{slug}.html`** — mock drove shipped UI; becomes canonical for future reference. Default for sprint-end-state mocks.
- **Promote to ADR** — mock backs a decision; move to `docs/visuals/decisions/{adr-num}-{slug}.html` (and update ADR's `affected_files`).
- **Promote to user story** — mock illustrates a shipped story; move to `docs/visuals/user-stories/{story-id}-{slug}.html`.
- **Save as convo keeper** — mock useful for audit trail of an active convo; move to `docs/sessions/conversation-{slug}/visuals/`.
- **Delete** — exploration dead-end, superseded version, scratch render. Default for anything not explicitly kept.

Also delete corresponding files in GDrive mirror at `Claude/TilesApp/handoff-drafts/` (or queue for `/pm-conversation-wrap` if convo still active).

See `docs/visuals-lifecycle.md` for canonical lifecycle.

**Workflow.md stamp:** update `Last verified: YYYY-MM-DD` line in `docs/workflow.md` to today's date.

**Output framing:** the user is busy and reads on phone. A long numbered list is a wall. Lead with a count and a "how to approach" header, then offer batch-or-walk. Format:

```
Doc & workflow review for S{N}: {N} items across passes A-E.
- Pass A (decisions surfaced): X items
- Pass B (workflow cross-refs): Y items
- Pass C (structural drift): Z items
- Pass D (revisit-marked decisions): W items
- Pass E (UI mock graduation): V items
- Plus: stamp workflow.md Last verified.

Walk one by one, or batch-show the full list?
```

Wait for user choice.

- **"Batch"** → emit the full numbered list (CLAUDE.md Current Status + milestone-plan.md ✓ are always items 1-2; passes A-D fill the rest). User approves / skips / edits each line. Apply approved edits before Step 4.
- **"Walk"** → surface one item at a time. Per item: source pass + proposed action + (file/line/diff if applicable). User approves / skips / edits → next. Same ride-along to commit.

If 0 items found across all passes: flag back: "I didn't surface anything across A-D — does that match your sense of the sprint?" (no-changes outcome is suspicious for any non-trivial sprint).

**Item shape** (regardless of batch or walk):

```
N. UPDATE CLAUDE.md Current Status — mark M{X}-S{Y} as just-finished; point Next at M{X}-S{Y+1}.
N. UPDATE <file>:<lines> — <reason>
   diff:
     - <old>
     + <new>
N. ADD docs/backlog.md (Edge cases) — <symptom + trigger>
N. RESOLVE forward-plan note in M{X}-S{Y+1}-prep.md — <note>; addressed by <commit>
N. PROMOTE brainstorm-queue entry "<X>" — status: untouched → promoted-to-decision (0NNN)
N. REVISIT decision 0NNN-<slug> — `revisit_at` was M{X}-S{Y}; keep | update | supersede | mark accepted
N. STAMP workflow.md Last verified: YYYY-MM-DD
N. NO CHANGE — <category>: <one phrase>
```

If you find yourself with no proposed edits across all four passes, double-check: did the user really make zero decisions, surface zero stale items, leave zero forward-plan notes addressed? A "no changes" outcome is suspicious for any non-trivial sprint — flag it back: "I didn't surface anything across A-D — does that match your sense of the sprint?"

### Step 4 — Commit

**Superpowers-mode adjustment:** in superpowers mode, code commits already
landed per-task w/ `S{N}:` prefix during plan execution. Step 4 then
becomes a **wrap-only commit** containing whatever Step 3 produced
(Pass A/B/D doc edits + any Pass C items the plan's doc-refresh task
didn't already cover + CLAUDE.md Current Status flip + workflow.md
stamp). If Step 3 produced zero approved edits, **skip Step 4 entirely**
and proceed to Step 5 — no empty commit. The commit message stays in
`S{N}: <title>` style, conventionally `S{N}: wrap — <one-line summary>`.

In standalone mode, Step 4 is the single sprint-summary commit covering
all code + doc deltas; proceed as below.

- **Stage explicitly named files only.** Never `git add -A` or `git add .`. List both code files and any approved doc updates from Step 3. Sensitive files (`.env`, credentials) must never be staged.
- **Draft message** in `S{N}: <short title>` style. Body bullets cover the *why* and the major surfaces touched. Match the tone of prior `S{N}` commits — read `git log -5` if unsure of the style.
- Append the trailer:
  ```
  Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
  ```
- Show the full message to the user, pause for approval or edits.
- Use a HEREDOC to commit (preserves formatting):
  ```bash
  git commit -m "$(cat <<'EOF'
  S{N}: <title>

  <body>

  Co-Authored-By: Claude Opus 4.7 (1M context) <noreply@anthropic.com>
  EOF
  )"
  ```
- Run `git status` after. The working tree should be clean.

**Hard constraints in this step:**
- Never push to remote.
- Never amend a prior commit (`--amend`). If a hook fails, fix the underlying issue and create a *new* commit.
- Never bypass hooks (`--no-verify`).
- Never use any destructive git operation (`reset --hard`, `push --force`, `clean -f`, etc.).

### Step 5 — Generate next-sprint startup prompt

The next chat won't see this conversation. The prompt must stand alone — but
it should be a **thin pointer** to durable artifacts (decisions log,
sprint-prep doc), not a re-statement of context. Re-pasting framing
is what bloats fresh chats to 70k+ tokens before the first reply.

NORTHSTAR.md is **not** in the prompt's read list. The 3-line summary in
CLAUDE.md is enough orientation; `/pm-sprint-start` and `/pm-decision-explore` pull the
full file when they need it.

Output a short, copy-pasteable startup prompt. Primary path is
`/pm-sprint-start`; include a brief manual fallback. Format:

```
S{N+1} / M{X}-S{Y} — <feature name>.

Type `/pm-sprint-start` to begin — it loads CLAUDE.md, CONTEXT.md,
NORTHSTAR.md, the sprint-prep doc, and open decisions automatically,
then walks through triage and a code plan before any implementation.

[Approach note — only if a strategy was explicitly chosen this session,
e.g. "stub-first" for NFC, "TDD" for pure logic. One sentence with why.
Skip if none.]

(Manual fallback if you skip the skill: read CLAUDE.md, CONTEXT.md
§<relevant section>, docs/sessions/M{X}-S{Y}-prep.md; confirm any
decision file with `status: open` and `sprint: M{X}-S{Y}` before
implementing. Critical rules: #1 (read docs), #8 (one feature)
[+ others if sprint-relevant].)

Don't start implementing until I confirm the open decisions.
```

If something genuinely doesn't fit a decision file or sprint-prep doc —
usually a stylistic preference or a watch-item — include it as a 1-line
note before the "Don't start implementing" line. Otherwise prefer
recording it as an open decision via `/pm-decision-explore` and let the prompt
point at it.

**Sprint-prep doc creation is conditional.** Check whether
`docs/sessions/M{X}-S{Y}-prep.md` already exists for the next sprint — it
may have been lazily created during this sprint via forward-plan notes
(see CLAUDE.md Critical Rule #12). If it doesn't exist AND there's open
framing for the next sprint that doesn't fit a decision file, create it.
If neither is true: skip — `/pm-sprint-start` will rely on decisions +
CLAUDE.md alone for the next sprint.

Resolved decisions always belong in `docs/decisions/`, not the prep doc.

The intent: the prompt points at where context lives. The decisions log
is queryable, sprint-prep docs are scoped, NORTHSTAR is small enough to
load on demand — none benefit from being copy-pasted into the prompt
itself.

## Output style

- **Match the user's discipline.** This user runs `npx tsc --noEmit` voluntarily and pushes back on overcomplication. The skill should feel like a checklist runner — terse, structured, low-noise.
- **Surface checks as compact lists**, not prose paragraphs.
- **Make each pause-for-approval crystal clear**: file + line range + diff for doc edits; full message for commits. Never ask "approve?" without showing exactly what's being approved.
- **Don't restate the obvious.** If `npx tsc --noEmit` returns clean, "Typecheck: ✓" is enough — don't write a paragraph.

## Hard constraints (do not violate)

- Never auto-commit without showing the full message first.
- Never push to remote.
- Never use `git add -A`, `git add .`, `git commit --amend`, `git push --force`, `git reset --hard`, or any other destructive git operation.
- Never skip Step 1.5 (test gate) when the diff is substantive (touches `src/`, `migrations/`, `App.tsx`, native plugins). Tooling-only diffs can skip it with an explicit chat note.
- Never skip Step 3 (doc review) — even if the user is impatient, surface findings even if brief. Skipping it defeats the purpose of the skill.
- Never fabricate session numbers — always derive from `git log` and `docs/milestone-plan.md`.
- Never modify migrations after they've been committed (project Critical Rule #5).

## When this skill should NOT trigger

- The user is mid-implementation and hasn't yet finished a session's worth of work.
- The user wants only a commit (use a plain commit flow) or only a status check (use `git status`).
- The user is starting a new sprint, not ending one.
- The repo isn't in a state where a milestone has just landed (e.g., they're on `main` with no working changes and no recent `S{N}` commit).

If the trigger phrasing is ambiguous, ask before running the full routine — the routine has multiple pause points, but launching it inappropriately wastes the user's first turn.
