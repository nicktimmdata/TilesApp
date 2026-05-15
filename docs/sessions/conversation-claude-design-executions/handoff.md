# Conversation handoff: claude-design-executions

Wrapped: 2026-05-14 (permanent)
Running doc: `docs/sessions/conversation-claude-design-executions/running.md`
Side-quest of: `conversation-type-behavior-from-stories`

---

## What's done

- **Bundle inventory + coverage ranking landed** (running.md §"Bundle inventory — coverage ranking (2026-05-14)"). Top 3 to commission: (1) Build-a-tracker, (2) Item Detail + tile composition, (3) Settings drawer + Global Settings nest. Deferred: Dashboard (too many open Qs), List landing (blocked on brainstorm-queue "List behavior — full management surface"), Goals/Reminder/Filter (sprint-gated), M2 surfaces.
- **Build-a-tracker framing locked** (running.md §"Build-a-tracker — framing locks"). Sidesteps `cardinality: per_item | per_event` devspeak (NS-3). Log-template (per_event) vs item-settings (per_item) split. Reuse-scope = property_def visibility flag (`global` vs `this-tracker-only`).
- **Three commissioning brief drafts written to disk** under `docs/design/handoff-drafts/`:
  - `01-build-a-tracker.md` — log template builder; pre-shipped catalog + custom-add; reuse-scope toggle.
  - `02-item-detail-tiles.md` — identity-zone + composable tiles; tile catalog v1 (11 tiles); persistence shape deferred to agent.
  - `03-settings-drawer.md` — Drawer + Global Settings tree (Direction C); push-vs-modal deferred to agent.
- **Stance on remaining small Qs:** intentionally NOT locked in drafts (reuse-scope visual, persistence shape, push-vs-modal). Agent surfaces options through design pass rather than text decisions.

## What's next

- **Commission the three bundles via Claude Design tool** when user is ready to spend agent time. Briefs are ready to paste.
- **Watch for blocked bundles to unblock:**
  - Dashboard — pending dashboard-scope walk (no convo open yet).
  - List landing + recurring prev/next nav — blocked on brainstorm-queue entry "List behavior — full management surface."
  - Goals, Reminder UX, Filter/Views — gated on M1-S7 / S8.2 / S10.
- If design pass reveals architecture gaps, escalate back to ADR via `/pm-decision-explore` or to brainstorm-queue.

## Files touched

- `docs/sessions/conversation-claude-design-executions/running.md` — bundle inventory + framing locks added 2026-05-14.
- `docs/design/handoff-drafts/01-build-a-tracker.md` — created.
- `docs/design/handoff-drafts/02-item-detail-tiles.md` — created.
- `docs/design/handoff-drafts/03-settings-drawer.md` — created.

## Files to read first (next agent)

1. `docs/design/handoff-drafts/01-build-a-tracker.md` — paste into Claude Design when commissioning bundle 1.
2. `docs/design/handoff-drafts/02-item-detail-tiles.md` — bundle 2.
3. `docs/design/handoff-drafts/03-settings-drawer.md` — bundle 3.
4. `docs/sessions/conversation-claude-design-executions/running.md` — full inventory + ranking context.
5. `docs/design/README.md` — design system invariants (dense rows, Direction C nav, two-tap-to-act).

## Key locked conventions / decisions

- **Bundle coverage ranking criteria:** coverage × stability × design-richness. Documented in running.md §"Bundle inventory."
- **Log-template (per_event) vs item-settings (per_item) split** as user-facing framing for tracker fields. Devspeak `cardinality` never surfaces.
- **Reuse-scope as property_def visibility flag.** `global` vs `this-tracker-only`. Migraine aura = scoped.
- **Per_item fields auto-render on EditItem** from `behavior_types.required_properties / optional_properties` per dec-0014. NOT in log-template builder.
- **Bundle stance:** small UX Qs deferred to in-bundle agent design pass, not pre-locked in briefs.

## Out of scope (queued separate)

- **List landing + recurring prev/next nav design** — blocked on brainstorm-queue "List behavior — full management surface" (`docs/brainstorm-queue.md`).
- **Dashboard design** — pending separate dashboard-scope conversation (user flagged too many open Qs).
- **M2 surfaces** — module catalog UI, Gantt, Shopping mode, Meal grid, Kiosk mode, Interruption Event UI.
- **Goals / Reminder UX / Filter+Views bundles** — sprint-gated on M1-S7 / S8.2 / S10.

## Drift flags surfaced

- `docs/design/README.md` — handoff-drafts/ subdir now has 3 commissioning briefs; README may want a pointer line under "What's already commissioned" or a new "Queued bundles" section. Surface, not auto-edit.

## Suggested startup prompt for new chat

> Three Claude Design commissioning briefs are queued at `docs/design/handoff-drafts/0{1,2,3}-*.md`. Permanent-wrapped convo: `docs/sessions/conversation-claude-design-executions/handoff.md`. To commission a bundle, paste the brief into the Claude Design tool. If you're picking up a new design surface (e.g., Dashboard, List landing), open a fresh `/pm-conversation-start`.
