# Conversation: workflow-refactor

Started: 2026-05-05
Last resumed: 2026-05-06 (deep-dive pass — retro-opened per reactive trigger)
Parent: docs/sessions/M1-deepdive-arc-handoff.md
Side-quest handoff: docs/sessions/workflow-refactor-handoff.md

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `-handoff.md`) · `/pm-hold-this` (`## Held` buffer). Direct edits to `## State` / `## Parked` / `## Drafts` are expected as the conversation evolves.

---

## State

**Pass 2 (2026-05-06) — workflow audit + refinement.** Continuation of original 9-step refactor. Three commits since pass-1 wrap:

- `e25a706` — in-flight collapse to derived skill (`/pm-in-flight`); decisions/backlog separation (drop "Open design decisions" section, migrate 5 to ADRs status:open + 5 to brainstorm idea entries); seed `decisions/README.md`; add `data-model.md` "Proposed schema changes" section; multi-output `/pm-brainstorm-explore`; `/pm-conversation-wrap` Parked-routing on permanent wrap; `/pm-sprint-wrap` cross-ref decisions/ status:open + Parked walk; `/pm-backlog-add` 4-section selector; `/pm-dogfood-triage` route to user-stories first.
- `22edcbb` — read-doc-header rule (was B4); backfill `**Writers:**` headers on `brainstorm-queue.md`, `user-stories.md`, decision-ADR template, conversation-doc scaffold, sprint-prep-doc scaffold.
- (in-flight, this turn) — drop B1-B4 numeric labels, switch to named rules; `/pm-conversation-start` reactive (retro-open) trigger; `/pm-conversation-resume` prefer-resume-over-fresh-start when related handoff exists; merge `/pm-sprint-wrap` Steps 3 + 3.5 + 3.6 into single Step 3 with Passes A-D.

Plus this very arc was the live failure of B3 / "conversation doc on non-trivial threads" — multiple commits without a doc, fixed by retro-opening this State block. Dogfooded the new reactive trigger.

**Pass 1 (2026-05-05) — original refactor.** All 9 execution steps complete. Workflow refactor landed (commits b3b9b8f → 3eab6e4 → 8cf6485).

**Done across the arc:**
- Pain-point themes, file-by-file coverage audit, sprint prep flow correction, cohesion audit
- Skill naming pass — `/pm-{domain}-{verb}` convention, 17 PM skills total
- Refined plan signed off
- **Step 1:** `docs/workflow.md` written (7 sections)
- **Step 2:** 6 existing skills renamed to `/pm-` prefix (folders + frontmatter `name:` + body header + slug refs in skill bodies + slug refs in live docs: brainstorm-queue, user-stories, milestone-plan, backlog)
- **Step 3:** 11 new SKILL.md files scaffolded — pm-sprint-plan-add, pm-conversation-start, pm-conversation-resume, pm-conversation-wrap, pm-backlog-add, pm-dogfood-add, pm, pm-help, pm-hold-this, pm-backlog-explore (barebones), pm-user-story-explore (barebones), pm-dogfood-triage (barebones)
- **Step 4:** Updated existing skills — pm-brainstorm-add (idea/brainstorm mode pick + lite shape), pm-brainstorm-explore (idea→brainstorm upgrade), pm-decision-explore (README index + supersedes + deprecated status + in-flight write + backlog back-link), pm-sprint-wrap (full workflow check Step 3.6 + drift-flag + workflow.md stamp + in-flight sweep), all body slug refs swapped
- **Step 5:** `docs/in-flight.md` rewritten as 5-section pointer-only index (Active conversations · Pending decisions · Active brainstorms · Forward-plan watch · Open story queues)
- **Step 6:** `docs/backlog.md` Needs-triage section added; intro updated with 5-section overview + writer attribution
- **Step 7:** `docs/dogfooding-log.md` seeded
- **Step 8:** Parked discussions migrated — items 5/6/7 → brainstorm-queue (idea entries), item 9 → forward-plan note for M1-S7 (NS-9 candidate gated on EditItem UI), items 1-4 + 10 stay parked in deepdive-types.md (gated). Migration disposition annotated at top of M1-deepdive-types.md `## Parked discussions`.
- **Step 9:** `CLAUDE.md` rewritten — added Workflow conventions section (B1–B4 final wording), pointer to workflow.md, three-way precedence note, bloat-discipline rule. Updated Critical Rules 11/12/13 to reference new skill names + in-flight.md + conversation handoff docs.

**Permanent-wrapped 2026-05-06.** Arc done across 11 commits (b3b9b8f → ecfb7b1). Workflow live; next move = `/pm-sprint-start` for M1-S7. See `conversation-workflow-refactor-handoff.md` for full re-entry summary.

---

## Parked

_(none currently — items deferred outside this refactor are listed under Drafts → Deferred)_

---

## Drafts

### Locked conventions (running list)

**Behavior rules (B1–B4 substance locked, final wording deferred to CLAUDE.md rewrite):**
- B1. Triage placement proactively. Write-then-announce default. Announce-first for high-impact docs (CLAUDE.md, NORTHSTAR.md, decisions/, data-model.md). Confidence floor <70% → default to brainstorm-queue `idea`.
- B2. Drafts go to files, not chat. Trivial = 1–3 line single-file edit, no semantic risk. Speculative concept exploration stays in chat until shape is real.
- B3. Open conversation handoff doc at start of non-trivial thread. Threshold: ≥2 doc edits OR >1 chat session OR >1 skill invocation. Slug = kebab-case topic.
- B4. Skills are sole writers to in-flight.md.

**in-flight.md structure (5 sections, dated entries, `_(none)_` for empty):**
1. Active conversations
2. Pending decisions
3. Active brainstorms
4. Forward-plan watch (mirror of M{X}-S{Y}-prep.md, dated `[YYYY-MM-DD]`)
5. Open story queues

Maintenance = manual feel. /wrap-sprint sweeps stale, never auto-prunes. Blockers = flag on existing entries (`status: blocked, waiting-on: X`), no new section.

**Brainstorm-queue:**
- Two types: `idea` (lite: title + one-liner + source) and `brainstorm` (full).
- /queue-brainstorm picks mode from phrasing; ambiguous → ask.
- /brainstorm-feature picks up `idea` entries → first round generates prompts/adjacent-docs, upgrades inline to `brainstorm`.

**Backlog (5 sections):**
1. Needs triage *(NEW — vetted past brainstorm, not yet refined)*
2. Open design decisions
3. Build-when items
4. Edge cases to watch
5. Tunables

Decision↔backlog: when /decision resolves an Open design decision, it auto-writes `Resolved by: decisions/NNNN-slug.md` back-link into the backlog entry.

**User-stories:**
- All sprint-related skills (/start-sprint, /wrap-sprint, /forward-plan) scan user-stories.md for relevance.
- Format extension (Maturity tag, LOE, plausibility) deferred outside this refactor.

**Decisions:**
- Statuses: `accepted` / `superseded` / `deprecated`.
- /decision auto-maintains `decisions/README.md` index (id · title · sprint · status · NS tags).
- Supports `supersedes: NNNN` frontmatter.

**Conversation docs:**
- `conversation-{slug}.md` — running doc (State / Parked / Drafts).
- `conversation-{slug}-{YYYYMMDD_HHMMSS}.md` — timestamped children when one slug splits across multiple chats.
- `conversation-{slug}-handoff.md` — handoff doc, terse re-entry summary.
- `M{X}-S{Y}-prep.md` — sprint prep (only file family using milestone-#).
- Legacy files (`M*-deepdive-*.md`, `*-handoff.md` not following new convention) — leave as-is.

**Side-quest spin-off** = `/start-conversation {slug} --from {parent-slug}`. Writes `Parent:` line; appends to parent's `Children:` list.

**Sprint prep flow:**
- `M{X}-S{Y}-prep.md` accumulates BEFORE the sprint starts.
- /forward-plan writes notes (lazy-creates the file if missing).
- Brainstorm outputs and deferred decisions route into prep over time.
- /start-sprint READS the prep doc, walks final scope review, locks the plan.
- Prep is fixed once /start-sprint runs — read-only thereafter. Mid-sprint scope shifts live in CLAUDE.md Current Status or the active conversation doc.

**Drafts mechanism:**
- Optional. New files edited directly.
- Use case: iterative chunk work. Save artifact → user comments → I edit in place → CLI shows diff.
- Limitation: diff rendering is desktop-CLI only. Remote/phone sessions: report changes in chat after each edit.

**workflow.md:**
- Single file, two sections: human guide (top) + skill matrix (bottom).
- Skill matrix has single `Writes` column — DRY single source for writer claims.
- /wrap-sprint reads matrix to verify writer claims.
- `Last verified: YYYY-MM-DD` line at top.

**/wrap-sprint full workflow check (locked):**
- Cross-reference sprint commits + prep doc against:
  - brainstorm-queue entries (any topic touched? prompt review)
  - backlog Open design decisions (any resolved? → /decision candidate)
  - forward-plan watch (notes addressed to this sprint? mark resolved)
  - conversation Parked items (any unblocked? surface)
  - user-stories.md (any scenarios covered?)
- Stale-by-age (>30d) is secondary signal.

**Memory saved:**
- `feedback_text_block_discipline.md` — chunk responses; ≤25 lines per response when iterating; header escape hatch is narrow.

---

### Skill naming convention (workflow rule)

All PM workflow skills follow `/pm-{domain}-{verb}` pattern. Compound domains use `/pm-{domain1}-{domain2}-{verb}`.

**Verb glossary:**
- `-start` — open a thing
- `-wrap` — close a thing
- `-resume` — reopen
- `-add` — append/capture entry
- `-explore` — deep think-through
- `-triage` — route/process queue

Non-PM skills (e.g. /caveman, /loop) are not prefixed.

---

### File ↔ skill matrix (final)

| Skill | Writes to |
|---|---|
| /pm-sprint-start | M{X}-S{Y}-prep.md (read+lock) · in-flight.md |
| /pm-sprint-wrap | CLAUDE.md (Current Status) · in-flight.md (sweep) · workflow.md (Last verified) · commits · cross-ref data-model.md / ui-map.md / NORTHSTAR.md / decisions/ / backlog.md (flag drift) |
| /pm-sprint-plan-add | M{X}-S{Y}-prep.md · in-flight.md (Forward-plan watch mirror) |
| /pm-conversation-start | conversation-{slug}.md · in-flight.md (Active conversations) |
| /pm-conversation-resume | conversation-{slug}.md (Last resumed line) |
| /pm-conversation-wrap | conversation-{slug}-handoff.md · in-flight.md · cross-ref proposed changes vs downstream docs |
| /pm-brainstorm-add | brainstorm-queue.md · in-flight.md |
| /pm-brainstorm-explore | brainstorm-queue.md (status + upgrade idea→brainstorm) · routes outputs |
| /pm-backlog-add | backlog.md (Needs triage section) |
| /pm-backlog-explore | backlog.md (refine Needs-triage → Build-when / Open design decision / etc.) — barebones, refine later |
| /pm-dogfood-add | dogfooding-log.md (append) — minimal scaffold |
| /pm-dogfood-triage | dogfooding-log (mark triaged) · routes to brainstorm/backlog/forward-plan |
| /pm-user-story-add | user-stories.md · M1-user-stories-backlog.md (delete migrated) |
| /pm-user-story-explore | user-stories.md (refine paths, maturity, LOE on existing entry) — barebones, refine later (paired with format extension) |
| /pm-decision-explore | decisions/NNNN-*.md · decisions/README.md · backlog.md (back-link) · in-flight.md (Pending while WIP) |

**Manual / no skill:** CONTEXT.md · NORTHSTAR.md · data-model.md · ui-map.md · workflow.md (manual + /pm-sprint-wrap date stamp + drift-flagged by both wraps).

---

### Skills outstanding to refine

- `/pm-backlog-explore` — barebones SKILL.md scaffolded; behavior + UX detail TBD.
- `/pm-user-story-explore` — barebones SKILL.md scaffolded; paired with story-format extension (Maturity tag, LOE, plausibility).
- `/pm-dogfood-triage` — internals refine when first triage chat happens.
- `/pm-dogfood-add` — minimal scaffold; format refines as capture chat starts.

---

### Deferred / queued separate from this refactor

- User-story format extension (Maturity tag, LOE, plausibility fields).
- M1-user-stories-backlog.md → user-stories.md migration walk (when /user-stories runs).
- CLAUDE.md rewrite (last step of execution).
- /triage-dogfood-log internals (refine when first triage chat happens).
- Step 6 parked-discussions migration items 1–10 routing.
- `/queue-backlog` skill name (revisit at end-of-walk naming pass).
- /triage-dogfood-log skill name (revisit).

---

### Open / not yet walked

- Structural reference docs skill coverage (CLAUDE.md, CONTEXT.md, NORTHSTAR.md, milestone-plan.md, data-model.md, ui-map.md, workflow.md self).
- Sprint prep doc family (`M{X}-S{Y}-prep.md`) skill coverage detail.
- Skill-naming pass (consolidated end-of-walk review).
- Refined-plan delta to write on top of `workflow-refactor-handoff.md`.
- Step 1 execution: write `docs/workflow.md`.
- Steps 2–6 + CLAUDE.md rewrite.
