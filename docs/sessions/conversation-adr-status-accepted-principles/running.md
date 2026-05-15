# Conversation: adr-status-accepted-principles

Started: 2026-05-12
Last resumed: 2026-05-14
Parent: ../conversation-type-behavior-from-stories/running.md

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The four sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` are expected as the conversation evolves.

---

## State

**Verdict locked 2026-05-13.** No new ADR status. Root problem was index/format, not vocab. Three-part fix executed:

1. **`docs/decisions/README.md` index maintenance killed.** Per-ADR frontmatter IS the index. README.md rewritten as prompt + grep recipes — not a hand-maintained table. Title alone can't summarize multi-topic ADRs at 50+ count; dec-0014 ("Item property storage architecture") locks 11 sub-decisions across property storage / log reshape / vocab / cache / lineage / checklist / pd-bound / auto-archive — one-line title hides 10.
2. **ADR frontmatter refined** w/ three new fields, scope-honest:
   - `summary:` — one sentence, what's locked
   - `key_locks: []` — bullets covering every sub-decision the body actually locks (mandatory, scope-honest, one bullet per lock)
   - `open_specifics: []` — carve-outs still soft (impl choices, deferred operations, name-array today, etc.) — directly solves original drift Q without adding status vocab
3. **`/pm-decision-explore` skill updated** — drops index-maintenance code; writes new frontmatter fields; manages status transitions only.

**Edits completed 2026-05-13:**
- `.claude/skills/pm-decision-explore/SKILL.md` — template + drop README-maintenance section + recall + status values (added `draft`)
- `docs/decisions/README.md` — rewritten as prompt + grep recipes (no table)
- `docs/workflow.md` — 4 line edits (doc table, escalation, find-an-ADR, skill matrix)
- `CLAUDE.md` — line 121 ref update
- `docs/decisions/0014-item-property-storage-architecture.md` — frontmatter backfilled as exemplar (11 key_locks, 8 open_specifics, writer-note resync)

**Open follow-up:**
- ~~Backfill 17 remaining ADRs~~ **DONE 2026-05-14** — 4 parallel agents, all 17 ADRs (0001-0013, 0015-0018) have `summary` + `key_locks` + `open_specifics`. Spot-check counts: dec-0013 = 15 key_locks / 9 open_specifics (derivations registry breadth), dec-0015 = 11/7 (Routine/Tracker/Habit), dec-0016 = 13/4, dec-0017 = 13/6 (still `draft`), dec-0018 = 11/7 (still `open`). Status=open ADRs (0007-0010, 0018) captured framed options as key_locks; Decision/Reasoning TBD landed in open_specifics.
- **Downstream-file audit (separate from status work, paired with this side-quest)** — dec-0014 2-channel `event_type` collapse needs propagation to data-model.md / M1-S6.5-prep.md / type-behavior running.md + handoff-walk-resumed-windowB.md + synthesis-prep.md / smoke-test artifacts (6 files). Tracked below — execute on resume.
  - **2026-05-14: PARKED.** Parent convo `type-behavior-from-stories` has D5 (skip channel) + synthesis-prep in flight; dec-0015 (Routine/Tracker/Habit) flagged "still moving" (intent property semantics, Habit Goal Mode). Propagating event_type vocab to downstream files now risks re-doing same 6 files when parent convo settles. Hold until parent convo wraps.

**Why surfaced now (historical).** Drift risk: downstream work (skills, schemas, code, other ADRs) references `accepted` ADRs as if every specific within them was deeply explored. But several recent ADRs (dec-0013, dec-0014, dec-0015, dec-0016, dec-0017-draft) locked principles with open specifics that haven't been validated against real usage yet. Resolved by `open_specifics:` frontmatter field — soft carve-outs surface at grep time, no status vocab change needed.

**User intent (verbatim, 2026-05-12).**
> "i think we may need a new decision status... accepted but known to be under triaged / tested. I dont want to be referencing decisions as if they were heavily explored and tested when the principles remain but theres plenty of open specifics. Framing 014 as locking into those three types seems overly specific for the intent of the ADR."

**2026-05-13 refinement (verbatim):**
> "i think when i said rename, wht i really meant was the index needs to be cleaned"
> "i think read me is just a prompt refined to summarize decision records / classify on demand. get rid of maintaining it. slightly refine ADR format"

**Downstream-file audit pending (from 2026-05-12 dec-0014 amendment — `event_type` vocab collapse):**

The 2-channel collapse `{field_set, lifecycle, status_change} → {field_set, lifecycle}` was applied to dec-0014 itself (amendment section added) but NOT propagated to downstream consumers. They remain on the 3-channel vocab and must be reconciled when this side-quest resumes:

- **`docs/data-model.md`** — `action_logs` DBML block + `event_type` enum note + `payload` nullable rule reference all 3 channels. Need amend to 2 channels.
- **`docs/sessions/M1-S6.5-prep.md`** — verify migration 006 / 008 seed data + any DDL references to `event_type`. (Not yet checked; verify on resume.)
- **`docs/sessions/conversation-type-behavior-from-stories/running.md`** — `## State` lock #5 cites the 3-channel vocab; needs amendment line.
- **`docs/sessions/conversation-type-behavior-from-stories/handoff-walk-resumed-windowB.md`** — story 19 lock cites `pd-occurrence_skip`; per dec-0014 amendment, this pd is dropped (skip channel = `lifecycle:occurrence_skipped` event). Note amendment.
- **`docs/sessions/conversation-type-behavior-from-stories/synthesis-prep.md`** — D5 framing references the conflict that no longer exists at vocab level; resolution lands here.
- **Smoke-test artifacts** (sqlite-smoke/, snowflake/ — ~7 files): DDL `CHECK` constraints + queries (`rebuild_from_logs.sql`, `v_done.sql`) + use-case docs reference `status_change`. Historical artifacts — flag explicitly as "predates 2026-05-12 amendment; would need vocab update if re-run."
- **`docs/superpowers/specs/*.md` + `docs/superpowers/plans/*.md`** — historical smoke-test design docs. Don't mutate; the amendment supersedes.

**Other ADRs to audit for `accepted-principles` retro-flip when this side-quest produces a verdict:**
- dec-0013 (derivations registry) — first-citizens locked but materialization strategy + some derivations deferred.
- dec-0014 (this ADR) — flagged by user as exemplar; amendment just landed showing the carve-out drift.
- dec-0015 (Routine / Tracker / Habit) — principles locked but intent property semantics + Habit Goal Mode still moving.
- dec-0016 (lineage architecture) — locks 4 columns + clone modes but `is_template` flag flagged as uncertain in its own Notes.
- dec-0017 (creation taxonomy, currently `draft`) — likely target audience for new status if status flips on the way to `accepted`.

**Adjacent threads / pre-existing context:**

- Parent convo (`type-behavior-from-stories`) was synthesizing per-story walks when this meta-question surfaced. D5 question (skip channel) and 2-channel collapse lean (dec-0014 amendment) were both in flight when user raised this.
- `/pm-decision-explore` skill currently supports statuses `draft` / `accepted` / `open` / `superseded` (verify against skill source — frontmatter transitions documented there).
- `docs/decisions/README.md` is auto-maintained by `/pm-decision-explore` — column "Status" pulls frontmatter.

---

## Parked

_(none)_

---

## Drafts

_(none)_

---

## Held

_(none)_
