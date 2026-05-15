# Conversation: workflow-refinements

Started: 2026-05-12 (renamed 2026-05-12 from `conversation-user-story-format-adr-style` — scope broadened from single doc-format question to umbrella covering three workflow refinements surfaced during the type-behavior-from-stories review)
Parent: ../conversation-type-behavior-from-stories/running.md
Last resumed: 2026-05-14

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The four sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` are expected as the conversation evolves.

---

## State

Umbrella conversation for workflow refinements that surfaced during the `type-behavior-from-stories` per-story review. Three independent sub-scopes — each could spin to its own decision walk, but they share a root motivation: *make the workflow self-applying so the user doesn't have to dig and waste time on questions/structure that existing north-stars + decisions already answer.*

Sub-scopes below in surfacing order.

### Scope 1 — User-stories doc → ADR-style per-file format

Triggered by accreted state in `docs/user-stories.md` (31 stories w/ title markers like `*(planned — M1-S7)*`, inline `*(TBD)*` flags, gaps inventories, cross-references) — file is doing ADR-shaped work without ADR-shaped structure.

**Purpose.** Explore whether user stories should adopt the same per-file + frontmatter + status + README-index pattern as `docs/decisions/`. Not obviously the right call; tradeoffs both ways (queryability vs. single-file scan; per-story git log vs. 31-file migration cost). Goal: weigh benefits, sketch migration shape if positive, decide go/no-go.

**Initial state hints to seed.**
- **Current:** single file `docs/user-stories.md`, H2 per story, 31 stories. Title-tagged for sprint, inline TBD flags, gaps inventories at story end.
- **Proposed:** per-file `docs/user-stories/NNNN-{slug}.md` w/ frontmatter (`id`, `title`, `date`, `status ∈ {idea, drafted, accepted, shipped, dropped}`, `sprint`, `north_stars`), README index auto-maintained, writer skill `/pm-user-story-add` + status-transition skill (parallel to `/pm-decision-explore` for ADRs).
- **Comparable precedent:** `docs/decisions/` migration (skill-managed corpus, README auto-index, status field driving `/pm-in-flight` Pending decisions section). Same shape would let stories surface in a Pending-stories section driven by `status: idea` or `status: drafted`.

**Open Qs (not yet walked).**
1. Migration cost vs. benefit — 31 stories split into 31 files, all references in canonical docs updated.
2. Single-file readability vs. per-file granularity — `user-stories.md` is currently read top-to-bottom; per-file fragments that flow.
3. Status vocab — `idea / drafted / accepted / shipped / dropped` vs. simpler.
4. Sprint mapping — frontmatter `sprint:` field vs. inline title markers (which `/pm-sprint-wrap` uses today).
5. North-star tagging — currently absent from stories; would mirror ADR `north_stars: [1, 3]` array.
6. Skill surface — `/pm-user-story-add` (already exists) updates; new skill for status transition? Or fold into add?

**Not in scope (within Scope 1).** The `pd-ui-*` convention or any user-stories.md content edits. This is meta about structure, not stories themselves.

**Locks (2026-05-14).** Decision: **go** on split-only migration. No story-shape overhaul.

- **Naming.** `docs/user-stories/NNN-{slug}.md` — 3-digit zero-padded.
- **ID.** `US-NNN` prefix in frontmatter + citations (e.g., `US-001`).
- **Frontmatter (min required):** `id`, `title`, `date`, `status`. Conditional: `sprint`, `held_for`, `resolution`.
- **Frontmatter (optional):** `related_to` — list mixing `dec-NNNN` / `M{X}-S{N}` / `US-NNN` tags. Tagged-prefix convention disambiguates type w/o separate fields. Applied to US-016 pilot (dec-0014, M1-S6.5).
- **Status vocab.** `new / shaped / planned / held / resolved`.
  - `new` — drafted, not yet reviewed. Default from `/pm-user-story-add`.
  - `shaped` — narrative reviewed + locked (workshop-iteration semantic, not "approved for build"). Promoted by `/pm-user-story-explore`.
  - `planned` — assigned to sprint; `sprint:` required.
  - `held` — paused; `held_for:` required (free text — e.g. `M2-needs-people-primitive`, `awaiting-decision-NNNN`).
  - `resolved` — terminal; `resolution: shipped | dropped | superseded` required.
- **Monolith fate.** Delete clean post-migration. No stub redirect — live refs updated in-migration; archived convo docs find via git history.
- **Migration phases.** (1) Pilot 4 stories — lock format. (2) Migrate remaining 27 + retarget skills (`pm-user-story-{add,explore}`, `pm-sprint-{wrap,start}`, `pm-in-flight`) + update CLAUDE.md / workflow.md paths. (3) Verify (grep, smoke tests).
- **Pilot picks.** Cover 4 status states: First launch (`resolved/shipped`), Setting and tracking goals (`planned/M1-S7`), Family chores on kitchen display (`held/M2-needs-people-primitive`), Backfilling past logs (`shaped`).

### Scope 2 — Workflow rules → hooks (auto-trigger drift-prone rules)

**Surfaced 2026-05-12 at convo open** by user: *"explore how much workflow rules should be hooks so it's picked up on more... or how to not forget this in future (nice to have, not must have)."*

**Question.** How much of `CLAUDE.md` + `docs/workflow.md` workflow rules should be aggressively converted into hooks / automated triggers so they're picked up reliably rather than relying on the model to remember them mid-conversation?

**Examples of rules that drift.**
- "Triage proactively" — when a thought / friction / idea surfaces, decide where it goes + write it without asking. Drifts to "ask first."
- "Drafts to files, not chat" — proposed edits go directly to the target file, not pasted in chat. Drifts to "show in chat first then write."
- "Conversation doc on non-trivial threads" — open `/pm-conversation-start` reactively at the 2nd doc edit / 2nd skill invocation / >1 chat session threshold. Drifts to "user has to ask."
- "Read the doc header before writing" — canonical docs name their writer skill in a `**Writers:**` block; should route through it. Drifts to direct Edit/Write.

**Hook candidates.**
- **prompt-submit hooks** that detect patterns (e.g., user describing an idea but no skill fired in the last N turns → nudge "consider triage proactively").
- **pre-write hooks** that route writes through the right skill (e.g., write to `docs/decisions/*.md` directly → block + suggest `/pm-decision-explore`).
- **session-start hooks** that re-load high-drift rules into reminder context (currently lots of system reminders pile up from caveman / chunk discipline — could add workflow nudges).

**Priority.** Nice-to-have per user, not must-have. Worth a walk after Scope 1 + Scope 3 settle, since hook design depends partly on which rules end up encoded as data (e.g., invariants.md from Scope 3).

### Scope 3 — Invariant gate for proposals (auto-apply existing decisions)

**Surfaced 2026-05-12** by user: *"there are a lot of decisions that I think should be easy enough for you to answer from 'root cause' north star principles and prior decisions... but they are being raised and stored as open questions when there really is a straightforward answer."*

**Problem.** Questions/options/proposals get filed as open (in backlog, brainstorm queue, ADRs, or just surfaced in chat) when the answer is already determined by existing CLAUDE.md Critical Rules, NORTHSTAR values, or locked decisions. User has to dig + cite the relevant rule themselves to kill the question. Wastes their time + bloats corpus with non-decisions.

**Two granularity layers identified.**
- **Skill-time** (narrow) — gate inside each triage skill (`/pm-decision-explore`, `/pm-backlog-add`, `/pm-brainstorm-add`) before file write.
- **Response-time** (broader, correct) — gate fires on every proposal/option/question Claude surfaces, not just at skill boundary. *Theoretical every-turn application; subject to context-window degradation (see separate open thread on that).*

**Recommended shape — `docs/invariants.md`.**
- Derived index (not source) — entries cite back to CLAUDE.md rule N / dec-NNNN / NS-N.
- ~8-12 entries total (Critical Rules 2-6, NS 1-6, top locked decisions). One screen, structured.
- Auto-loaded at session start alongside CLAUDE.md/CONTEXT.md so it's in head every turn.

**Entry format (decided).** Three parts — agent matches on trigger, follows cite when edge case:
```
- Trigger: <concrete pattern the proposal contains>
  Verdict: reject | resolve-with-cite | surface
  Cite: <source doc + section>
  Example kill: <concrete proposal this rule would auto-reject>
```

**Concrete example (decided).**
```
- Trigger: proposal stores derived state (computed from logs) as a column
  Verdict: reject
  Cite: CLAUDE.md Critical Rule 4, NS-4
  Example kill: "cache current_streak on items row"
```

**Why trigger+example pair matters.** Disambiguates the rule. Short prose alone risks misinterpretation (over-reject or under-reject); short prose + concrete example pins the rule to its actual surface.

**Behavioral rule (proposed addition to CLAUDE.md Interaction style).** *"Before surfacing any question, option, or proposal, scan against docs/invariants.md. Contradicts → kill silently with cite. Resolved → answer inline with cite. Genuinely new → surface."*

**Open Qs (not yet walked).**
1. Drift management — `invariants.md` is a derived index; how to keep in sync with source docs (CLAUDE.md Critical Rules, decisions/, NORTHSTAR) without manual maintenance burden. Auto-derive script? Pre-write hook on source doc changes? Manual w/ revisit cadence?
2. Context-window degradation — gate theoretically applies every turn, but breaks down at large context. See [separate open thread on context budget — TBD link]. Acceptable tradeoff or blocker?
3. Escape hatch shape — user says "file anyway" / "this probes invariant X" should skip gate. Inline phrase, frontmatter flag, or both?
4. Initial seed list — which Critical Rules + decisions + NS principles graduate to `invariants.md` v1? Concern: short descriptions risk misinterpretation by agent (acknowledged; mitigated by trigger+example pair, but still warrants user review of seed list before lock).
5. Failure mode tracking — when the gate over-rejects or under-rejects, where does that feedback land? Logged friction? Brainstorm-queue entry? Auto-revisit of the offending invariant entry?

**Not in scope (within Scope 3).** Building the hook layer that auto-loads `invariants.md` — that's Scope 2's surface. This scope owns the *content + format* of the gate; Scope 2 owns the *enforcement mechanism*.

### Cross-scope dependencies

- Scope 3 deliverable (`docs/invariants.md`) feeds Scope 2 (hook design needs to know what data it's enforcing).
- Scope 1 (user-stories ADR-ify) is independent — could resolve first.
- Likely walk order: Scope 1 first (closest to ready), Scope 3 next (highest user-pain leverage), Scope 2 last (depends on output of Scope 3).

---

## Parked

_(none — all currently-surfaced scopes are in State)_

---

## Drafts

**Scope 1 — Phase 2 complete (2026-05-14).** Migration landed. Monolith deleted.

- `docs/user-stories/` — 32 per-story files + README index w/ full inventory.
- **Skills retargeted:** `pm-user-story-add` (new file output + README append + `status: new` default), `pm-user-story-explore` (per-file edit + status graduation table), `pm-sprint-{wrap,start}` (frontmatter `sprint:` scan replaces title-marker grep), `pm-in-flight` ("Stories in draft" reads `status: new\|shaped`; Pinned aggregates across per-file).
- **Catalogs updated:** `pm-help`, `pm-brainstorm-add`, `pm-brainstorm-explore`, `pm-dogfood-triage` path refs.
- **Canonical doc path refs updated:** `CLAUDE.md`, `docs/workflow.md` (catalog + routing tables + Pin section + sprint-lifecycle), `docs/brainstorm-queue.md` (7 refs incl. story-N → US-NNN), `docs/backlog.md` (2 refs), `docs/decisions/0016-item-lineage-architecture.md`, `docs/sessions/M1-S6.5-prep.md`.
- **Status vocab applied:** `resolved/shipped` × 8 (M1-S1-S6 stories), `planned` × 4 (M1-S7-S10 explicitly marked), `held` × 1 (US-011 Family chores, `held_for: M2-needs-people-primitive`), `shaped` × 19 (default for un-sprinted reviewed stories).
- **Remaining stale refs (intentional):** 41 hits in archived `conversation-*/handoff.md`, `conversation-*/running.md` from prior threads, `docs/design/handoff-drafts/*.md` (design snapshots, designer reads as-is), `.claude/worktrees/*`, `docs/superpowers/plans|specs/*`. Surgical-change principle — historical narrative preserved.

**Phase 3 verify:** Live canonical grep returns no `user-stories.md` hits. Per-file inventory matches 32. Smoke tests (run `/pm-user-story-add` on a test story; `/pm-in-flight`; `/pm-sprint-wrap` dry on M1-S6) deferred until skill re-fire opportunity.

**Open follow-ups:**
1. Sprint assignments for US-001 through US-007 are best-guesses (`M1-S1` through `M1-S5`) — user may want to correct via `/pm-user-story-explore` if exact sprint history matters.
2. Handoff-drafts `(SN)` annotations diverge from new `US-NNN` IDs. Cosmetic mismatch; leave unless drift causes confusion.

---

### Scope 1 — DONE. Scope 3 — DONE. Scope 2 next.

**Scope 3 — Invariant gate. Shipped 2026-05-14.**

- **File:** `docs/invariants.md` written. Format (Trigger / Verdict / Cite / Example kill) preserved; entry titles rewritten in product-owner language after user feedback "i'm not sure i know what the other 6 even mean".
- **v1 entries (3, lean by intent):**
  - inv-001 — Logs source of truth; every state change writes event (NS-4, CR4). Reframed from "no derived state as column" → user's correct framing: tables can cache, but state must be re-derivable from logs.
  - inv-002 — Items universal; no separate items-variant table (CR2, NS-1).
  - inv-003 — User-facing strings use user-language (NS-3).
- **Candidates section (6 entries deferred):** CR5 migrations, NS-5 DB constraints, dec-0019 tile=occurrence, dec-0001 label-in-UI, NS-6 cloud-sync, dec-0017 catalog adds, NS-2 premature abstraction, dec-0014 new-column-vs-property-def. Rationale: PM-user not audience for engineering-domain entries OR YAGNI (not recurring noise source yet).
- **CLAUDE.md gate rule added** (Workflow conventions, after "Read the doc header"): "Before surfacing any question, option, or proposal, scan `docs/invariants.md`. Contradicts → reject silently w/ cite. Resolved → answer inline w/ cite. Genuinely new → surface."
- **Resolved Open Qs:** initial seed list (3 entries). Drift management (v1: manual + sprint-wrap Pass C cadence). Context-window degradation (accept as v1 cost; keep file ≤6 entries). Escape hatch (phrase-level: "file anyway"). Failure-mode tracking (dogfood-only v1).

**Scope 2 — Workflow rules → hooks. Shipped 2026-05-14.**

- **Pivot.** User clarified hook mental model: UserPromptSubmit reminders injected every turn (like CAVEMAN MODE / CHUNK DISCIPLINE), not pre-tool-use blocks. Simpler. Matched existing `.claude/hooks/chunk-discipline.ps1` pattern.
- **Files:** `.claude/hooks/workflow-rules.ps1` (new) + `.claude/settings.json` (registered alongside chunk-discipline).
- **5 reminders injected every turn:**
  - INVARIANTS: Scan docs/invariants.md before surfacing proposals
  - WRITERS: Canonical docs name writer skill in `**Writers:**` block; route through it
  - CONVO DOC: Open /pm-conversation-start reactively at 2nd doc edit / 2nd skill / >1 session
  - TRIAGE: Don't ask "where does this go?" — decide + write + announce
  - ANNOUNCE: For CLAUDE.md / NORTHSTAR.md / decisions/ / data-model.md — confirm before write
- **Smoke test:** `pwsh -File .claude/hooks/workflow-rules.ps1` outputs valid JSON.
- **Open Q (deferred):** more rules may surface from drift observation — add to workflow-rules.ps1 as they arise. Removed candidates this round: Drafts-to-files (no clean trigger), Caveman/Chunk (already hooked).

---

### All scopes done. Conversation ready for permanent wrap.

---

## Held

_(none)_
