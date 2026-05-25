# UI Map

At-a-glance view of the screens in the app and how the user gets between them.

> **Maintenance contract:** when a sprint adds a screen or a new navigation edge between existing screens, update the diagram and the screen inventory in the same commit. The skill `wrap-sprint` should flag drift.

## Granularity rule

A **node is a "screen"** if it's pushed onto the navigation stack or rendered as a fullscreen modal — anything that occupies the full viewport and that hardware-back closes.

Out of scope (don't add as nodes): drawer, header ⋯ context menu, FAB itself, alert dialogs, bottom sheets, in-screen tabs/sub-views, transient toasts. These are *interaction surfaces*, not destinations. They appear in the diagram only as edge labels ("via FAB", "via drawer") when they're how a screen is reached.

## Diagram

```mermaid
flowchart TD
    Boot([Loading / Error])
    Landing[Landing<br/><i>root · 6-tile module-rail</i>]
    ModulePlaceholder[Module Placeholder<br/><i>Pinned/Calendar/Inbox/Notes/Lists stub</i>]
    CreateItem[Create Item]
    EditItem[Edit Item]
    RegisterTag[Register NFC Tag]
    GlobalSettings[Global Settings]
    ManageNFCTags[Manage NFC Tags]
    ManageTags[Manage Tags]
    ManagePriority[Manage Priority]
    ManageStatus[Manage Status]
    ListDetail[List Detail]
    ItemDetail[Item Detail]
    ItemHistory[Item History<br/><i>per-item action_logs feed</i>]
    WidgetStub[Practice Widget<br/><i>F5 stub</i>]

    %% Planned
    GoalEditor["Goal Editor<br/><i>(planned S7)</i>"]:::planned
    ExportData["Export Data<br/><i>(planned S9)</i>"]:::planned

    Boot -->|DB ready| Landing

    Landing -->|FAB → 8-picker sheet| CreateItem
    Landing -->|Today tile row tap right| Landing
    Landing -->|Today tile row tap left| ItemDetail
    Landing -->|Lists tile row tap| ListDetail
    Landing -->|long-press tile row| EditItem
    Landing -->|drawer module tap| ModulePlaceholder
    Landing -->|drawer footer ⚙| GlobalSettings
    GlobalSettings -->|Dev: Practice Widget| WidgetStub
    ModulePlaceholder -->|☰ drawer| Landing

    GlobalSettings -->|Manage NFC tags| ManageNFCTags
    GlobalSettings -->|Tags row| ManageTags
    GlobalSettings -->|Priority row| ManagePriority
    GlobalSettings -->|Status row| ManageStatus

    ManageNFCTags -->|Add tag| RegisterTag
    ManageNFCTags -->|Edit tag<br/>prefilledUid| RegisterTag

    ListDetail -->|tap sub-list| ListDetail
    ListDetail -->|tap item| ItemDetail
    ListDetail -->|⋯: Edit properties| EditItem
    ListDetail -->|long-press: Edit| EditItem

    ItemDetail -->|⋯: Edit| EditItem
    ItemDetail -->|⋯: View history| ItemHistory
    ItemDetail -->|open list link| ListDetail

    %% Planned edges (dashed)
    ItemDetail -.->|edit / add goal| GoalEditor
    GlobalSettings -.->|Export data| ExportData

    classDef planned stroke-dasharray: 5 5,fill:#fff4d6,stroke:#c89000,color:#704a00
```

**Reading the diagram:**
- **Solid arrows** = navigation that exists today.
- **Dashed arrows + dashed boxes** = planned per the M1 milestone plan in CLAUDE.md.
- Labels on edges describe the trigger (FAB tap, drawer item, row tap, etc.).
- Hardware back (Android) pops the stack on every non-root screen — not drawn to keep the diagram readable.

## Screens

### Current

**Landing** — the always-present root (M1-S6.12; replaces Dashboard.tsx). Renders 6 widget tiles in a vertical module-rail per `src/lib/landingTiles.ts` × `src/lib/moduleNav.ts`: **Pinned · Today · Calendar · Inbox · Notes · Lists**. Today tile loads up to 8 active items via `ItemRow` — right-half tap = tap-to-log (preserves Dashboard's core capability per dec-0024 M1-S6.12-prep locked answer #1); left-half tap → ItemDetail; long-press → QuickActionSheet. Lists tile loads `items` with `list` behavior — tap row → ListDetail. Other 4 tiles show placeholder bodies (real previews land S6.15+). Header: ☰ → drawer open; title "Home" + date subtitle. FAB → PickerSheet (mounted at App.tsx root per locked answer #5). NFC scans and live-NFC cold-start funnel into `App.runScan` regardless of active screen.

**Module Placeholder** — empty-state screen "Module coming in S6.15+" reused for Pinned / Calendar / Inbox / Notes / Lists per dec-0024 M1-S6.12-prep locked answer #2. Header: ☰ opens drawer; ✕ closes back to Landing. Today drawer-tap bypasses placeholder (resets to Landing per locked answer #1 — Today content lives on the Today tile).

**Create Item** — entry-routed creation screen. FAB **+ New** opens an **8-entry picker** (BottomSheet, v2 layout — `src/components/picker/PickerSheet.tsx`; M1-S6.11 Xa per [dec-0009](decisions/0009-new-picker-bottom-sheet.md) + [dec-0017](decisions/0017-user-facing-creation-taxonomy.md)). Tap a card → push `create-item` route with `entryId` (+ optional pre-filled name from picker input). Each entry mounts its own form layout (Xa form-row primitives in `src/components/forms/*`) and seeds the new item's `behaviors[]` from `src/lib/pickerPresets.ts`. Picker footer carries a de-emphasized **Register NFC tag →** link to the existing RegisterTag flow.

| Picker entry | User mental model | Form-time composition extensions | Notes |
|---|---|---|---|
| **Note** | "Write something down." | + reminder (= `alertable`); + log-form (= `per-log-fields`, rare) | Title + body only by default |
| **To-Do** | "Do this once, mark done." | + deadline (= `scheduled`); + reminder; + checklist (`pd-checklist`); + count target (`pd-count_target`); + tap-to-count (`countable`) | Default = `completable` only |
| **Calendar Event** | "On a specific date/time." | + mark-attended (= `completable`); + recurring (`scheduled.recurrence` sub-form toggle); + count target | Default = `scheduled` (single) + `alertable` |
| **List** | "Group several items." | + schedule (= list-as-routine, e.g. Friday-logoff bundle) | Container; tap = navigate |
| **Reminder** | "Be reminded of something." | UX route — creates Note + `alertable` by default; voice-intent routing to To-Do / Event / Routine = M2+ | Always lives as child of host item |
| **Routine** | "Do this on a schedule, don't miss." | + count daily reps (`countable`); recurrence config inline | `scheduled + completable` (schedule presence = differentiator vs Tracker/Habit) |
| **Tracker** | "Record what happened." | + count surface (`countable`); + periodic reset (`scheduled.recurrence`); + per-event fields (severity, dose, mood, etc.) | Sets `pd-intent=tracker` |
| **Habit** | "Change my future behavior — streaks, accountability." | + tap-to-count (`countable`); + daily/weekly window (`scheduled.recurrence`); + count target (`pd-count_target`) | Sets `pd-intent=habit` (user-picked) |

**Composition-only (NOT picker entries):** Checklist = `pd-checklist` property on a To-Do, OR formal nested To-Dos under a List. Never own picker entry per dec-0017 lock #8.

Form also collects: name + optional Priority / Status / Tags assignments at create time (per [decision 0004](decisions/0004-label-surfaces.md), NS-8). Returns to dashboard on save or cancel.

**Tap-to-log mechanic (post-create).** Once an item exists, tap-to-log fires based on **gesture-context** (right-half tap, NFC scan, log button) — NOT a behavior flag (`loggable` dropped per dec-0017 lock #5). Gesture handler composite predicate: "tile tap = arm-to-log iff item has any tap-dispatch behavior (`completable` / `countable` / `per-log-fields`) AND lacks `list` behavior" (per [dec-0014 Amendment 2026-05-15](decisions/0014-item-property-storage-architecture.md)).

**Edit Item** — Layer-2 edit surface for any item: rename, Tags / Priority / Status assignments, lists membership. Reached from three places: (1) ItemDetail's ⋯ menu "Edit item", (2) ListDetail's ⋯ menu "Edit properties", (3) the long-press QuickActionSheet on any row's "Edit" button. Save commits diffs; Cancel discards. Shape will eventually fold into ItemDetail when per-behavior fragments arrive — see [decision 0006](decisions/0006-detail-edit-architecture.md).

**Register NFC Tag** — bind an NFC UID to an existing item. Reachable from three places: (1) Manage NFC Tags "Add", (2) Manage NFC Tags "Edit" (with prefilled UID), (3) the alert dialog that appears when an unbound or orphan tag is scanned. Has a `prefilledUid` parameter so a scan can pre-populate the input.

**Global Settings** — fullscreen settings surface. Outgoing nav: Manage NFC Tags, Manage Tags, Manage Priority, Manage Status. Future: Export Data — TBD per M1-S9.

**Manage NFC Tags** — list of all registered tags with their bound items. Add and Edit both push Register NFC Tag.

**Manage Tags / Manage Priority / Manage Status** — three user-facing destinations sharing one parameterized `ManageLabels.tsx` screen (scoped by label_type name). Each lets the user create / rename / recolor / delete values under its type. Per [decision 0001](decisions/0001-labels-are-developer-concept.md) the word "label" never appears in the UI — these are three distinct features in the user mental model, one labels system in code.

**List Detail** — opens a list item. Shows its membership and supports drill-down into sub-lists or items. Read-only label chips below the title; ⋯ context menu has "Edit properties" → EditItem and "Remove items". Recursive (a list can contain a list). When the list has a `scheduled.deadline`, member rendering follows the propagation mode set on `behavior_config.list` (story 9 = soft due hint inherited per-member; story 24 = header-only display) — mode-call still open, see [synthesis-paired §Two propagation modes](sessions/conversation-type-behavior-from-stories/synthesis-paired.md). Members tagged Scope=`internal` (per [dec-0016](decisions/0016-item-lineage-architecture.md) labels-as-filter mechanism) are hidden from other surfaces (dashboard / search / sorted views) but visible here; List Detail offers a "show child items" / expandable toggle to surface them.

**Practice Widget** — S6.10 F5 stub. GlobalSettings → Dev section → "Practice widget" row (relocated from drawer in S6.12 per dec-0024 M1-S6.12-prep locked answer #3). Validates the `uiSettingsResolver` per-(item × surface) chain on a real dogfood seed (Practice Organizer list per [migration_016](../../migrations/sqlite/migration_016_seed_practice_organizer.sql)). Read-only: lists members with `accent_color` per-(member × widget) override applied as a colored bar, filters completed items if `hide_completed_on_surface` is set on (list × widget). NO tap-to-log, NO checklist UI, NO completable_within_list semantics — render-only data validation. Tap-to-act behavior lands S7+ when widget rendering becomes a real surface. Source: `src/screens/WidgetStubScreen.tsx`; settings model: [dec-0020](decisions/0020-ui-object-storage.md).

**Item Detail** — opens a single non-list item. Read-only label chips grouped by type (Tags / Priority / Status) plus the lists this item belongs to. ⋯ context menu has "Edit item" → EditItem. Body = composition of per-behavior reporting modules, stacked when item has multiple behaviors:

| Module | Renders for items w/ |
|---|---|
| `history` | any item with `action_logs` entries (timeline of events; `loggable` behavior dropped per dec-0017 lock #5 — tap-to-log is pass-through dispatch, history renders whenever events exist) |
| `calendar` | `scheduled` (recurrence grid / upcoming slots). For `list + scheduled.recurrence` items, also renders virtual future occurrences on the date spine (no row written) until a user gesture writes occurrence-bound data, which lazy-materializes them as real `kind='occurrence'` rows (per [ADR 0019](decisions/0019-occurrence-as-item.md) + [dec-0016](decisions/0016-item-lineage-architecture.md) amendment 2026-05-14). |
| `goal-report` | `date-bounded` and/or `count-bounded` (progress vs target) |
| `task-progress` | `list` w/ `completable` children (X / Y done) |
| `checklist` | items w/ a `pd-checklist` property row (per [decision 0014](decisions/0014-item-property-storage-architecture.md)). Renders the bullets array w/ check / add / reorder / nest. Distinct from `task-progress` — checklist is content on the item, not child item rows. |

Modules wire up across later sessions; the composition contract is fixed.

**Item History** — full-screen chronological feed of `action_logs` scoped to one item (M1-S7.5 ship). Reached from ItemDetail ⋯ menu "🕰️ View history" (only entry; no widget surface). Renders rows w/ color-coded left bullets (teal=tap log, amber=field edit, plum=lifecycle, slate=internal lifecycle). Filter chip strip: All / Logs / Edits / Lifecycle w/ per-bucket counts. Tap row → JSON detail modal. "Show internals" toggle (off by default) reveals `behavior_config_regen` + `set_template` lifecycle rows. Pagination: cap 200 + "Load older" footer button (descending by `actioned_at`). Reuses formatter shape from GlobalSettings → Activity Log (commit `d4d137b`). Scope = own item only; ancestor/descendant cascade deferred to M2 dogfood. Source: `src/screens/ItemHistory.tsx`; DAO: `actionLogsDao.listByItem`. Debug-flavored; the end-user-friendly Past Logs / History Strip tile (per `docs/design/handoff-drafts/02-item-detail-tiles.md`) is a separate follow-up.

### Planned (M1)

**Capture-surfaces** *(S6.12 Xb Scheduling / S6.13 Xc Quantity-Intent)* — per [dec-0024](decisions/0024-capture-surfaces-sequencing.md) Shape F. **Xa (S6.11) SHIPPED 2026-05-18** — 8-entry picker (BottomSheet, v2 per dec-0009), 5 form-row primitives + form chrome, CreateItem refactored to mount per-entry layouts. Xb fills CreateItem with scheduling forms (recurrence / slot / single-event datetime / deadline / threshold_hours) — wires Xa's stub rich-row state to DB. Xc fills CreateItem + tap-time bottom-sheet with quantity / intent / custom-field-def UI per [dec-0025](decisions/0025-custom-field-storage.md). No new screen nodes — all rendered inside the existing CreateItem node; the 8-picker is a BottomSheet (interaction surface, not node) per granularity rule.

### Xb scheduling forms (M1-S6.13, 2026-05-19)

- **`SlotEditorSheet`** (bottom-sheet) — Routine slot picker. Bucket chips (Morning / Afternoon / Evening / Night) seed HH:MM; ±5min nudges refine; Save-as-Anytime escape per Anytime C lock. Persists `Slot` discriminated union row.
- **`DateTimePickerSheet`** (native modal) — Wrapper for `@react-native-community/datetimepicker`. Calendar Event start/end, Reminder When, To-Do Deadline open via this. Android shows native date-then-time flow in datetime mode.
- **`WeeklySubPicker`** (inline-reveal) — Sub-card under top-level Weekly chip. Preset row (Every / Weekdays / Weekends) writes through to per-day chip state. Round-chip multi-select for 7-day pattern.
- **`MonthlySubPicker`** (inline-reveal) — Sub-card under top-level Monthly chip. Segmented control toggles DoM grid (1-31 + last-day) vs DoW ord+weekday selectors.
- **`CustomRecurrenceScreen`** (full-screen route) — Custom… chip pushes this screen (route added in `App.tsx`). Header + preview band + interval stepper + period segmented + sub-picker reuse + Ends Never/On date/After N. Returns RuleObj[] via onSave.
- **`CreateItem` Routine entry** — replaces Xa stub radios with Display A multi-slot list + top-level recurrence chip row. Writes `pd-recurrence` value_json = RuleObj[] built via `recurrenceBuild` helper.
- **`CreateItem` Event/Reminder/To-Do entries** — replace Xa stub `Alert.alert(...)` with `DateTimeRow` + DateTimePickerSheet. Reminder + To-Do also offer quick-pick chips resolving via `quickPickResolve` at tap time.

### S7 Goals (M1-S7, 2026-05-20)

- **`GoalEditorSheet`** (`src/components/forms/GoalEditorSheet.tsx`, bottom-sheet) — create/edit/archive a goal. Rows: Target NumRow / Period RadioRow (Daily/Weekly/Monthly) / Direction RadioRow (Higher/Lower) / MoreOptions disclosure → Starts+Ends DateTimeRow (stub picker per dec-0024 key_lock #3) / Excused-mode RadioRow / Name TextRow. Save fires `goalsDao.createGoal` or `goalsDao.updateGoal`; Archive (edit mode w/ id present) fires `goalsDao.archiveGoal`. All three DAO calls write one lifecycle event via `writePath.recordAction` + mutate `goals` cache inside one tx (Pattern B per dec-0013 §Q1 lock 2026-05-20).
- **`GoalProgressChip`** (`src/components/item/GoalProgressChip.tsx`) — Item Detail header band, between NavShell chrome + ScrollView body. Pure-render: "X / Y" big number + percent + progress bar + period badge. Hidden when item has no active goal.
- **`GoalsTile`** (`src/components/item/GoalsTile.tsx`) — Item Detail body tile, mounted after behavior chips. Pure-render: tile header (count badge + "See full breakdown ›") + title + range subline + 3-stat grid (streak / attendance 30d / last met). Tap → `GoalsBreakdown` route w/ `(item_id, goal_id?)`. Empty state when item has no goal: "No goal yet. Add one in Edit."
- **`GoalsBreakdown`** (`src/screens/GoalsBreakdown.tsx`, full-screen route) — opened from GoalsTile tap. Route registered in `App.tsx` as `{ kind: 'goals-breakdown', itemId, goalId? }`. Renders per-goal segmented control (if >1 goal) + streak hero block + 2-stat grid (attendance% + target/period) + GoalsCalendar for current month.
- **`GoalsCalendar`** (`src/components/item/GoalsCalendar.tsx`) — Mon-Sun grid w/ leading/trailing nulls. Per-day 4-state indicator: met (filled teal) / missed (filled slate-soft) / wont_do (× danger) / excused (– faint) / future / pre-goal (day number, faint).
- **`EditItem` Goals section** — always-visible "GOALS" section above LISTS in advanced. Lists existing goals (Pressable per row → open editor in edit mode); "Add goal" CTA → opens editor in create mode. Edit mode passes `onArchive` → archiveGoal.
- **`QuickActionSheet` skip extension** — props gain `onWontDo?` + `onExcused?` + `excusedAvailable?`. When callbacks provided, conditional Won't-do (×) + Excused (–) ActionButtons render between Edit + Archive. v0: callers don't wire yet — occurrence-id materialize-on-demand for skip writes pending follow-up (backlog: `quickaction_skip_materialize_on_demand`).
- **Landing "What's behind"** — new section above tile rail, conditional on `overdueItems.length > 0`. Renders `ItemRow`s for items where `goalsOverdue.compute(item)=true`. Same tap/long-press wiring as Today tile rows.

### Xc capture surfaces (M1-S6.14, 2026-05-20)

- **`LogFieldsBuilder`** (full-screen route or bottom sheet per `mode`) — full-screen `mode='edit'` route from EditItem advanced (per-log-fields items); bottom-sheet `mode='pre-create'` mounted inside CreateItem T/H entries per R3 (dec-0025). Lists existing custom fields w/ remove + reorder; "+ Add field" CTA opens AddFieldSheet.
- **`AddFieldSheet`** (bottom-sheet) — type-picker grid. 5 types: scale, number, text, multi-tag, yes-no (date deferred; single-tag merged into multi-tag per dec-0025 Amendment 2026-05-19).
- **`FieldDetailSheet`** (bottom-sheet) — per-type config: name + required + type-specific params (scale=min/max, number=unit, multi-tag=options csv).
- **`PerLogFieldsSheet`** *(retired M1-S7.8, see dec-0026 Amendment 2026-05-25)* — was bottom-sheet post-tap capture. Body lifted into shared `LogCaptureRenderer`; dispatch is now hybrid per surface (see Creation entries section below).
- **`CreateItem` Tracker/Habit entries** — gain count_target NumRow + checklist TextAreaRow + tracker_cadences CommaListRow + "Build log template" CTA (opens LogFieldsBuilder as internal bottom sheet w/ pendingCustomFields prop). Save handler runs ONE atomic transaction: createItem → per-pd createScoped loop → recordAction (skipTx) → applyAssignmentToggle (skipTx) per R3.
- **`EditItem` advanced section** — surfaces when item carries `per-log-fields` (intent 2-radio flip + tracker_cadences CommaListRow + "Build log template" CTA) OR `alertable` (threshold_hours NumRow). Writes pd-intent / pd-late_threshold_min / pd-tracker_cadences via recordAction.
- **`ActivityLog`** (full-screen route, debug) — read-only FlatList of recent 100 `action_logs` rows JOINed with items.name + property_defs.name. Reached via GlobalSettings → Dev → "Activity log". Verifies event-sourced writes (CR4) landed. Smoke-found gap from S6.14 phone smoke (per-log-fields capture had no UI surface to confirm writes).

**Goal Editor** *(M1-S7 SHIPPED 2026-05-20)* — add / edit / archive a goal on an item. Bottom-sheet (`GoalEditorSheet`), NOT a full-screen route — entered from EditItem advanced "GOALS" section "Add goal" CTA or by tapping an existing goal row. Goals tile on Item Detail leads to `GoalsBreakdown` full-screen route for per-goal history. See S7 Goals section above for the full component set.

**Export Data** *(M1-S9)* — fullscreen surface (likely under Global Settings) that emits a JSON snapshot of the database. One-shot action; probably no further nav.

### Creation entries — dec-0026 (M1-S7.8, 2026-05-25)

Per [dec-0026](decisions/0026-text-entry-pattern.md) + Amendment 2026-05-25 the text-entry stack is full-screen-canonical with inline edit-in-place for row-level mutation.

- **`CreateItemScreen`** (`src/screens/CreateItemScreen.tsx`, full-screen route, slots `create-item` + `edit-item`) — single component, two modes (`new` / `edit`), per-entry field-config map. Header shape: Cancel · hue-chip + title · Save (hue-tinted on dirty). Phase 2 of S7.8 wraps the existing `CreateItem` / `EditItem` bodies; later phases swap internals to `fieldConfigFor`-driven render. Edit mode mounts `EditItem` w/ updated `FormHeader` (item name + hue chip + dirty Save). All 8 picker variants push this same screen.
- **`LogCaptureScreen`** (`src/screens/LogCaptureScreen.tsx`, full-screen route, slot `log-capture`) — non-detail surfaces (Dashboard / Calendar / NFC / quick-action / ListDetail) tap-to-log on a per-log-fields item pushes this. Header `Log {item}` + hue=slate + Save label "Log". Body = shared `LogCaptureRenderer`.
- **`InlineLogCapture`** (`src/components/forms/InlineLogCapture.tsx`) — ItemDetail tap-to-log mounts this expand-under-row component instead of pushing a route. Per Amendment 2026-05-25 hybrid entry: ItemDetail surface owns its own `promptForFields` override that bypasses parent App's resolver.
- **`LogCaptureRenderer` + `useLogCaptureValues`** (`src/components/forms/LogCaptureRenderer.tsx`) — shared field-stack body extracted from the retired `PerLogFieldsSheet`. Hook owns value state + canSubmit + buildRows; renderer is stateless. Consumed by `LogCaptureScreen`, `InlineLogCapture`, and `LogDetailSheet` edit-mode.
- **`InlineEditRow`** (`src/components/forms/InlineEditRow.tsx`) — drop-in edit-in-place primitive. Row gets 1.5px hue ring + hue caret when editing. Owner wires trigger gesture (default = long-press). Used by ItemDetail rename; reusable for checklist row edit when that surface lands.
- **`LogDetailSheet` Edit** — was stub ("Coming soon"). M1-S7.8 graduates to log-row edit *inline-in-sheet* (NOT a route push). Editable: per-log-fields values via `LogCaptureRenderer` w/ real pd configs (loaded via `resolveLogFields`) + `actioned_at` via `EDRowField` → `DateTimePickerSheet`. Save writes a new `recordAction` at edited `actioned_at`; item_properties UPSERT reflects latest. `occurrence_id` "supersede" semantics for edits deferred — needs ADR clarification before any schema-level linking.
- **Hybrid `promptForFields` resolver** — App.tsx's parent callback now pushes the `log-capture` route. ItemDetail injects its own override (`itemDetailPromptForFields`) that sets local state + mounts `InlineLogCapture`. Other surfaces (Landing / ListDetail / NFC scan) continue to use App's parent, getting the full-screen route.
- **`CommaListRow` retired from Create + Edit** — replaced by native `ChecklistField` (To-do) + `TrackerCadenceField` (Habit + Tracker). Still alive for `FieldDetailSheet:97` tag-options pending future redesign.

### Planned (M2 / deferred)

Not drawn yet — when a sprint promotes one of these to "next," add it to the diagram with a dashed edge.

- **Manage Views** — saved smart-list editor (`views` table). Likely a "Views" drawer module.
- **Manage NFC Bindings** — only relevant if the multi-binding redesign in [docs/backlog.md](backlog.md) is pulled off the shelf.
- **Per-behavior detail variants** — Item Detail's body changes shape per behavior (heatmap for trackers, countdown for scheduled, child-status grid for lists w/ completable children). Same screen node, different render fragment — not a new node. (Prior wording said "checklists" for the child-status grid — that referred to the deprecated `checklist` behavior. Checklist is now a property surface, in the Modules table above.)

## System entry points (no nav surface)

These don't originate from a UI tap but they *cause* navigation. Worth knowing because they break the "user clicked something" mental model.

**NFC scan (foreground)** — funnels through `App.runScan`. Outcomes:
- *logged* — refreshes the dashboard, no nav.
- *unbound* / *orphan* — alert dialog → user can confirm → push **Register NFC Tag** with prefilled UID.
- *archived* / *no-behavior* — alert dialog only, no nav.
- *while Register NFC Tag is already open* — replaces the route's `prefilledUid` in place. No push.

**NFC cold-start** — app was launched by tapping a tag while closed. After DB init completes, the launch tag is fed into the same `runScan` path above. May land the user on Register NFC Tag if the tag is unbound.

**Hardware back (Android)** — pops the navigation stack. If a modal (drawer, picker, context menu) is open, that closes first; the stack only pops once nothing else is dismissible. At the root (Landing with empty stack tail) it falls through to the OS exit.

---

*Update when a sprint lands a new screen or a new navigation edge. Mermaid block renders in GitHub and most Markdown previewers (VS Code: install "Markdown Preview Mermaid Support").*
