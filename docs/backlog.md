# TilesApp — Backlog

Carried-forward concerns: needs-triage captures, open design decisions, edge cases to watch, tunables, and build-when triggers.

**Sections (5):**
1. **Needs triage** — vetted past brainstorm, not yet refined into Build-when / Open design decision / Edge case / Tunable. Entries here are starter-shape — refine via `/pm-backlog-explore`.
2. **Open design decisions** — entries with NS tension or fork-in-road awaiting `/pm-decision-explore`.
3. **Build-when items** — clear-trigger work items.
4. **Edge cases to watch** — corner cases worth remembering.
5. **Tunables** — parameters / thresholds to revisit.

**When to scan this file:** at the start of each sprint. Each entry has
a **Trigger** line that says when it becomes relevant. If a sprint is
about to touch a topic listed here, surface the entry in the sprint plan.

**When to escalate to a decision:** if an entry's trigger fires and the
choice has clear options + north-star tension (NS-1..NS-6 in
`docs/NORTHSTAR.md`), run `/pm-decision-explore` and link the resulting ADR back here.

**Writers:** `/pm-backlog-add` (Needs triage) · `/pm-backlog-explore` (refine into other sections) · `/pm-decision-explore` (back-links resolved Open design decisions). Manual edits OK for the non-Needs-triage sections.

---

## Needs triage

_(none currently)_

---

## Open design decisions

### QuickActionSheet — long tag names + many tags layout

**Trigger:** Dogfooding shows tag names >12 chars, items with >3 tags,
or visible truncation/overflow on the title row of the sheet.

**Today:** Tags are right-aligned at title-row height
(`justifyContent: 'flex-end'`, `flexWrap: 'wrap'`) inside the title
line. Long tag names + many tags squeeze the title and can wrap to
multiple lines on the right, pushing the layout taller.

**Migration paths:**
- Cap visible tags to N with "+M more" affordance.
- Stack tags below the title (drop right-alignment).
- Truncate individual tag chips with ellipsis at K chars.

**Why defer:** S8.1 fixed the row's "Just now" clip — a real layout
bug. Tag overflow on the sheet is design tuning that needs more
dogfood signal before earning a fix.

### Archive UX — remove from views vs visual decay

**Trigger:** Surfaced during S8 dogfood. M1-S6 ships archive (long-press
→ Archive on QuickActionSheet) using `is_archived=1` plus a
`WHERE is_archived = 0` clause on every read. Decide before users build
muscle memory for the current behavior.

**Today:** Archived items vanish from every surface — dashboard,
list-detail children, edit pickers. There's no in-app way back; decision
0006 explicitly deferred unarchive UI.

**Question:** Does archive *remove* an item from views, or *visually
decay* it (gray + strikethrough, deprioritized sort)? The latter keeps
items reachable from any context they were already in; the former needs
a separate "show archived" surface.

**NS tension:** NS-3 (user mental model). "Archived" can mean either
hide-it (Gmail, Notion) or deprioritize-it (Things, OmniFocus). Mixed
models also exist — hide on dashboard, decay in lists.

**Migration paths:**
- Hide-only (today). Add a "Show archived" toggle in the drawer or
  filter strip when M2 brings views.
- Visual-decay (gray + strikethrough) on lists; full-hide on
  dashboard. Mixed model.
- Three states per item: active / archived (decay) / trashed (hidden).

**When to escalate:** /pm-decision-explore when a third dogfood note of "I can't
find the thing I archived" lands, or when M2 views/filter UI starts.

### NFC tag binding cardinality & mutability

**Trigger:** Labeled M1-S4.7 in [milestone-plan.md](milestone-plan.md). Pull
when list/label/goal layers stress the 1:1 binding model, OR when "one
sticker triggers N items" UX is wanted.

**Today:** `nfc_tags.tag_uid` is `UNIQUE`; one tag = one item; rebind
silently overwrites.

**Migration path:** split into `nfc_tags(id, tag_uid UNIQUE, label)` +
`nfc_tag_bindings(id, tag_id, item_id, started_at, ended_at)` — same
date-bounded shape as `goals` (CONTEXT.md §4). Solves the original
history-loss concern for free.

**UX after split:** ManageNFCTags row = one tag (UID + label); tap to
"Edit bindings" screen with multi-select item picker; UID is
non-editable (physical sticker ID). New UIDs only at "Register new".
`handleScan(uid)` loops over `nfc_tag_bindings WHERE tag_id = ?` and
writes one `action_log` per binding.

### Alert.alert for the "+ New" picker

**Trigger:** When the picker grows past 3 options (Android `AlertDialog`
hard-caps at 3), or when the back-button quirk recurs.

**Today:** Dashboard FAB opens a native Android `AlertDialog` ("New
item / Register NFC tag / Cancel"). Works, but native dialogs have
inconsistent back-button behavior (had to add explicit `cancelable: true`
in M1-S4.5).

**Migration path:** Modal-based bottom sheet; design's `BottomSheet`
primitive (`docs/design/project/menu-surfaces.jsx`) is the spec.

### Custom route stack vs. `react-navigation`

**Trigger:** Any of these land — deep linking, real slide transitions,
shared headers across stacked screens, modal-as-stack semantics.

**Today:** `App.tsx` runs a `Route[]` stack with `push` / `back` /
`resetToRoot` helpers and an Android `BackHandler`. Fine for the current
5-route graph.

### Right-tap on a list: log-only vs. cascade-children

**Trigger:** Dogfooding decides if cascade is wanted at all, and how it
interacts with multi-behavior children.

**Today:** Right-half tap on a `list`-behavior item logs against the
list itself (`behavior: 'list'`). Eventually may be configurable per list
— two modes: (a) mark-only (current behavior), (b) cascade — log against
every direct child too. Lives in `behavior_config.list` when built.

### Lists as a top-level module

**Trigger:** Once the drawer grows past one module, "Lists" becomes a
candidate top-level surface (or an Explore-style index of all
`list`-behavior items). Punt until there's a second module to compare
against.

**Today:** Lists live entirely behind the dashboard's left-half-tap.

### Status rollup for nested items

**Trigger:** Building lists where parent and children both have
`recurring_habit`.

**Today:** Undefined. If a parent list is `recurring_habit` and its 3
children are too, what does the parent's status mean? Tap parent → tap
all children? Complete all children → parent auto-resets? Decide based
on what feels right when building lists.

### Multi-period goal display

**Trigger:** When water-style items have both daily (8) and weekly (40)
goals.

**Today:** Display question, not schema question — pick what looks right
and change it later. Stacked progress bars or just the most-granular?

---

## Build-when items

### Behavior-aware long-press menu

**Trigger:** When per-behavior detail surfaces become real (Goals in
M1-S7, or M2 dogfooding). Each behavior earns specific quick-actions.

**Today:** Long-press shows a generic 3-button popup —
`Log` / `Archive` / `Edit` (per [decision 0006](decisions/0006-detail-edit-architecture.md)) —
with a stub stats line (last-log timestamp + total count).

**Migration path:** Extend `QuickActionSheet` to take a behavior-keyed
action list. For lists: "Add nested item" / "Add parent item" /
"Mark all done." For `alertable`: "Add reminder" / "Snooze." For
`recurring_habit`: "Skip today" / "Backfill." Compose actions when
an item has multiple behaviors.

### Tile-flip animation on long-press

**Trigger:** When the dashboard moves from dense rows to actual
tiles (design's D3 mixed-board territory).

**Today:** Long-press opens a popup over the row. Acceptable for
dense rows where there's no card to flip; visually weak when tiles
land.

**Migration path:** Replace `QuickActionSheet` modal with a true
3D-rotated reveal of the back-side of the tile. Same content —
stats + actions.

### Full screen unification (ItemDetail + ListDetail)

**Trigger:** When per-behavior detail fragments are built and at
least two coexist.

**Today:** Layer-1 drill-through is two physical screens
(ItemDetail for non-lists, ListDetail for lists) per
[decision 0006](decisions/0006-detail-edit-architecture.md).
Edit lives on a separate Layer-2 EditItem screen.

**Migration path:** Collapse ItemDetail and ListDetail into one
screen with stacked behavior fragments — members fragment for
`list`, stats for `recurring_habit`, countdown for `scheduled`,
properties always. EditItem either becomes another fragment
(scroll-to-edit) or stays as a separate route depending on what
feels right at that point.

### Tracker modules — bundled view + per-log metadata + custom render

**Trigger:** When per-log metadata feature surfaces (e.g. severity, dose, mood
on a `loggable` log) OR when single-purpose tracker stories repeat (migraine,
bird-watching, period, mood). Likely M2+.

**What:** A "tracker module" = saved view + log-time metadata schema +
behavior-aware render. Lets one TilesApp install replace single-purpose
trackers (Migraine Buddy, eBird, Clue) without losing their domain-specific
UX. Module = template at creation, or post-hoc convention layered over a
filtered set — open question.

**Examples:**
- Migraine module: `loggable` items tagged `migraine` + severity 1-10 + suspected-trigger
  multi-select + rescue-med relation; render = timeline + correlation heatmap.
- Bird-watching module: `loggable` items tagged `bird` + species + location + photo;
  render = life-list + map.
- Period tracker: `loggable` tagged `period` + flow + symptoms; render = cycle calendar.

**Why this matters:** validation from competitive research — Notion's #1
self-built template category is habit/tracker setups, and users burn out on
the schema design. Single-purpose tracker apps (Migraine Buddy etc.) succeed
by shipping a domain-specific bundle. TilesApp's `loggable` + tags + views
already covers ~80%; modules add the missing per-log metadata + curated
render layer.

**Open:** does a module need a backend marker, or is it a UI/template
convention over existing primitives? Resolve when a second concrete tracker
story (after migraine) lands.

**Related:** user feedback "I currently fake severity in Todoist by counting
multiple logs in one day" (2026-05-04) — confirms per-log metadata is the
real gap, not the bundling.

### Custom views — filter + display config UI

**Trigger:** Hand-curated lists feel limiting (need rule-driven
membership), or "show me only X" patterns repeat enough to be worth
saving. Likely M2.

**Today:** No views UI. Schema in place — `views` table with recursive
`filter_config` tree (`CONTEXT.md` §4) and `display_context` on
`label_types`. Dashboard hides Done + archived by default per
[decision 0005](decisions/0005-hide-done-and-archived-from-dashboard.md);
that's hardcoded, not a saved view.

**Migration path (start small).** Ship a simple filter strip first —
chips at the top of the dashboard for Priority / Status / Tags that
compile into ad-hoc `filter_config` queries. Then "save this filter
as a view" once the user wants one to stick. Defer the full
filter-tree editor (AND/OR groups, multi-condition) until dogfood
pressure asks for it. Display customization (group_by, sort, density,
visible fields) is a separate later step.

**Scope-creep risk:** Custom views can grow into a near-unlimited
customization surface. Ship the simplest filter-strip first; resist
the editor until dogfood demands it.

### `audit_log` table

**Trigger:** First time you wonder "why is this item's recurrence set
to 14 days?" Until then, don't build it.

**Notes:** Domain events (`action_logs`) and system events (`audit_log`)
are different streams (CONTEXT.md §4 — "Audit / system events").

### Threading `source_list_id` from every surface

**Trigger:** As surfaces evolve. Backfill from each surface so the
analytics question "where do I tap from?" is answerable.

**Today:** `action_logs.source_list_id` is set from inside `ListDetail`
only. NFC scans, dashboard taps, and item-detail taps leave it null.

### Display-config waterfall

**Trigger:** Same session that adds a UI to set step #1 or #2. Building
the resolver before that produces a function whose only job is to
delegate to step #3, which is what `ItemRow` already does today.

**Today:** CONTEXT.md §3 #7 + §4 spell out the four-layer resolution
(`item_memberships.display_config` → parent's `behavior_config.list` →
child's `behavior_config` → behavior-type defaults). M1-S5 ships only
step #3.

### Item archive/unarchive UI

**Trigger:** When user wants to retire a tracked item without losing log
history. Lands wherever item-management UI thickens — likely M2
dogfooding.

**Today:** `itemsDao.archiveItem` / `unarchiveItem` exist and are
honored everywhere (Dashboard list, list-detail join, NFC scan archived
branch). No screen surfaces them yet.

### Native OS-level widgets

**Trigger:** After M1 dogfood week ends and the in-app widget-preview
submenu (S10) has produced concrete signal on what a widget should
*do*. Likely an early-M2 sprint.

**Today:** No native widgets. S10 ships in-app widget previews —
compact saved views rendered inside a "Widgets" submenu — to dogfood
widget content and interaction without solving the OS integration.
Pairs with Android split-screen / Samsung pop-up view for "fake widget
on home screen" feel during dogfooding.

**Why deferred:** Native Android widgets (RemoteViews / Glance) are
substantial work — strain managed Expo workflow, need separate data
access patterns (widget process can't easily share SQLite with app),
and require config plugins or partial ejection. NS-2 (Earn complexity)
says don't pay that cost until the in-app preview proves the UX.

**Signal to watch during dogfood:**
- Which previews you actually open repeatedly.
- Whether tap targets feel right at widget dimensions.
- What data you wish was glanceable without opening the app — a
  primary motivation for building this app at all.

**Migration path:** TBD. Open questions include data sharing
(content provider? shared file? re-query SQLite on widget refresh?),
update cadence, tap-to-log routing back into the app, and how many
widget sizes/templates to ship.

### Sharing / permissions model — M2 family-mode

**Trigger:** When multi-user / family-mode design begins (M2+).

**Today:** Single-user, local-first. No sharing primitive needed in M1.

**Why TilesApp inherits the easy version:** every item is a row in `items` with a uniform
shape. One permission primitive (e.g. `owner_user_id` + `visibility` enum, or generic
`item_acl(item_id, user_id, role)` table) applies to every type uniformly — chore, habit,
event, list, note, tag. Competitors fail because they bolted sharing onto type-specific
schemas (calendar perms, list perms, chore perms — 6 bespoke surfaces, none compose).

**Aggregate competitor failure modes (from M1 competitive research):**
- All-or-nothing sharing (Cozi, Skylight, Hearth, Keep, Apple Reminders, Things)
- Anyone-can-delete-anything (no audit, no role separation)
- Co-parent / in-laws / babysitter use cases unsupported
- Per-item privacy in a shared list (parent's medical in family list) impossible

**Structural advantages TilesApp gets free:**
- Audit trail from `action_logs.actor_user_id` — event-sourced, NS-4. Competitors can't
  bolt this on.
- Uniform ACL applies across behaviors (NS-1 reusable).
- Visibility default at creation, override per item.
- View-only role solves babysitter / in-laws / co-parents use case in one model.

**Open questions for M2 design:**
- Visibility model: enum (private/shared-r/shared-w/public) vs. ACL table?
- Default for items created inside shared list — private or shared?
- Per-field visibility (e.g. notes private, count shared)? Probably no — over-design.
- View-only on lists vs items — granularity TBD.
- Per-tag permissions — grant access by tag rather than item-by-item?

**Not in M1.** Just don't ship anything in M1 that would close off these design moves.

### Notification quiet hours

**Trigger:** M2 (dogfooding). Phase 1 may not need them.

**Today:** `alertable` config has `quiet_start` / `quiet_end`
placeholders.

---

## Edge cases to watch

### Race on push→pop transitions

**Trigger:** If the symptom recurs — grab the actual stack trace.

**Symptom:** During M1-S4.5 testing, a one-time error appeared after
navigating ManageNFCTags → "+ New" → RegisterTag → back. Did not
reproduce.

**Suspected cause:** A pending DB fetch in ManageNFCTags resolving on
a stale closure during the unmount/remount cycle. The `cancelled` flag
in the `useEffect` should prevent state updates, so the visible error is
unexpected.

### Expo `intentFilters` shorthand for non-`android.intent.*` actions

**Trigger:** When Expo SDK ships a fix, or when a second non-standard
intent filter is needed (extend the plugin, don't fight `intentFilters`).

**Symptom:** Setting `{action: "android.nfc.action.TAG_DISCOVERED"}`
in `app.json` produces a registered action of
`android.intent.action.android.nfc.action.TAG_DISCOVERED` (verified via
`adb shell dumpsys package <pkg>`) — Expo prepends the
`android.intent.action.` prefix unconditionally.

**Workaround in tree:** custom config plugin
`plugins/withNfcIntentFilter.js` writes the manifest XML directly.

### Scan-while-RegisterTag conflict prompt doesn't re-fire on identical re-scan

**Trigger:** Will be fixed with the multi-binding redesign (form shape
changes anyway).

**Symptom:** If user cancels the "Tag already registered" prompt and
immediately re-scans the same tag, RegisterTag's `prefilledUid`
`useEffect` skips (string equality on prop). Workaround today: scan a
different tag, or back out and re-enter Manage NFC.

### Post-EAS-build APK install can wipe user data

**Trigger:** Worth a one-time dialog before EAS-build install, or accept
the risk and document.

**Symptom:** Same package name should default Android to "Update"
(preserves SQLite); occasionally Android offers "Install" (wipes data).
No in-app warning today.

---

## Tunables

### 5s same-UID scan dedup window

**Setting:** `SCAN_DEDUP_WINDOW_MS` in `App.tsx`. Currently 5000ms with
confirm-on-conflict (per M1-S6 user spec, "we can watch in testing").

**Trigger:** Reassess after a week of dogfooding. Too short = nuisance
prompts on slow re-taps; too long = duplicate-log risk feels real.
