# Conversation handoff: skill-refinement-watch

Wrapped: 2026-07-26 (permanent — demoted to backlog)
Running doc: `docs/sessions/conversation-skill-refinement-watch/running.md`

---

## What's done

**Nothing captured.** Opened 2026-05-17 (`fbe71b7`, the only commit touching the directory) as a passive watch on 4 PM skills needing refinement on next real use. Friction log still reads `_(none yet)_` (`running.md:24`) at close. 70 days idle.

## Why it's closed rather than resumed

**The wrap condition — "permanent wrap when all four refined" (`running.md:11`) — became unreachable.** `PM-SKILL-UPDATE-PLAN.md` (authored 2026-07-10, committed `41a6b82`) dispositions all four by name:

| Skill | Fired since watch opened? | Disposition |
|---|---|---|
| `pm-user-story-explore` | No | **LEAVE** (`PM-SKILL-UPDATE-PLAN.md:66`) — installed version already "vastly richer" than template; outgrew stub state independently |
| `pm-dogfood-add` | **Yes, 2026-07-26** (`24d7478` — log went from empty to 2 entries) | **LEAVE** (`:70`) — fired cleanly, no friction recorded |
| `pm-backlog-explore` | No | **REBUILD** (`:54`) from template, gated on that plan's unanswered Q1 (`:205`) |
| `pm-dogfood-triage` | No | **VOCAB-ONLY** (`:63`) — touches wording, *not* the missing internals |

Three of four are dead or owned elsewhere. Only `pm-dogfood-triage`'s stub internals survive, and that's a bounded deliverable → filed as `docs/backlog.md` Build-when with a real trigger (log crosses ~5 entries; currently 2).

**The watch protocol itself failed, which is the real argument for closing it.** `pm-dogfood-add` fired for real on 2026-07-26 and produced 2 dogfood entries — and nothing was captured back to the friction log. A passive doc nobody reads at invocation time doesn't trigger. Keeping it "active" buys an in-flight signal with no mechanism behind it.

`MERGE-INTO` was considered and rejected: there is no `conversation-pm-skill-update` thread: `PM-SKILL-UPDATE-PLAN.md` lives as a root-level doc with no conversation wrapper.

## What's next

Nothing in this thread. Pull the Build-when when `pm-dogfood-triage` is next needed.

## Files touched

- `docs/sessions/conversation-skill-refinement-watch/running.md` — watch roster; friction log never filled.
- `docs/backlog.md` — Build-when entry "`pm-dogfood-triage` — fill stub internals" (this wrap).

## Files to read first (next agent)

1. `docs/backlog.md` Build-when — "`pm-dogfood-triage` — fill stub internals".
2. `PM-SKILL-UPDATE-PLAN.md:54,63,66,70` — the dispositions that emptied this thread.
3. `.claude/skills/pm-dogfood-add/SKILL.md` — the complete sibling to model the triage flow on.

## Key locked conventions / decisions

- **Passive watch threads don't work here.** No mechanism reads them at skill-invocation time, so the one real firing went uncaptured. Future "refine on next use" intents belong in the backlog with a trigger, not in a standing conversation.

## Out of scope (queued separate)

- `pm-dogfood-triage` internals → `docs/backlog.md` Build-when (filed at this wrap).
- `pm-backlog-explore` rebuild → gated on `PM-SKILL-UPDATE-PLAN.md` Q1.

## Affected-files verification (Pillar 3)

No ADRs locked, amended, or drafted in this thread — N/A.

`docs/decisions/0027-template-pack-model.md` is adjacent but settles nothing here: its `affected_files` are all cross-repo (`:20-26`), and its "explicit no-auto-pull — manual cherry-pick when template improves" `open_specific` (`:28`) is precisely what makes `PM-SKILL-UPDATE-PLAN.md` the sanctioned vehicle for these skills.

## Drift flags surfaced

- `.claude/skills/pm-dogfood-triage/SKILL.md:10` carries a live `Status: barebones` marker. It stays accurate until the Build-when is pulled — not drift, just an honest stub.

## Visuals

No staging files match this slug. Nothing to triage.

Totals: 0 promoted / 0 kept / 0 deleted.

## Suggested startup prompt for new chat

> Thread permanently closed — do not resume. Of the 4 watched skills, 3 are dispositioned LEAVE/LEAVE/REBUILD by `PM-SKILL-UPDATE-PLAN.md:54,66,70`; the only survivor is `pm-dogfood-triage`'s stub internals, filed as a `docs/backlog.md` Build-when triggered when the dogfooding log crosses ~5 entries.
