# Conversation handoff: in-flight-refinement

Wrapped: 2026-05-06 (permanent)
Running doc: `docs/sessions/conversation-in-flight-refinement/running.md`

---

## What's done

- `/pm-in-flight` rewritten as 7-section index (was 5). Sources refined: temp-wrap sub-state on conversations, decision status counts, brainstorm untouched counts by type, user-stories `maturity: Draft` (inert until tag extension lands), backlog Needs-triage count, aggregated Pinned section. Dropped `*-user-stories-backlog.md` as a source.
- New cross-doc pin feature: body line `**Pinned:** YYYY-MM-DD` in entries of `brainstorm-queue.md`, `backlog.md` Needs-triage, `user-stories.md`. Surfaces in `/pm-in-flight` Pinned section. Per-doc semantics: brainstorm = "walk next", backlog = "refine next", user-stories = "develop next" (orthogonal to maturity).
- Pin lifecycle: auto-unpin on terminal status (brainstorm `promoted-*` / `dropped`, backlog promotion out of Needs-triage).
- Skill coverage: `pm-{brainstorm,backlog,user-story}-{add,explore}` accept pin field; `pm-sprint-start` Step 1 surfaces sprint-relevant pinned entries; `pm-sprint-wrap` Pass B item k cross-refs pinned entries (full stale-pin sweep deferred); `pm-help` + `pm` router updated.
- Cross-cutting docs updated: `docs/workflow.md` "Pinning entries" section + skill matrix updated for `/pm-in-flight`. Writer blocks on 3 affected docs note pin field with pointer to workflow.md.
- Verified live: fresh `/pm-in-flight` run renders all 7 sections per spec.

## What's next

- Format extension for `user-stories.md` (Maturity / LOE / plausibility tags) — queued separate. Once landed, `Stories in draft` section auto-populates; pick which maturity values count as in-flight (likely `Draft`, possibly `Developing`).
- First real pin usage will surface friction signals (inflation, stale-pin discipline). Sweep mechanics in `/pm-sprint-wrap` deferred until that signal.

## Files touched

Commit `cc51734` — 16 files:
- `.claude/skills/pm-in-flight/SKILL.md` — full rewrite
- `.claude/skills/pm-brainstorm-add/SKILL.md` — pin field on idea + brainstorm shapes
- `.claude/skills/pm-brainstorm-explore/SKILL.md` — pin lifecycle on terminal status
- `.claude/skills/pm-backlog-add/SKILL.md` — pin field on Needs-triage shape only
- `.claude/skills/pm-backlog-explore/SKILL.md` — strip pin on promotion
- `.claude/skills/pm-user-story-add/SKILL.md` — pin under title
- `.claude/skills/pm-user-story-explore/SKILL.md` — pin/unpin as refinement type
- `.claude/skills/pm-sprint-start/SKILL.md` — Step 1 surfaces pinned
- `.claude/skills/pm-sprint-wrap/SKILL.md` — Pass B item k pinned cross-ref
- `.claude/skills/pm-help/SKILL.md` — pin syntax in card
- `.claude/skills/pm/SKILL.md` — pin route in classifier
- `docs/workflow.md` — Pinning entries section + skill matrix update
- `docs/brainstorm-queue.md` — writer block pin note
- `docs/backlog.md` — writer block pin note (Needs-triage only)
- `docs/user-stories.md` — writer block pin note
- `docs/sessions/conversation-in-flight-refinement/running.md` — running doc (this thread)

## Files to read first (next agent)

1. `docs/sessions/conversation-in-flight-refinement/running.md` — full thread context (Drafts section captures the design walk)
2. `docs/workflow.md` — "Pinning entries" subsection under Rules of engagement
3. `.claude/skills/pm-in-flight/SKILL.md` — current spec

## Key locked conventions / decisions

- Pin schema is body line `**Pinned:** YYYY-MM-DD`, not frontmatter (these docs are multi-entry single-file).
- Pin lifecycle: auto-unpin on terminal status only. Manual pin/unpin via direct edit OR via `*-add` / `*-explore` skill of the relevant doc. No dedicated pin skill.
- `/pm-in-flight` source for stories shifts from `*-user-stories-backlog.md` to `user-stories.md` filtered by maturity tag (extension pending).
- 7-section render order locked: Active conversations · Pending decisions · Active brainstorms · Stories in draft · Forward-plan watch · Backlog needs-triage · Pinned.
- Soft cap on pins (~5 per doc) — discipline only, no hard limit.

## Out of scope (queued separate)

- User-stories format extension (Maturity / LOE / plausibility) — separate from this refactor; `pm-user-story-explore` skill description still flags as queued.
- Stale-pin sweep mechanics in `/pm-sprint-wrap` — TODO note added to Pass B item k; build when first signal demands it.
- Legacy session-doc handoffs (`user-stories-handoff.md`, `M1-deepdive-arc-handoff.md`, `workflow-refactor-handoff.md`) — user explicitly opted out of cleanup; skill globs only `conversation-*.md` per current naming convention.

## Drift flags surfaced

_(none)_ — all changes already shipped in commit `cc51734`. No data-model / ui-map / NORTHSTAR / decisions / backlog drift implied.

## Suggested startup prompt for new chat

> Pin feature live across `brainstorm-queue.md` / `backlog.md` Needs-triage / `user-stories.md`. `/pm-in-flight` rewritten as 7-section index. See `docs/sessions/conversation-in-flight-refinement/handoff.md` for full re-entry. If picking up the user-stories format extension (Maturity / LOE / plausibility), that's the natural next move — `Stories in draft` section in `/pm-in-flight` is inert until it lands.
