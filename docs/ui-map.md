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
    RegisterTag[Register NFC Tag]
    GlobalSettings[Global Settings]
    ManageTags[Manage NFC Tags]
    ListDetail[List Detail]
    ItemDetail[Item Detail]

    %% Planned
    ManageTags["Manage Tags<br/><i>(planned S6)</i>"]:::planned
    ManagePriority["Manage Priority<br/><i>(planned S6)</i>"]:::planned
    ManageStatus["Manage Status<br/><i>(planned S6)</i>"]:::planned
    GoalEditor["Goal Editor<br/><i>(planned S7)</i>"]:::planned
    ExportData["Export Data<br/><i>(planned S9)</i>"]:::planned

    Boot -->|DB ready| Dashboard

    Dashboard -->|FAB: + New| CreateItem
    Dashboard -->|tap list row| ListDetail
    Dashboard -->|tap item row| ItemDetail
    Dashboard -->|drawer footer| GlobalSettings

    GlobalSettings -->|Manage NFC tags| ManageTags

    ManageTags -->|Add tag| RegisterTag
    ManageTags -->|Edit tag<br/>prefilledUid| RegisterTag

    ListDetail -->|tap sub-list| ListDetail
    ListDetail -->|tap item| ItemDetail

    ItemDetail -->|open list link| ListDetail

    %% Planned edges (dashed)
    GlobalSettings -.->|Tags row| ManageTags
    GlobalSettings -.->|Priority row| ManagePriority
    GlobalSettings -.->|Status row| ManageStatus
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

**Create Item** — form for adding a new item: name, behaviors, optional notes. Pushed via the dashboard FAB. Returns to dashboard on save or cancel.

**Register NFC Tag** — bind an NFC UID to an existing item. Reachable from three places: (1) Manage NFC Tags "Add", (2) Manage NFC Tags "Edit" (with prefilled UID), (3) the alert dialog that appears when an unbound or orphan tag is scanned. Has a `prefilledUid` parameter so a scan can pre-populate the input.

**Global Settings** — fullscreen settings surface. Today its only outgoing nav is to Manage NFC Tags. Future: Export Data, label/view management may move here or sit as drawer modules — TBD per S6/S9.

**Manage NFC Tags** — list of all registered tags with their bound items. Add and Edit both push Register NFC Tag.

**List Detail** — opens a list item. Shows its membership and supports drill-down into sub-lists or items. Recursive (a list can contain a list).

**Item Detail** — opens a single non-list item. Shows behavior-driven content (TBD per the per-behavior render fragments noted in CONTEXT.md §4). Cross-links to any list the item appears in.

### Planned (M1)

**Manage Tags / Manage Priority / Manage Status** *(M1-S6, working proposal — see [decision 0001](decisions/0001-labels-are-developer-concept.md))* — three distinct user-facing destinations, each opened from a row in Global Settings. Each lets the user create/rename/recolor/delete values under that type (e.g., add a new priority value, rename "Low" to "Minor"). Under the hood (developer term) all three render the same parameterized `ManageLabels.tsx` scoped by `label_type_id` — but the user never sees the word "label." Surface placement is still pending the open decision in [M1-S6-prep](sessions/M1-S6-prep.md) question 2.

**Goal Editor** *(M1-S7)* — add / edit / archive a goal on an item. Probably opened from Item Detail rather than as a top-level destination, but full-screen so it counts as a node here.

**Export Data** *(M1-S9)* — fullscreen surface (likely under Global Settings) that emits a JSON snapshot of the database. One-shot action; probably no further nav.

### Planned (M2 / deferred)

Not drawn yet — when a sprint promotes one of these to "next," add it to the diagram with a dashed edge.

- **Manage Views** — saved smart-list editor (`views` table). Likely a "Views" drawer module.
- **Manage NFC Bindings** — only relevant if the multi-binding redesign in [docs/backlog.md](backlog.md) is pulled off the shelf.
- **Per-behavior detail variants** — Item Detail's body changes shape per behavior (heatmap for habits, countdown for scheduled, child-status grid for checklists). Same screen node, different render fragment — not a new node.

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
