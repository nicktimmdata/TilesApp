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
    Dashboard[Dashboard<br/><i>root</i>]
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

    %% Planned
    GoalEditor["Goal Editor<br/><i>(planned S7)</i>"]:::planned
    ExportData["Export Data<br/><i>(planned S9)</i>"]:::planned

    Boot -->|DB ready| Dashboard

    Dashboard -->|FAB: + New| CreateItem
    Dashboard -->|tap list row| ListDetail
    Dashboard -->|tap item row| ItemDetail
    Dashboard -->|long-press: Edit| EditItem
    Dashboard -->|drawer footer| GlobalSettings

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

    ItemDetail -->|⋯: Edit item| EditItem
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

**Dashboard** — the always-present root. Lists all items + lists. Entry point for creating new items and navigating into details. Drawer toggle in header (left), settings access via drawer footer, FAB for "+ New." NFC scans and dev sim-scan funnel through here when no other screen is active.

**Create Item** — form for adding a new item: name, behaviors, optional Priority / Status / Tags assignments at create time (per [decision 0004](decisions/0004-label-surfaces.md), NS-8). Pushed via the dashboard FAB. Returns to dashboard on save or cancel.

**Edit Item** — Layer-2 edit surface for any item: rename, Tags / Priority / Status assignments, lists membership. Reached from three places: (1) ItemDetail's ⋯ menu "Edit item", (2) ListDetail's ⋯ menu "Edit properties", (3) the long-press QuickActionSheet on any row's "Edit" button. Save commits diffs; Cancel discards. Shape will eventually fold into ItemDetail when per-behavior fragments arrive — see [decision 0006](decisions/0006-detail-edit-architecture.md).

**Register NFC Tag** — bind an NFC UID to an existing item. Reachable from three places: (1) Manage NFC Tags "Add", (2) Manage NFC Tags "Edit" (with prefilled UID), (3) the alert dialog that appears when an unbound or orphan tag is scanned. Has a `prefilledUid` parameter so a scan can pre-populate the input.

**Global Settings** — fullscreen settings surface. Outgoing nav: Manage NFC Tags, Manage Tags, Manage Priority, Manage Status. Future: Export Data — TBD per M1-S9.

**Manage NFC Tags** — list of all registered tags with their bound items. Add and Edit both push Register NFC Tag.

**Manage Tags / Manage Priority / Manage Status** — three user-facing destinations sharing one parameterized `ManageLabels.tsx` screen (scoped by label_type name). Each lets the user create / rename / recolor / delete values under its type. Per [decision 0001](decisions/0001-labels-are-developer-concept.md) the word "label" never appears in the UI — these are three distinct features in the user mental model, one labels system in code.

**List Detail** — opens a list item. Shows its membership and supports drill-down into sub-lists or items. Read-only label chips below the title; ⋯ context menu has "Edit properties" → EditItem and "Remove items". Recursive (a list can contain a list). When the list has a `scheduled.deadline`, member rendering follows the propagation mode set on `behavior_config.list` (story 9 = soft due hint inherited per-member; story 24 = header-only display) — mode-call still open, see [synthesis-paired §Two propagation modes](sessions/conversation-type-behavior-from-stories/synthesis-paired.md). Members tagged Scope=`internal` (per [dec-0016](decisions/0016-item-lineage-architecture.md) labels-as-filter mechanism) are hidden from other surfaces (dashboard / search / sorted views) but visible here; List Detail offers a "show child items" / expandable toggle to surface them.

**Item Detail** — opens a single non-list item. Read-only label chips grouped by type (Tags / Priority / Status) plus the lists this item belongs to. ⋯ context menu has "Edit item" → EditItem. Body = composition of per-behavior reporting modules, stacked when item has multiple behaviors:

| Module | Renders for items w/ |
|---|---|
| `history` | any item with `action_logs` entries (timeline of events; `loggable` behavior dropped per dec-0017 lock #5 — tap-to-log is pass-through dispatch, history renders whenever events exist) |
| `calendar` | `scheduled` (recurrence grid / upcoming slots). For `list + scheduled.recurrence` items, also renders virtual future occurrences on the date spine (no row written) until a user gesture writes occurrence-bound data, which lazy-materializes them as real `kind='occurrence'` rows (per [ADR 0019](decisions/0019-occurrence-as-item.md) + [dec-0016](decisions/0016-item-lineage-architecture.md) amendment 2026-05-14). |
| `goal-report` | `date-bounded` and/or `count-bounded` (progress vs target) |
| `task-progress` | `list` w/ `completable` children (X / Y done) |
| `checklist` | items w/ a `pd-checklist` property row (per [decision 0014](decisions/0014-item-property-storage-architecture.md)). Renders the bullets array w/ check / add / reorder / nest. Distinct from `task-progress` — checklist is content on the item, not child item rows. |

Modules wire up across later sessions; the composition contract is fixed.

### Planned (M1)

**Goal Editor** *(M1-S7)* — add / edit / archive a goal on an item. Probably opened from Item Detail rather than as a top-level destination, but full-screen so it counts as a node here.

**Export Data** *(M1-S9)* — fullscreen surface (likely under Global Settings) that emits a JSON snapshot of the database. One-shot action; probably no further nav.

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

**Hardware back (Android)** — pops the navigation stack. If a modal (drawer, context menu) is open, that closes first; the stack only pops once nothing else is dismissible. At the root (Dashboard with empty stack tail) it falls through to the OS exit.

**Dev "Simulate scan"** *(removeable)* — drawer DEV section emits fake UIDs into the same `runScan` funnel. Lets us exercise the unbound and orphan paths without a physical tag. Strip when live NFC is fully trusted.

---

*Update when a sprint lands a new screen or a new navigation edge. Mermaid block renders in GitHub and most Markdown previewers (VS Code: install "Markdown Preview Mermaid Support").*
