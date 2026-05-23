# Workflow

_Last verified: 2026-05-23 (M1-S7.5 wrap)_

How docs and skills are organized in this project. Pair with [CLAUDE.md](../CLAUDE.md) (rules) and [CONTEXT.md](../CONTEXT.md) (architecture).

---

## Where rules live

| Surface | Owns | Loaded |
|---|---|---|
| `CLAUDE.md` | Project rules, conventions, current status | every session |
| `CONTEXT.md` | Architecture, schema, design rationale | on demand |
| `docs/workflow.md` (this) | Doc + skill catalog | on demand |
| `~/.claude/.../memory/` | Per-user preferences and feedback | every session |

Each owns its lane. No content duplication across surfaces.

---

## Structural docs

Long-lived, project-grade. Manual ownership unless noted.

| Doc | Purpose | Skill writers |
|---|---|---|
| `CLAUDE.md` | Rules + Current Status block | /pm-sprint-wrap (Current Status only) |
| `CONTEXT.md` | Architecture + schema + dev-plan strategy | manual |
| `docs/NORTHSTAR.md` | 6 product values for tension tests | manual |
| `docs/milestone-plan.md` | Sprint sequencing | manual (legacy/history) |
| `docs/data-model.md` | ER diagram + per-entity blurbs | manual; drift-flagged by /pm-sprint-wrap and /pm-conversation-wrap |
| `docs/ui-map.md` | Screen map | manual; drift-flagged by /pm-sprint-wrap and /pm-conversation-wrap |
| `docs/decisions/*.md` | ADRs (frontmatter `summary` / `key_locks` / `open_specifics` = index; `README.md` carries grep recipes — not a hand-maintained table) | /pm-decision-explore |
| `docs/backlog.md` | Vetted deliverables + symptoms + tunables (4 sections: Needs triage / Build-when / Edge cases / Tunables). Significant design decisions live in `docs/decisions/`, not here. | /pm-backlog-add · /pm-backlog-explore |
| `docs/user-stories/` (per-file `NNN-{slug}.md` + `README.md` index) | Drafted user scenarios w/ frontmatter `status: new\|shaped\|planned\|held\|resolved` | /pm-user-story-add · /pm-user-story-explore |
| `docs/brainstorm-queue.md` | Concept entries (idea + brainstorm types) | /pm-brainstorm-add · /pm-brainstorm-explore |
| `docs/dogfooding-log.md` | Append-only friction capture | /pm-dogfood-add · /pm-dogfood-triage |
| `docs/workflow.md` (this) | Doc + skill catalog | manual + /pm-sprint-wrap stamps `Last verified` |

---

## Conversation / scratch docs

Per-thread, lifespan = one conversation arc.

| Doc | Purpose | Skill writers |
|---|---|---|
| `docs/sessions/conversation-{slug}/running.md` | Running doc — `## State` / `## Parked` / `## Drafts` / `## Held` (ephemeral buffer) | /pm-conversation-start · /pm-conversation-resume · /pm-hold-this |
| `docs/sessions/conversation-{slug}/{sub-doc}.md` | Sub-doc inside conversation folder (parallel-walk windows, draft fragments, etc.) | Thread author |
| `docs/sessions/conversation-{slug}/handoff.md` | Terse re-entry summary for next chat | /pm-conversation-wrap |
| `docs/sessions/M{X}-S{Y}-prep.md` | Sprint prep (only file family using milestone-#) — accumulates before sprint, read-locked at /pm-sprint-start | /pm-sprint-plan-add · /pm-sprint-start · /pm-sprint-wrap |

**Side-quest spin-off:** `/pm-conversation-start {slug} --from {parent-slug}` — writes `Parent:` line in new doc, appends child to parent's `Children:` list.

**Slug rules:** kebab-case topic, no milestone prefixes. Examples: `mass-review`, `workflow-refactor`, `goal-modeling`.

**Legacy session-doc files** (`M*-deepdive-*.md`, pre-existing `*-handoff.md`) — leave as-is. New session docs follow the convention above.

---

## Rules of engagement

How to start, work in, and wrap conversations and sprints. These are operational rules, not invariants — invariants live in [CLAUDE.md](../CLAUDE.md).

### Starting a thread

- **Trivial work** (single bug fix, single-file edit, one Q answered) — no conversation doc needed. Just work.
- **Non-trivial thread** (≥2 doc edits expected, OR >1 chat session, OR >1 skill invocation) — run `/pm-conversation-start {slug}` at the first inflection point. Don't ask permission; announce the open.
- **Resuming a previous thread** — run `/pm-conversation-resume {slug}` at start of new chat. Reads the running doc; restores `## State`, surfaces `## Parked` items, lists recent `## Drafts`.
- **Side-quest spin-off** — `/pm-conversation-start {slug} --from {parent-slug}`. Creates child convo linked to parent.

### Working in a thread

- **Drafts go to files, not chat.** When proposing edits to a doc, write the draft directly to the target file (or to `## Drafts` of the active conversation doc when iteratively shaping). Announce path + diff range. Trivial 1–3 line single-file edits with no semantic risk may stay in chat. Speculative concept exploration ("what if we added X?") stays in chat until shape is real.
- **Update `## State`** as the thread evolves. Keep current — drift makes resume harder.
- **`## Parked` items** capture mid-thread pieces waiting on a gating event ("resolve when X"). Keep these short — pointers, not essays.
- **Triage placement proactively.** When a new idea / friction / decision surfaces, decide where it goes (brainstorm-queue / backlog / forward-plan / decision / drop), write it, announce. Don't ask "where should this go?" User redirects if wrong.
- **Confidence floor.** If <70% sure of placement, default to brainstorm-queue `idea` type — cheapest container, easy to re-route later.
- **Announce-first vs write-first.** High-impact docs (CLAUDE.md, NORTHSTAR.md, decisions/, data-model.md) → announce first, await confirmation. Everything else → write, then announce.

### Routing surfaced ideas

| Surface shape | Goes to |
|---|---|
| Loose concept, "wouldn't it be cool if X" | brainstorm-queue `idea` (`/pm-brainstorm-add`) |
| Concept needing real thought-partner walk | brainstorm-queue `brainstorm` (`/pm-brainstorm-add`, walked via `/pm-brainstorm-explore`) |
| Vetted-but-unrefined work item | backlog Needs triage (`/pm-backlog-add`) |
| Vetted-and-refined deliverable with trigger | backlog Build-when (`/pm-backlog-add` direct, or `/pm-backlog-explore` via promotion) |
| Symptom to watch passively | backlog Edge cases (`/pm-backlog-add`) |
| Param/threshold to revisit | backlog Tunables (`/pm-backlog-add`) |
| Significant architectural choice (NS tension or cascading deps) — fork-in-the-road | `/pm-decision-explore` writes `decisions/NNNN-*.md` (status:open if deferred, status:accepted if resolved in-walk) |
| User scenario (problem-space) | `docs/user-stories/NNN-{slug}.md` (`/pm-user-story-add`) |
| "This lands in S{N}" | `/pm-sprint-plan-add` (writes to sprint prep) |
| Mid-dogfood friction | dogfooding-log.md (`/pm-dogfood-add`) |
| Genuinely doesn't fit any of above | Run `/pm` — proposes a new home or a workflow addition |

### Wrapping a thread

- **Temp wrap** (chat-drop, will resume) → `/pm-conversation-wrap` writes/updates the handoff doc; running doc stays in place. `/pm-in-flight` continues to surface the conversation as Active until permanent wrap.
- **Permanent wrap** (thread fully done) → `/pm-conversation-wrap` writes final handoff with outcome, marks the handoff `permanent`. Running doc stays as corpus record. `/pm-in-flight` no longer surfaces it.
- **Drift check** runs on every wrap — proposes updates to data-model.md / ui-map.md / NORTHSTAR.md / decisions/ / backlog.md based on changes proposed in the thread.
- **`## Parked` triage** runs on permanent wrap — each Parked item routed to brainstorm / backlog / decisions / forward-plan / drop, or resolved in-wrap.

### Sprint lifecycle

- **Pre-sprint accumulation** — `/pm-sprint-plan-add` writes notes to `M{X}-S{Y}-prep.md` over time. Brainstorm outputs and deferred decisions route into prep.
- **Sprint start** — `/pm-sprint-start` reads the prep doc, walks final scope review, locks the plan. Prep is read-only thereafter.
- **Mid-sprint scope shifts** — update CLAUDE.md Current Status block or note in the active conversation doc. Don't edit the locked prep.
- **Sprint wrap** — `/pm-sprint-wrap` runs full workflow check: cross-references commits + prep against brainstorm-queue, `decisions/` status:open ADRs (any `revisit_at` triggered?), forward-plan watch, conversation Parked items, `docs/user-stories/` (flips `status: planned` matching this sprint → `resolved/shipped`). Flags drift in data-model.md / ui-map.md / NORTHSTAR.md / decisions/ / backlog.md. Stamps `Last verified` on workflow.md. Updates CLAUDE.md Current Status.

### Escalation

- **Brainstorm → decision** — when a `/pm-brainstorm-explore` walk reveals a real fork-in-the-road with NS tension or cascading dependencies, escalate to `/pm-decision-explore`.
- **decisions/ status:open → /pm-decision-explore** — when a status:open ADR's `revisit_at` trigger fires (sprint label, dogfood threshold, etc.), re-invoke `/pm-decision-explore` to resolve. Skill flips status to `accepted` (or `superseded`/`deprecated`) in frontmatter; no separate index write.
- **NS-tension trigger** — any time an option is in tension with one of the 6 north stars (see [NORTHSTAR.md](NORTHSTAR.md)), escalate to `/pm-decision-explore`. Otherwise just decide and move on.

### CLAUDE.md / workflow.md / memory — three-way split

- **`CLAUDE.md`** — invariants and project-level rules (always loaded). "What's locked." Critical Rules, Current Status.
- **`docs/workflow.md`** (this) — operational rules + doc/skill catalog. "How we work."
- **`~/.claude/.../memory/`** — per-user preferences and feedback (always loaded). "How this user works."

No content duplication across the three. Each owns its lane. CLAUDE.md may *point* to workflow.md sections but should not restate them.

### Don't know where it goes?

Run `/pm <free-form question>`. The skill reads this file and either points at a clear home, names the ambiguity, or proposes a new addition.

## Parallel-walk protocol

When running 2+ chat windows on the same conversation slug (parallel walks), follow these rules. Captured 2026-05-07 from the parallel-windows dogfood failure on `type-behavior-from-stories` — see `docs/sessions/conversation-dogfooding-parallel/running.md` for the source incident.

1. **One sub-doc per window from turn 1.** Never share `## Drafts` matrix across windows. Each window writes its OWN sub-doc inside the conversation folder (`docs/sessions/conversation-{slug}/walk-windowA.md`). Parent `running.md` keeps an index. Merge at synthesis time, never during the walk. *(Folder convention is the structural enabler.)*

2. **State block append-only during parallel work.** Each window's findings get a fenced block tagged with `**Author:**` + `**Timestamp:**`. Reconciliation is a separate, explicit step.

3. **Never delete parallel-walk evidence.** Redundancy IS the signal — convergence between independent walks = validation. Archive (preserve in sub-doc), don't delete, even if rows duplicate.

4. **Synthesis only valid with 2 truly independent walks.** A walk on top of a consolidated matrix ≠ second walk. Label single-walk meta-analysis as "meta-analysis," not "cross-window synthesis."

5. **No leans without parallel data.** Single-walk output is "TBD" or "data points on each side." "Lean" is only valid output when 2 walks have produced independent artifacts to converge.

6. **Start each window via `/pm-conversation-start {slug}` at turn 1.** Do not branch mid-thread. Each window owns its sub-doc immediately. Parent doc has only the index. Reconciliation is its own explicit synthesis step at the end.

**Why this protocol exists:** A previous parallel walk attempted to use a single `## Drafts` matrix as shared state across two windows. Edit collisions ("file modified since read" errors), attribution drift (window labels A/B/C drifted to A/B/D), and one window deleting "redundant" evidence — all surfaced. The shared-matrix model felt clever, but is the failure mode.

### Pinning entries (cross-doc signal)

Entries in `brainstorm-queue.md`, `backlog.md` Needs-triage, `docs/user-stories/*.md`, and `decisions/*` (status:open only) can be pinned to surface in `/pm-in-flight` Pinned section.

**Schema:** body line `**Pinned:** YYYY-MM-DD` directly below the entry's identifying fields (Status / Surfaced / Title) — or, in `decisions/*` single-entry files, directly below the writer-block blockquote and above `## What's being decided`. Truthy date doubles as flag + staleness signal.

**Per-doc semantics** (same schema, different meaning):

| Doc | Pin means |
|---|---|
| `brainstorm-queue.md` | "Walk this next" — only meaningful for `untouched` / `exploring` status |
| `backlog.md` Needs-triage | "Refine this next" — only meaningful in Needs-triage; stripped on promotion to Build-when / Edge case / Tunable |
| `docs/user-stories/*.md` | "Develop this next" — orthogonal to `status:` frontmatter; both can coexist |
| `decisions/*` (status:open) | "Walk / resolve this next" — stripped on transition to `accepted` / `rejected` / `superseded` |

**Lifecycle:**
- **Pin/unpin:** direct edit OR via the relevant `*-add` / `*-explore` skill (decisions: `/pm-decision-explore`). No dedicated pin skill.
- **Auto-unpin:** brainstorm `untouched` / `exploring` → terminal status (`promoted-*` / `dropped`) strips pin. Backlog Needs-triage → promotion strips pin. Decisions: `accepted` / `rejected` / `superseded` strips pin.
- **Soft cap:** more than ~5 pins per doc-family = inflation warning sign. No hard limit.
- **Stale-pin sweep:** future `/pm-sprint-wrap` Step 3 may surface pins older than threshold; not built yet.

**Surface:** `/pm-in-flight` aggregates pinned entries from all 4 doc-families into a single Pinned section with source-doc tag + pin date.

### Sending fragments mid-thought

When you have many partial thoughts and don't want to manage them off-thread:

- Prefix a message with `hold this` (or `hold this -` / `hold this:`) → `/pm-hold-this` buffers the fragment in the active conversation doc's `## Held` section. Terse ack only ("held N total"). No substantive response.
- Send any non-hold message → buffer is processed together with the new message in one go. Held section cleared after processing.
- Useful on phone / mid-multitask. Saves "leave half a thought in window" friction.

---

## Skill naming convention

All PM workflow skills follow `/pm-{domain}-{verb}` (compound domains allowed). Non-PM skills (caveman, loop, etc.) are unprefixed.

**Verb glossary:**

| Verb | Meaning |
|---|---|
| `-start` | open a thread / sprint |
| `-wrap` | close a thread / sprint |
| `-resume` | reopen |
| `-add` | append / capture entry |
| `-explore` | deep think-through / refine |
| `-triage` | route / process queue |

---

## "If you want to do X, run Y"

| If you want to... | Run |
|---|---|
| Start a new sprint | /pm-sprint-start |
| Wrap up the session, commit, prep next chat | /pm-sprint-wrap |
| Note "this lands in S{N}" before/during sprint | /pm-sprint-plan-add |
| Open a session doc for a non-trivial thread | /pm-conversation-start |
| Resume a previous conversation in a new chat | /pm-conversation-resume |
| Wrap a conversation (chat-drop or thread done) | /pm-conversation-wrap |
| Capture a loose idea or concept for later | /pm-brainstorm-add |
| Walk a brainstorm-queue entry through partner-thinking | /pm-brainstorm-explore |
| Capture an item for any backlog section (Needs-triage / Build-when / Edge case / Tunable) | /pm-backlog-add |
| Refine a Needs-triage backlog item into a richer section | /pm-backlog-explore |
| Append a one-liner to the dogfooding friction log | /pm-dogfood-add |
| Synthesize the dogfooding log and route entries | /pm-dogfood-triage |
| Draft a user-story scenario | /pm-user-story-add |
| Refine an existing user-story (paths, maturity, LOE) | /pm-user-story-explore |
| Make a real architectural decision (NS tension or cascading) | /pm-decision-explore |
| Don't know where something goes — ask the workflow | /pm |
| See list of all PM skills + quick reference | /pm-help |
| Print active-state index across the project | /pm-in-flight |
| Buffer a partial thought without responding yet | start message with "hold this..." (/pm-hold-this) |
| See what's currently active across the project | /pm-in-flight |
| Find an architectural decision | grep `docs/decisions/` frontmatter (`summary:` / `key_locks:` / `open_specifics:`); `README.md` has grep recipes |
| Find the rules I should follow | read `CLAUDE.md` |
| Find the doc/skill index | read `docs/workflow.md` (this) |

---

## Skill matrix

Single source of truth for "who writes what." DRY — referenced by /pm-sprint-wrap to verify writer claims.

| Skill | Trigger phrasing | Writes |
|---|---|---|
| /pm-sprint-start | "start sprint", "begin S{N}", "/pm-sprint-start" | `M{X}-S{Y}-prep.md` (read+lock) |
| /pm-sprint-wrap | "wrap sprint", "/pm-sprint-wrap" | `CLAUDE.md` (Current Status) · `workflow.md` (Last verified stamp) · commits · drift-flag `data-model.md` · `ui-map.md` · `NORTHSTAR.md` · `decisions/` · `backlog.md` |
| /pm-sprint-plan-add | "forward-plan note for {sprint}", "this lands in S{N}", "/pm-sprint-plan-add" | `M{X}-S{Y}-prep.md` |
| /pm-conversation-start | "/pm-conversation-start {slug}" | `conversation-{slug}/running.md` |
| /pm-conversation-resume | "/pm-conversation-resume {slug}" | `conversation-{slug}/running.md` (Last resumed line) |
| /pm-conversation-wrap | "/pm-conversation-wrap" (temp or permanent mode) | `conversation-{slug}/handoff.md` · drift-flag downstream docs |
| /pm-brainstorm-add | "queue this idea", "save as idea", "/pm-brainstorm-add" | `brainstorm-queue.md` |
| /pm-brainstorm-explore | "brainstorm X", "/pm-brainstorm-explore" | `brainstorm-queue.md` (status + idea→brainstorm upgrade) · routes outputs |
| /pm-backlog-add | "queue for backlog", "edge case", "tunable", "/pm-backlog-add" | `backlog.md` (any of 4 sections via section selector) |
| /pm-backlog-explore | "refine backlog item", "/pm-backlog-explore" | `backlog.md` (refine Needs-triage → Build-when / Edge case / Tunable; escalate to `/pm-decision-explore` if fork-in-road) |
| /pm-dogfood-add | "log friction", "/pm-dogfood-add" | `dogfooding-log.md` (append) |
| /pm-dogfood-triage | "/pm-dogfood-triage" | `dogfooding-log.md` (mark triaged) · routes to user-stories / brainstorm / backlog / forward-plan / decision |
| /pm-user-story-add | "draft a user story", "/pm-user-story-add" | `docs/user-stories/NNN-{slug}.md` (new file w/ `status: new` + README index update) |
| /pm-user-story-explore | "refine story X", "/pm-user-story-explore" | `docs/user-stories/NNN-*.md` (refine paths, graduate `status`, add `related_to`, append `## Suggested architecture`) |
| /pm-decision-explore | fork-in-the-road moment, "/pm-decision-explore" | `decisions/NNNN-*.md` (status: draft/open/accepted/superseded/deprecated; frontmatter `summary` / `key_locks` / `open_specifics` mandatory for scope-honesty) |
| /pm | "/pm <free-form question>" | none — read-only meta-router. Reads `workflow.md`, returns recommendation, proposes addition if no fit. |
| /pm-help | "/pm-help" | none — prints PM skill list + verb glossary + quick reference. |
| /pm-hold-this | "hold this {fragment}" / "hold this - {fragment}" / "/pm-hold-this" | active `conversation-{slug}/running.md` `## Held` section (append). Auto-clears on next non-hold message. |
| /pm-in-flight | "/pm-in-flight", "what's in flight", "what's active" | none — read-only. Scans canonical sources (conversation files + handoff state, decisions/, brainstorm-queue, backlog needs-triage, user-stories maturity, prep docs, pin field across pinnable docs), prints 7-section active-state index. |

---

## Drafts mechanism

When proposing edits to a doc, write the draft directly to the target file (or to the active conversation's `## Drafts` section if iteratively shaping).

- **Trivial** (1–3 line single-file edit, no semantic risk) → may stay in chat.
- **Speculative** ("what if we added X?") → stay in chat until shape is real.
- **Everything else** → write to file, announce path.

CLI shows red/green diff on edit. Remote/phone sessions: diff renders via link click; expect extra friction.

---

## Maintenance

- `Last verified` line stamped by /pm-sprint-wrap on every sprint close.
- New skill → add row to Skill matrix table + "If you want to do X" table.
- New structural doc → add row to Structural docs table.
- Audit annually for entries superseded by skills or no-longer-relevant project state.
