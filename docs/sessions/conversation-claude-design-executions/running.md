# Conversation: claude-design-executions

Started: 2026-05-12
Last resumed: 2026-05-13
Parent: ../conversation-type-behavior-from-stories/running.md

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The four sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` are expected as the conversation evolves.

---

## State

Side-quest of `type-behavior-from-stories`. Opened 2026-05-12 to scope which Claude Design handoff bundles can be commissioned now, based on the architecture decisions + user-story locks finalized in the parent walk (still finalizing as of open).

**Purpose.** Inventory the design surface that is *unblocked* by recently-locked architecture and stories — identify which screens / flows / components are ready for a Claude Design pass (`docs/design/` bundle commission) vs. still blocked on open decisions or unfinished story work. End-state: prioritized list of design bundles to commission, each w/ scope, locked-architecture deps it can rely on, and any open Qs that would need to resolve first.

**Inputs to draw from (parent walk outputs).**
- `docs/decisions/` — recently-locked ADRs (notably dec-0013, dec-0016, dec-0017 draft, dec-0018) + earlier locks dec-0001-0012.
- `docs/user-stories.md` — 31 stories, sprint-tagged, gap inventories at end of each.
- `docs/data-model.md` — entity diagram + per-entity blurbs reflecting type/behavior synthesis.
- `docs/ui-map.md` — current screen + flow inventory.
- `docs/design/README.md` — design system decisions, what's already commissioned, locked direction (dense rows v1+v2, Direction C navigation, two-tap-to-act + long-press quick-details + NFC right-half).

**Not in scope.** Doing the design work itself (that lives in `docs/design/` bundles + the Claude Design tool). This convo is *commissioning prep* — what bundles to ask for, in what order, w/ what context attached.

**Open Qs (initial seed — expand on first walk).**
1. What's the right granularity for a Claude Design bundle — single screen, flow, or feature surface?
2. Which screens are most unblocked right now (everything they need is locked)?
3. Which screens are nearly-unblocked but waiting on 1-2 specific open decisions — and is it worth shipping the design ahead of the decision, or wait?
4. How does design-handoff output feed back into user-stories / ADRs (does seeing the design reveal gaps that re-open architecture Qs)?
5. Sequencing: design before code, or design-and-code in lockstep per sprint?

---

## Bundle inventory — coverage ranking (2026-05-14)

Top 5 bundles to commission (coverage × stability × design-richness):

1. **Build-a-tracker (custom field builder)** — ~8 stories direct, schema LOCKED (dec-0014). Most novel design work.
2. **Item Detail + tile composition** (checklist tile / past-logs tile / count tile / add-remove tiles) — 17/31 stories. Schema behind each tile locked via dec-0014; tile catalog itself fresh.
3. **Settings drawer + Global Settings nest** (Manage Tags/Priority/Status/NFC/Export) — ~10/31 stories touch settings. Direction C nav LOCKED. Mechanical wins.
4. **Create-item flow (8-entry picker)** — touches every creation path; taxonomy LOCKED via dec-0017. Picker entries + behavior defaults table fully specified. Added 2026-05-14.
5. **Calendar views (global month + per-item + backfill + apply-to picker)** — stories 6/8/9/16/17. Single time anchor LOCKED (T5 #3); 4-state day model LOCKED (dec-0011). Added 2026-05-14.

**Deferred:**
- **Dashboard** — user flagged too many open Qs; defer.
- **List landing + recurring prev/next nav** — `list` behavior BLOCKED on brainstorm-queue entry "List behavior — full management surface" (Window B story 24 review 2026-05-12). Designing landing before list semantics resolve = rework risk.
- **Edit-item form** — sibling to Create-item; could pair w/ #4. Defer until Create lands.
- **Capture / log-time form** — pairs w/ Build-a-tracker output; design after #1 returns.
- Goals, Reminder UX, Filter/Views — gated on S7/S8.2/S10 sprints.
- Module catalog, Gantt, Shopping mode, Meal grid, Kiosk, Interruption Event UI — M2.

## Build-a-tracker — framing locks (2026-05-14)

Sidesteps `cardinality: per_item | per_event` devspeak entirely (NS-3). User never sees that word.

- **Per_event fields** = "log template" surface. Pick pre-shipped + add custom. Per custom field, user tag = `global` vs `this-tracker-only`. New-tracker create flow opens builder; existing items hit it via options dropdown "Add custom field."
- **Per_item fields** (par_level, unit, allow_early) = item-config — auto-render on EditItem from behavior schema (`behavior_types.required_properties / optional_properties` per dec-0014). NOT in log-template builder. Different mental bucket = "settings on this item."
- **Reuse-scope** = property_def visibility flag. `global` → discoverable in any tracker's builder. `this-tracker-only` → scoped to origin item. Migraine aura example = scoped.

Small gaps (field-type catalog visual, reuse discovery autocomplete) deferred to in-bundle design pass with agent.

---

## Parked

_(none)_

---

## Drafts

- `docs/design/handoff-drafts/01-build-a-tracker.md` — Build-a-tracker (log template builder) commissioning brief. Locked framing: log-template (per_event) vs item-settings (per_item) split, global vs this-tracker-only reuse scope. Open Qs are small (pre-shipped catalog seed, reuse-scope visual, drag-vs-arrows, etc.) — fold into design pass.
- `docs/design/handoff-drafts/02-item-detail-tiles.md` — Item Detail screen as identity-zone + composable tiles zone. Tile catalog v1: Past Logs, History Strip, Count, Goal Progress, Course Progress, Checklist, Next Up, Member List, Lifetime Aggregate, Field Summary, Notes. Tile-config persistence shape (`pd-ui-tiles` vs ephemeral) deferred to agent — let UX choice drive storage commitment.
- `docs/design/handoff-drafts/03-settings-drawer.md` — Drawer + Global Settings tree (Direction C). Sub-surfaces: Labels (Tags/Priority/Status), NFC, Data (Export), Display, About. Push-vs-modal entry deferred to agent — mock both candidates, user picks from visual.
- `docs/design/handoff-drafts/04-create-item.md` — "+ New" picker (8 entries: Note, To-Do, Calendar Event, List, Reminder, Routine, Tracker, Habit) + per-entry create forms. Taxonomy + behavior defaults LOCKED via dec-0017. Tracker/Habit hand off to bundle 01 for log-template setup. Added 2026-05-14.
- `docs/design/handoff-drafts/05-calendar-views.md` — Global month view + per-item calendar + backfill (tap-and-hold) + apply-to picker (this only / this and future / all). 4-state day model LOCKED (dec-0011: hit/miss/paused/non-day); single time anchor LOCKED (`actioned_at`). Added 2026-05-14.

**Stance:** small Qs intentionally NOT locked in drafts (#1 reuse-scope visual + autocomplete; #2 persistence shape + push-vs-modal; #4 picker layout + grouping; #5 day-cell density + heatmap-deferral). Agent to surface options through design itself rather than text decisions.

---

## Held

_(none)_
