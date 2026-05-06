# Brainstorm Queue

Loose feature concepts and ideas that haven't been thought through yet. Upstream of `user-stories.md`, `backlog.md`, and `decisions/`. Each entry is raw — a "what if we did X" thread that needs thought-partnering before it can become a story, decision, or backlog entry.

**Writers:** `/pm-brainstorm-add` (capture new entry — idea or brainstorm type) · `/pm-brainstorm-explore` (walk an entry; updates status, upgrades idea→brainstorm, routes outputs). Skill required for new entries and status changes; direct edits OK for typo / restructure of existing entries.

**Pin field:** entries can have a `**Pinned:** YYYY-MM-DD` body line — pin = "walk this next." Surfaces in `/pm-in-flight` Pinned section. Auto-unpin on terminal status (`promoted-*` / `dropped`). See `docs/workflow.md` "Pinning entries" for full semantics.

**When to add an entry:** an idea surfaces (research, conversation, dogfood) that's interesting enough to remember but not concrete enough to write as a story or escalate to a decision yet.

**When to run the skill:** open `/pm-brainstorm-explore`. Skill picks one entry (you name it, or it picks the first `untouched`) and walks through it as thought partner. Output flows downstream:

- User behavior emerges → `/pm-user-story-add` to write narrative
- North-star tension surfaces → `/pm-decision-explore` to lock the call
- Trigger-tied build-when item → append to `backlog.md`
- Sprint-relevant detail → forward-plan note in `sessions/M{X}-S{Y}-prep.md`
- Schema change candidate → propose for `data-model.md` "Proposed schema changes" section
- Dropped or deferred → mark `dropped` here with one-line reason

After running, update the entry's **Status** field.

---

## Status legend

- `untouched` — not yet brainstormed
- `exploring` — actively in flight (surfaces in `/pm-in-flight` Active brainstorms section, derived live)
- `promoted-to-story` — written into `user-stories.md`
- `promoted-to-decision` — ADR opened in `decisions/`
- `promoted-to-backlog` — entry added to `backlog.md`
- `forward-plan` — captured in a sprint prep doc
- `dropped` — explicitly not pursuing (with reason)

When status moves off `untouched` / `exploring`, leave the entry here as a record. Don't delete — the queue is a corpus.

---

## Entries

### QuickActionSheet — long tag names + many tags layout

**Type:** `idea`

**One-liner:** Tag overflow on the QuickActionSheet title row when tag names >12 chars or items have >3 tags. Layout squeezes title and wraps to multiple lines on the right. Migration paths exist (cap visible tags + "+M more" affordance, stack below title, ellipsis on chips) but not load-bearing yet — needs more dogfood signal before earning a fix.

**Source:** Migrated from backlog "Open design decisions" 2026-05-06 (workflow-refactor-2). Surfaced during M1-S6 / M1-S8 dogfood.

**Status:** `untouched`

---

### Right-tap on a list — log-only vs cascade-children

**Type:** `idea`

**One-liner:** Right-half tap on a `list`-behavior item logs against the list itself today. Could become configurable per list — (a) mark-only (current), (b) cascade — log against every direct child too. Lives in `behavior_config.list` if built. Open question: do users actually want cascade? Dogfooding decides.

**Source:** Migrated from backlog "Open design decisions" 2026-05-06 (workflow-refactor-2).

**Status:** `untouched`

---

### Lists as a top-level module

**Type:** `idea`

**One-liner:** Once the drawer grows past one module, "Lists" becomes a candidate top-level surface (or an Explore-style index of all `list`-behavior items). Today lists live behind dashboard's left-half-tap. Punt until a second module exists to compare against.

**Source:** Migrated from backlog "Open design decisions" 2026-05-06 (workflow-refactor-2).

**Status:** `untouched`

---

### Status rollup for nested items

**Type:** `idea`

**One-liner:** When a parent list is `recurring_habit` and its 3 children are too, what does the parent's status mean? Tap parent → tap all children? Complete all children → parent auto-resets? Decide based on what feels right when building lists.

**Source:** Migrated from backlog "Open design decisions" 2026-05-06 (workflow-refactor-2).

**Status:** `untouched`

---

### Multi-period goal display

**Type:** `idea`

**One-liner:** Display question for water-style items with both daily (8) and weekly (40) goals. Stacked progress bars or just the most-granular? Pick what looks right; change later. Display tuning, not schema.

**Source:** Migrated from backlog "Open design decisions" 2026-05-06 (workflow-refactor-2).

**Status:** `untouched`

---

### Antibiotic two-layer + behavior-conflict cases

**Type:** `idea`

**One-liner:** Antibiotic course is two layers entangled — the course itself (`loggable` + `alertable` + `series_ends_at`) and antibiotic-as-life-pattern (mini-tracker aggregating across courses). Surfaces behavior-conflict cases: `loggable` + `completable` interactions (date-bounded vs count-bounded vs either-bounded), `scheduled` vs `due` distinction, have-to vs want-to mapping onto due vs goal.

**Source:** Migrated from `docs/sessions/M1-deepdive-types.md` parked discussion (2026-05-04).

**Status:** `untouched`

---

### Item motivation framing — have-to / want-to / neutral

**Type:** `idea`

**One-liner:** Same backend (`loggable` + optional goal + optional `alertable`) covers chores (have-to), habits (want-to), and neutral tracking — but UX differs in surface tone, reward/penalty mechanics, notification voice, display chrome. Likely a config flag (`motivation: 'obligation' | 'aspiration' | 'neutral'`) rather than a behavior split.

**Source:** Migrated from `docs/sessions/M1-deepdive-types.md` parked discussion (2026-05-04). Resolve when chore module / family-mode design lands; default neutral until then.

**Status:** `untouched`

---

### Full chore support readiness — primitives plan

**Type:** `idea`

**One-liner:** TilesApp shouldn't ship chore-mode in M1, but data model should already cover it without rework when family-mode lands. Coverage check: chore = recurring action + completion → `loggable`/`completable`; assignee → people table (M2+); reward → per-log metadata or counter; rotation → derived from action_logs; verification → action_logs.verified_by_user_id (additive).

**Source:** Migrated from `docs/sessions/M1-deepdive-types.md` parked discussion (2026-05-04). Validates against family-app feature surfaces (Cozi, Cozyla, Hearth, Skylight).

**Status:** `untouched`

---

### Quick views / custom dashboards — user-composed mini-apps

**One-liner:** User assembles existing items, lists, trackers, and behaviors into a custom dashboard or "mini-app" surface — combining views, par-lists, meal plans, etc. into one composed screen.

**Source:** User started a related user story in another chat (2026-05-05); paired with M1 competitive research Bite 18 (tap-to-log Groceries — module-style typed list). User wants this as a sub-module / quick-option, not a top-level admin task.

**Status:** `untouched`

**Notes:**

User's framing (2026-05-05):
- A "quick view" or "custom dashboard" combines existing features into a personalized mini-app
- Example combination: grocery list + meal plan + par-list (qty + date-purchased tracked items) → one composed surface
- Related ask: **community views** for inspiration / sharing / starter templates

Brainstorm prompts:
- **How implemented?** Existing `views` table (`filter_config` + `display_config`) can describe one panel — does a dashboard = collection of views, or a new entity (`dashboards` with `dashboard_panels`)?
- **User path for creation?** Top-level "+ New dashboard" vs in-place "save current arrangement as dashboard" vs always-on edit-mode for the current view?
- **Where does user go to use it?** Drawer entry per dashboard, or a "Dashboards" submenu, or replace the home screen with a custom one?
- **Complexity dial:** simplest = pick N saved views → vertical stack. Richest = drag-drop grid with resize handles, per-tile config, nested item drilldown. Where do we land for v1?
- **Grid model:** fixed columns (1/2/3 wide) vs free placement vs auto-flow? Tile size = widget-preview shape (S10) repurposed?
- **Nested items in tiles:** drop a `list` into a tile → renders as a mini-list widget. Drop a `loggable` → renders as count + log button. Per-behavior tile renderer (NS-1 reusable)
- **Default tile shape:** 2-wide-as-widget assumption — does that align with M1-S10 widget-preview submenu, or is dashboard grid a different cell model?
- **Edit vs view mode:** lock by default with explicit edit toggle, or always editable with confirmation on dangerous moves?
- **Community views:** later concern — share what (filter_config + display_config + tile arrangement)? Import as starter template? Privacy: are item references stripped on share?
- **"Mode" concept** (e.g. "Shopping Mode") — a dashboard / view bundle that user enters as a temporary app state. Open questions: triggered manually or automatically (location, time, label match)? Locks navigation to mode-relevant surfaces while active, or just changes the home screen? Persists state across sessions or resets on exit? Relationship to dashboards — is a mode = dashboard + activation rule + scope, or a separate primitive?
- **NS tension:** NS-1 (reusable — every tile is an existing primitive) vs NS-2 (earn complexity — drag-drop grid is a heavy surface) vs NS-9 candidate (progressive disclosure — power belongs in model, not default UI)
- **Relation to M1-S10:** views + widget-preview submenu are upstream primitives. Dashboard composition layers on top. M2 territory likely

Adjacent existing work to load:
- `data-model.md` `views` table (existing primitive)
- `M1-S10-prep.md` (views + widget-preview submenu — direct upstream)
- `backlog.md` "Custom views — filter + display config UI" + "Native OS-level widgets"
- `backlog.md` "Tracker modules — bundled view + per-log metadata + custom render" — related (modules are domain-specific bundles; dashboards are user-composed bundles)
- Brainstorm entries: per-person-org, smart tags — both feed dashboard composition (org as pre-built dashboard? smart-tag as live tile?)
- User story (in another chat, not yet in repo) — pair with that when it lands

---

### Person / role assignment — assignee, subject, responsible party

**One-liner:** First-class "person" concept that any item or grouping can be linked to in one or more roles (responsible party, subject, observer, …) — independent of whether that person is an app user.

**Source:** User's original deepdive submission briefly mentioned "items associate to people"; M1 competitive research Bite 16 (kid agency loops) re-surfaced. Family apps all bake assignee in but tie it 1:1 to an account. User wants person decoupled from user account.

**Status:** `untouched`

**Notes:**

User's framing (2026-05-05):
- A "person" exists as its own concept. May or may not map to an app user (real-life person tracked even if they don't have an account)
- Items / groupings link to people via **role** (not just "assignee" — multiple role kinds): responsible party, subject, observer, …
- "Or whatever else I'm missing" — role taxonomy itself is a brainstorm output

Brainstorm prompts:
- New entity: `people` table (id, name, color, optional `user_id` FK)? Or just a label_type?
- Role: a column on a join table (`item_people(item_id, person_id, role)`), or a separate label_type per role, or a single "people" label_type with a role attribute on the assignment?
- Cardinality: one item → many people in many roles, OR one person → many items? Both, but which surface drives the UX?
- Relationship to per-person color (Bite 14 brainstorm) — same color palette? Person color = top-level-org color when person is the org axis?
- Migraine story (existing in user-stories.md) — kid's ear-infection course tracks **subject = kid** even though kid isn't an app user. Validates "person ≠ user"
- Chore rotation: "whose turn?" derived from `action_logs.last_actor` over the assigned-people set (parked discussion in deepdive already noted)
- Privacy / sharing implication when a person IS a user — does linking them grant read access? (M2 family-mode territory)
- M1 implication: if `person` is its own entity, does M1 ship a single hardcoded "self" person, or skip until M2? Affects whether assignment fields are designed-for-future or punted entirely

Adjacent existing work to load:
- `M1-deepdive-types.md` parked: "Full chore support readiness — primitives plan" (assignee mapped to M2+ people table)
- `M1-deepdive-types.md` parked: "Item motivation framing (have to / want to / neutral)" — motivation may interact with role (chore → assignee, habit → subject = self)
- `backlog.md` "Sharing / permissions model — M2 family-mode" — `actor_user_id` already on `action_logs`
- Brainstorm queue entry "Per-person organization + hierarchy + color resolution" — tightly coupled (person is a top-level org axis)
- User stories: migraine + ear-infection scenarios reference subject-of-tracking pattern

**Likely paired with the per-person-org entry.** Person-as-entity is the data layer; per-person-org-label is the surface. Brainstorm them together or in sequence.

---

### Smart tags / tag groups — rule-based auto-assignment

**One-liner:** Tags that get assigned (or grouped) automatically by rules — text-match, label combinations, time conditions, behavior state — instead of manually picked at create time.

**Source:** M1 competitive research Bite 15 + user follow-up to Bite 14 (2026-05-05). Apple Reminders' smart-list pattern + user's mention of `SmartTag1(PriorityHigh + Due Today/Tomorrow) = RED` as a color-override source.

**Status:** `untouched`

**Notes:**

User's partial example (got cut): "Text match `contains any ['Child1'` ..." — suggests rule examples like:
- Text match: name contains `Child1` OR `Child2` → auto-assigns `Kids` smart tag
- Label combo: `priority:High + due ≤ 1d` → auto-assigns `Urgent` smart tag (drives red color override per Bite 14)
- (More rule shapes user wants — to capture in brainstorm session)

Brainstorm prompts:
- Smart tag = saved filter (a `views` row), or a separate primitive that *materializes* tag assignments? Same primitive used differently, or different shapes?
- Rule grammar: text-match (contains / equals / regex), label combo (AND / OR / NOT), time conditions (due in N days, last-actioned > N days), behavior state (has goal / unmet today)? Which subset for M1?
- Tag-of-tags ("group" pattern) — `Kids` group includes `Child1` + `Child2` — schema as recursive label, or a saved filter, or a label_type with allows_multiple-roots?
- How does smart-tag interact with user-applied tag? Override / coexist / merge?
- Are smart tags stored (cached assignment row) or always-derived (compiled at read time)? Performance vs freshness tradeoff
- Decision 0001 (labels are developer concept) — smart-tag still a label in code, but UI distinguishes "you tagged this" vs "system tagged this because of rule X"?

Adjacent existing work to load:
- Decision 0001 / 0002 / 0004 (labels three-layer pattern)
- `data-model.md` `views` table (`filter_config` recursive AND/OR tree — already exists)
- `M1-S10-prep.md` (smart-list / saved-filter direction)
- Brainstorm queue entry "Per-person organization + hierarchy + color resolution" — tightly coupled (color overrides depend on smart-tag mechanism)

**Likely paired with the per-person-org entry.** Both touch the label system + views compiler. May be one brainstorm session that splits into two outputs.

---

### Per-person organization + hierarchy + color resolution (TickTick-style)

**One-liner:** Top-level organization label (per-person, per-area, per-context) with master color, hierarchical aggregation, and tag/smart-tag color overrides — driving widgets, views, and visual coding across the app.

**Source:** M1 competitive research Bite 14 + user's lived workflow in TickTick (2026-05-05). User uses TickTick today for custom family calendar sync — Google custom calendars → TickTick auto-creates list per calendar → tag with `[name]` for on-the-go capture → smart-list aggregation to parent ("Kids") → widget/view scope = individual / parent / exclude.

**Status:** `untouched`

**Notes:**

User's TickTick pattern (currently working):
- Google custom calendar `Child1` syncs into TickTick as a list automatically
- Quick-capture event tagged `[Child1]` surfaces under that list
- Parent grouping `Kids` aggregates `Child1 + Child2` automatically
- Widget / view: select individually, select parent ("Kids only"), or exclude mode

User's proposed model:
- One **top-level organization label** per item (label type TBD — could be a new label type or repurpose existing)
- Each value gets a **master color**: `INBOX [Default]`, `Child1`, `Child2`, `Dad`, `Mom`, `House`
- **Tag overrides** master color (e.g. `tag:School` = yellow)
- **Smart-tag overrides** further (e.g. `priority:High + due in 0-1d` = red)

Brainstorm prompts:
- Is "top-level organization label" a true hierarchy, or flat-with-aggregation? Where does our `labels`/`label_types` model fight a real tree?
- Existing `label_types` has `applies_to` + `allows_multiple` — does top-level-org need a new constraint (`is_primary` / `single_root`)?
- Color resolution waterfall — master → tag override → smart-tag override → behavior-hue fallback. Do we want this layered, or one source-of-truth at a time?
- "Smart tag" implies rule-based label assignment — separate from `views` (saved filters)? Or same primitive used differently?
- Aggregation primitive: how does `Child1 + Child2 → Kids` happen? Parent label with children labels (new schema), or tag-of-tags, or `views` with scope=label?
- Per-person palette already reserved in design tokens (5 colors). Same palette for non-person top-level orgs (House, Inbox, Project)?
- M1 implication: if top-level-org and smart-tag patterns surface here, they probably influence M1-S10 (views) design — even if M1 is single-user
- Decision tension: NS-1 reusable (one label primitive vs many) vs NS-3 user mental model (hierarchy is a real thing users think in)

Adjacent existing work to load before brainstorming:
- Decision 0001 (labels are developer concept) — three-layer pattern
- Decision 0002 (label default types and seeds)
- Decision 0004 (label surfaces)
- `data-model.md` `label_types` / `labels` / `label_assignments`
- `backlog.md` "Sharing / permissions model — M2 family-mode"
- `M1-S10-prep.md` Today/Anytime/Someday forward-plan note (system tag direction overlaps)

---

## Entry format example

---

## Entry format example

```markdown
### {Concept name}

**One-liner:** {one sentence — what's the idea}

**Source:** {where it surfaced — research bite, conversation, dogfood note, etc.}

**Status:** `untouched`

**Notes:** {optional — relevant context, related work, open questions}

---
```
