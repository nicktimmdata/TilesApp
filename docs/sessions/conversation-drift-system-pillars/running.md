# Conversation: drift-system-pillars

Started: 2026-05-15

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The five sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` / `## Working artifact` are expected as the conversation evolves.

---

## State

**Retro-open** (2026-05-15 mid-session). Triggered by: 2nd skill invocation in single chat thread (`pm-brainstorm-add` + `update-config`) + cross-doc system-change scope.

**Topic.** Fix data-model drift problem surfaced from `type-behavior-from-stories` wrap audit. Canonical docs (CONTEXT.md, data-model.md, ui-map.md) + ADR amendments lag behind decision locks; explicit handoff "Drift flags surfaced" sections + "canonical-docs catch-up" sweep commits still miss 30-50% of flags. Trust-only mechanism.

**4-pillar system (locked 2026-05-15):**

1. **ADR affected-files manifest** — ADR frontmatter declares every canonical-doc target each lock requires editing. Fold into `pm-decision-explore` skill + `decisions/README`.
2. **Canonical-shape working artifact** — convo `## Working artifact` section holds blocks verbatim in target-canonical-doc shape. Fold into `pm-conversation-start` scaffold.
3. **Wrap verification gate** — `/pm-conversation-wrap` reads ADR manifests, greps targets, reports landed-vs-missed. Permanent-wrap BLOCKED until clean. Fold into `pm-conversation-wrap`.
4. **Per-lock commit hook** (SHIPPED 2026-05-15) — PostToolUse hook on Edit/Write of `docs/sessions/conversation-*/(running|handoff).md` injects reminder to commit w/ `convo-lock:` prefix. Live via `.claude/hooks/convo-lock-reminder.ps1`.

**Application plan.** Apply pillars 1-3 in one batch by editing skill files. No new skills.

**Skipped.** Brainstorm-queue entry on data-model drift drafted but not written — pillars applied directly instead of queued.

**Source audit (cite).** `type-behavior-from-stories` handoff listed 7+ drift flags; post-`8d953bb canonical-docs catch-up: cross-convo drift reconciliation` audit found:
- `CONTEXT.md` line 88 still 3-entry "routine / tracker / habit" (dec-0017 says 8-entry) — MISS
- `data-model.md` line 315 same drift — MISS
- `ui-map.md` no `## Creation entries` section — MISS
- dec-0015 amendment "scope-clean as recurring-event intent split" — MISS (0 matches)
- dec-0017 still `status: draft` — MISS
- M1-S6.5-prep migration 006 reshape — LANDED (line 25 + 134)
- backlog M2+ adds — PARTIAL (People primitive ✅, Interruption Event ✅, 10+ others missing)

---

## Parked

_(none)_

---

## Drafts

_(none — direct apply, not draft cycle)_

---

## Working artifact

_(none — this convo edits skill files, not canonical product docs)_

---

## Held

_(none)_
