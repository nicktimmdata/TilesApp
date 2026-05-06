---
name: pm-sprint-wrap
description: End-of-sprint routine for the TilesApp project. Use this whenever the user is finishing a development session and either says some variant of "wrap up sprint", "wrap sprint", "post-sprint", "end of session", "ready for next chat", "/wrap-sprint", OR asks to commit the session's work AND prep a startup prompt for the next chat. ALSO trigger when the user has just finished a feature, has uncommitted code from a session that maps to a milestone in `docs/milestone-plan.md`, and wants to hand off cleanly to a fresh chat. Enforces the test gate (Critical Rule #8 — one working feature *on the phone*) by generating an on-device test checklist before commit, runs preflight checks (typecheck, git status, optional tests), walks the conversation for architectural insights and doc drift that should be persisted to CLAUDE.md / CONTEXT.md before the context is lost, drafts a single S{N} commit (never auto-commits, never pushes), and generates a copy-pasteable startup prompt for the next session. The test gate and doc-review steps are the highest-value parts — without them, broken features ship and decisions iterated mid-session vanish when the chat closes. Skip this skill ONLY when the user is mid-implementation or hasn't yet finished a session's worth of work.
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

Six steps (1, 1.5, 2, 3, 4, 5), executed in order. Pause for user confirmation between steps when noted.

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

If anything fails, surface the failure and pause. Let the user decide whether to fix in this turn or proceed.

### Step 3 — Doc & arch review (highest-value step — never skip)

Walk the **current conversation context** for things that should be persisted in docs but haven't been. This step is why the skill exists: it captures the artifact (2) above before it's gone.

Look for, specifically:

**a) Decisions made or refined this session** — gesture models, naming conventions, behavior rules, schema interpretations, render strategies, animation values, gesture-destination mappings. Cross-reference each against the current `CLAUDE.md` and `CONTEXT.md`. If a doc still describes the *old* version of a decision, propose a specific edit (file + line range + new text).

**b) Conventions or invariants newly established** — e.g., "the primary behavior of an item is the first non-`countable` behavior, fallback `behaviors[0]`". Propose where they belong (Critical Rules, `CONTEXT.md` §7 implementation conventions, `CONTEXT.md` §4 schema notes).

**c) Items to reconsider later** — distinct from open questions. These are *prior* decisions where new evidence from this session suggests they may not survive contact with later milestones. Propose additions to `docs/backlog.md` under "Open design decisions" with a `Reconsider:` prefix and an explicit trigger condition (e.g., "revisit when the third caller of primaryBehavior lands"). The trigger condition is what makes a "reconsider" actionable — without it, it's just doubt.

**d) Newly-identified edge cases not handled this session** — propose additions to `docs/backlog.md` under "Edge cases to watch" (or "Build-when items" if it's a feature gap rather than a bug class). Always include the *why* (what breaks if we don't handle it) alongside the *what*.

**e) Stale references** — if a doc still mentions removed/renamed code, function, or design that's gone, flag it.

**f) Structural-doc drift — schema, screens, navigation.** If any of these changed this sprint, propose updates to the matching doc:

- **`migrations/sqlite/`** → `docs/data-model.md` (Mermaid ER diagram + entity blurb). Index- or column-only changes usually don't move the diagram, but the blurb may still need a sentence if the change shifts what the entity *represents*.
- **`src/screens/` added, removed, or renamed**, OR a new navigation edge between existing screens → `docs/ui-map.md` (Mermaid flowchart + screen inventory). New components, bottom sheets, or per-behavior body variants inside an existing screen are NOT screen-level changes — only fullscreen destinations move the diagram.
- **Cross-check**: when the change is informed by an accepted decision in `docs/decisions/` (especially one that sets terminology, like 0001), make sure the doc's wording matches the decision. An accepted decision wins over an older milestone-plan line.

**Output as a structured numbered list. The first two items are always present (CLAUDE.md Current Status bump + milestone-plan.md ✓ bump for the just-finished sprint); subsequent items are findings from the walk above:**
```
Doc review for S{N}:
1. UPDATE CLAUDE.md Current Status — mark M{X}-S{Y} as just-finished; point Next at M{X}-S{Y+1} per milestone-plan.md.
2. UPDATE docs/milestone-plan.md — flip ✓ marker on M{X}-S{Y}.
3. UPDATE <file>:<lines> — <reason in one phrase>
   diff:
     - <old line>
     + <new line>
4. ADD docs/backlog.md (Open design decisions) — "Reconsider: <item>. Trigger: <condition>. Why: <reason>."
5. ADD docs/backlog.md (Edge cases to watch) — <symptom + trigger>, OR ADD CONTEXT.md §<n> — <new convention/note>
6. NO CHANGE — <category>: <one phrase explaining why this checked out>
```

Pause for user. They approve, skip, or edit each line individually. Apply approved edits to the working tree before Step 4 — they ride along in the same commit.

If you find yourself with no proposed edits, double-check: did the user really make zero decisions or surface zero gotchas this session? A "no doc changes needed" outcome is suspicious for any non-trivial session and worth flagging back to the user as "I didn't surface anything — does that match your sense of the session?"

### Step 3.5 — Surface decisions marked for revisit

Query `docs/decisions/` for files where `revisit_at` matches the
just-completed sprint — either `M{X}-S{Y}`, `post-M{X}-S{Y}`, or a
trigger that fired during the sprint (e.g. `dogfood-week-X` if the user
has flagged dogfooding milestones).

For each match, surface:
- ID + title + status
- One-line summary of what was decided
- The original `revisit_at` value (so the user knows why it surfaced now)

Pause for user. Per match, the user may:
- **Keep** — decision still stands. Optionally update `revisit_at` to a
  new value (push the review further out) or remove it entirely.
- **Update** — edit the file in place to add nuance. Rare.
- **Supersede** — write a new decision file that supersedes this one (use
  `/pm-decision-explore` to write the replacement; mark this one `status: superseded`
  with `supersedes` filled in on the new file).
- **Mark accepted** — for `status: open` items the sprint resolved.

Apply approved changes to the working tree before Step 4 — they ride along
in the same commit.

If no matches: state "no decisions marked for revisit" and continue.

### Step 3.6 — Full workflow check (cross-reference + drift flag)

Cross-reference the just-finished sprint's commits and prep doc against the live workflow surfaces. Goal: catch surfaces that are now stale because of what shipped.

**Cross-references:**

1. **`docs/brainstorm-queue.md`** — any entry whose topic the sprint touched? Surface for status review (still `untouched`? promote to `dropped` or `promoted-to-X`? upgrade `idea` → `brainstorm`?).
2. **`docs/decisions/` status:open** — any open ADR whose `revisit_at` trigger fired this sprint? Surface for resolution via `/pm-decision-explore`. (No more "backlog Open design decisions" section — those entries live as status:open ADRs now.)
3. **Forward-plan watch** (run `/pm-in-flight` or scan prep docs directly) — any note addressed to this sprint? Mark resolved (delete the line in the prep doc) or carry forward (re-target to next sprint's prep).
4. **Active conversation `## Parked` items** — walk each entry. Any unblocked by what shipped? Surface for resolution. Any that should migrate (brainstorm / backlog / decisions / forward-plan / drop)? Propose routing per item; user confirms. Apply via named skills.
5. **Sprint conversation Parked items** — same walk for any conversation doc opened during the sprint that's still active (e.g. side-quests). Don't leave Parked items orphaned at sprint close.
6. **`docs/user-stories.md`** — any scenarios covered by what shipped? Note coverage; flag uncovered paths.

**Drift flags** (announce-first per behavior rule — propose, don't auto-edit):

- **`docs/data-model.md`** — schema changes since last verified?
- **`docs/ui-map.md`** — screen / nav additions or renames?
- **`docs/NORTHSTAR.md`** — any decision this sprint surfaces a new candidate NS? Or strengthens / weakens an existing one?
- **`docs/decisions/`** — any locked decision from this sprint that should be written as an ADR? (If `/pm-decision-explore` was already invoked mid-sprint, skip.)
- **`docs/backlog.md`** — any deferred concern that should land in Build-when / Edge cases / Tunables?

**Workflow.md stamp:** update `Last verified: YYYY-MM-DD` line in `docs/workflow.md` to today's date.

**Active-state freshness:** run `/pm-in-flight` to see the derived active-state index. Flag any line that looks stale because of what shipped (e.g. a forward-plan note now addressed by sprint commits → resolve in the prep doc; a brainstorm-queue `exploring` entry that should now be `dropped` or `promoted-to-*`). All updates land in the **canonical sources** (prep docs / brainstorm-queue / etc.) — there is no in-flight file to sweep.

Surface all findings + proposed updates as a structured numbered list. Pause for user. Apply approved changes to working tree before Step 4 — they ride along in the same commit.

### Step 4 — Commit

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
