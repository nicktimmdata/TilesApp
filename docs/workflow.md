# Workflow

_Last verified: 2026-05-05_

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
| `docs/decisions/*.md` + `README.md` | ADRs + auto-maintained index | /pm-decision-explore |
| `docs/backlog.md` | Vetted work items + open design decisions (5 sections) | /pm-backlog-add · /pm-backlog-explore · /pm-decision-explore (back-links) |
| `docs/user-stories.md` | Drafted user scenarios | /pm-user-story-add · /pm-user-story-explore |
| `docs/brainstorm-queue.md` | Concept entries (idea + brainstorm types) | /pm-brainstorm-add · /pm-brainstorm-explore |
| `docs/in-flight.md` | Active-state pointer index. Sections: Active conversations · Pending decisions · Active brainstorms · Forward-plan watch (mirror of sprint prep notes) · Open story queues. Dated entries; manual-feel maintenance. | skills only — never hand-edit |
| `docs/dogfooding-log.md` | Append-only friction capture | /pm-dogfood-add · /pm-dogfood-triage |
| `docs/workflow.md` (this) | Doc + skill catalog | manual + /pm-sprint-wrap stamps `Last verified` |

---

## Conversation / scratch docs

Per-thread, lifespan = one conversation arc.

| Doc | Purpose | Skill writers |
|---|---|---|
| `docs/sessions/conversation-{slug}.md` | Running doc — `## State` / `## Parked` / `## Drafts` / `## Held` (ephemeral buffer) | /pm-conversation-start · /pm-conversation-resume · /pm-hold-this |
| `docs/sessions/conversation-{slug}-{YYYYMMDD_HHMMSS}.md` | Timestamped child when one slug splits across multiple chats | /pm-conversation-start --from |
| `docs/sessions/conversation-{slug}-handoff.md` | Terse re-entry summary for next chat | /pm-conversation-wrap |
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
| Vetted-and-refined work item awaiting trigger | backlog Build-when items / Open design decision (manual or `/pm-backlog-explore`) |
| User scenario (problem-space) | user-stories.md (`/pm-user-story-add`) |
| Architectural fork-in-the-road with NS tension | `/pm-decision-explore` |
| "This lands in S{N}" | `/pm-sprint-plan-add` (writes to sprint prep) |
| Mid-dogfood friction | dogfooding-log.md (`/pm-dogfood-add`) |
| Genuinely doesn't fit any of above | Run `/pm` — proposes a new home or a workflow addition |

### Wrapping a thread

- **Temp wrap** (chat-drop, will resume) → `/pm-conversation-wrap` writes/updates the handoff doc, leaves convo pointer in `in-flight.md` Active conversations.
- **Permanent wrap** (thread fully done) → `/pm-conversation-wrap` writes final handoff with outcome, removes pointer from in-flight, leaves running doc in place.
- **Drift check** runs on every wrap — proposes updates to data-model.md / ui-map.md / NORTHSTAR.md / decisions/ / backlog.md based on changes proposed in the thread.

### Sprint lifecycle

- **Pre-sprint accumulation** — `/pm-sprint-plan-add` writes notes to `M{X}-S{Y}-prep.md` over time. Brainstorm outputs and deferred decisions route into prep.
- **Sprint start** — `/pm-sprint-start` reads the prep doc, walks final scope review, locks the plan. Prep is read-only thereafter.
- **Mid-sprint scope shifts** — update CLAUDE.md Current Status block or note in the active conversation doc. Don't edit the locked prep.
- **Sprint wrap** — `/pm-sprint-wrap` runs full workflow check: cross-references commits + prep against brainstorm-queue, backlog Open design decisions, forward-plan watch, conversation Parked items, user-stories.md. Flags drift in data-model.md / ui-map.md / NORTHSTAR.md / decisions/ / backlog.md. Stamps `Last verified` on workflow.md. Updates CLAUDE.md Current Status.

### Escalation

- **Brainstorm → decision** — when a `/pm-brainstorm-explore` walk reveals a real fork-in-the-road with NS tension or cascading dependencies, escalate to `/pm-decision-explore`.
- **Backlog Open design decision → /pm-decision-explore** — when an entry's trigger fires AND the choice has clear options + NS tension, run `/pm-decision-explore`. The skill back-links the resulting ADR to the backlog entry.
- **NS-tension trigger** — any time an option is in tension with one of the 6 north stars (see [NORTHSTAR.md](NORTHSTAR.md)), escalate to `/pm-decision-explore`. Otherwise just decide and move on.

### CLAUDE.md / workflow.md / memory — three-way split

- **`CLAUDE.md`** — invariants and project-level rules (always loaded). "What's locked." Critical Rules, Current Status.
- **`docs/workflow.md`** (this) — operational rules + doc/skill catalog. "How we work."
- **`~/.claude/.../memory/`** — per-user preferences and feedback (always loaded). "How this user works."

No content duplication across the three. Each owns its lane. CLAUDE.md may *point* to workflow.md sections but should not restate them.

### Don't know where it goes?

Run `/pm <free-form question>`. The skill reads this file and either points at a clear home, names the ambiguity, or proposes a new addition.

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
| Capture an item for the backlog Needs-triage section | /pm-backlog-add |
| Refine a Needs-triage backlog item into Build-when / Open design decision | /pm-backlog-explore |
| Append a one-liner to the dogfooding friction log | /pm-dogfood-add |
| Synthesize the dogfooding log and route entries | /pm-dogfood-triage |
| Draft a user-story scenario | /pm-user-story-add |
| Refine an existing user-story (paths, maturity, LOE) | /pm-user-story-explore |
| Make a real architectural decision (NS tension or cascading) | /pm-decision-explore |
| Don't know where something goes — ask the workflow | /pm |
| See list of all PM skills + quick reference | /pm-help |
| Buffer a partial thought without responding yet | start message with "hold this..." (/pm-hold-this) |
| See what's currently active across the project | read `docs/in-flight.md` |
| Find an architectural decision | read `docs/decisions/README.md` |
| Find the rules I should follow | read `CLAUDE.md` |
| Find the doc/skill index | read `docs/workflow.md` (this) |

---

## Skill matrix

Single source of truth for "who writes what." DRY — referenced by /pm-sprint-wrap to verify writer claims.

| Skill | Trigger phrasing | Writes |
|---|---|---|
| /pm-sprint-start | "start sprint", "begin S{N}", "/pm-sprint-start" | `M{X}-S{Y}-prep.md` (read+lock) · `in-flight.md` |
| /pm-sprint-wrap | "wrap sprint", "/pm-sprint-wrap" | `CLAUDE.md` (Current Status) · `in-flight.md` (sweep) · `workflow.md` (Last verified stamp) · commits · drift-flag `data-model.md` · `ui-map.md` · `NORTHSTAR.md` · `decisions/` · `backlog.md` |
| /pm-sprint-plan-add | "forward-plan note for {sprint}", "this lands in S{N}", "/pm-sprint-plan-add" | `M{X}-S{Y}-prep.md` · `in-flight.md` (Forward-plan watch mirror) |
| /pm-conversation-start | "/pm-conversation-start {slug}" | `conversation-{slug}.md` · `in-flight.md` (Active conversations) |
| /pm-conversation-resume | "/pm-conversation-resume {slug}" | `conversation-{slug}.md` (Last resumed line) |
| /pm-conversation-wrap | "/pm-conversation-wrap" (temp or permanent mode) | `conversation-{slug}-handoff.md` · `in-flight.md` · drift-flag downstream docs |
| /pm-brainstorm-add | "queue this idea", "save as idea", "/pm-brainstorm-add" | `brainstorm-queue.md` · `in-flight.md` |
| /pm-brainstorm-explore | "brainstorm X", "/pm-brainstorm-explore" | `brainstorm-queue.md` (status + idea→brainstorm upgrade) · routes outputs |
| /pm-backlog-add | "queue for backlog", "/pm-backlog-add" | `backlog.md` (Needs triage) |
| /pm-backlog-explore | "refine backlog item", "/pm-backlog-explore" | `backlog.md` (refine Needs-triage → other sections) |
| /pm-dogfood-add | "log friction", "/pm-dogfood-add" | `dogfooding-log.md` (append) |
| /pm-dogfood-triage | "/pm-dogfood-triage" | `dogfooding-log.md` (mark triaged) · routes to brainstorm/backlog/forward-plan |
| /pm-user-story-add | "draft a user story", "/pm-user-story-add" | `user-stories.md` · `M1-user-stories-backlog.md` (delete migrated) |
| /pm-user-story-explore | "refine story X", "/pm-user-story-explore" | `user-stories.md` (refine paths/maturity/LOE) |
| /pm-decision-explore | fork-in-the-road moment, "/pm-decision-explore" | `decisions/NNNN-*.md` · `decisions/README.md` (auto-maintained index) · `backlog.md` (back-link) · `in-flight.md` (Pending while WIP) |
| /pm | "/pm <free-form question>" | none — read-only meta-router. Reads `workflow.md`, returns recommendation, proposes addition if no fit. |
| /pm-help | "/pm-help" | none — prints PM skill list + verb glossary + quick reference. |
| /pm-hold-this | "hold this {fragment}" / "hold this - {fragment}" / "/pm-hold-this" | active `conversation-{slug}.md` `## Held` section (append). Auto-clears on next non-hold message. |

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
