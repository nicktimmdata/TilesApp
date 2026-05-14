# Design Handoff Draft — Build-a-Tracker (Custom Field Builder)

**Status:** Draft for commissioning Claude Design pass.
**Source convo:** `docs/sessions/conversation-claude-design-executions/running.md`
**Coverage:** ~8 user stories direct (migraine S10, modules S25, per-log fields S26, follow-up S27, child stats S28, ingredient S12, par-list S13, project S23). Indirect: any item user wants to capture richer data on.
**Stability:** schema LOCKED — `dec-0014` (property_defs + item_properties), `dec-0017` (8-behavior catalog incl. `per-log-fields`).

---

## What we're commissioning

A design for the **"Log Template" builder** — the surface a user uses when creating or editing a tracker item to define what gets captured each time they log it. Plus the **"Add custom field"** entry point from existing items' options dropdown.

End-state target: user can build their own Migraine tracker from scratch — name it, add `severity` (1-10 scale), `triggers` (multi-tag), `rescue med` (text), `aura` (yes/no scoped to this tracker only) — and have it Just Work on the next tap-to-log.

## User mental model (locked framing — 2026-05-14)

**The user never sees the word "cardinality."** Two distinct buckets, two distinct surfaces:

- **Log template fields** = "what gets captured each time you log this." Builder UI. Examples: severity, dose, mood, quantity. (Schema: `cardinality=per_event`.)
- **Item settings fields** = "properties of this item itself, set once." Live on EditItem form, auto-rendered from behavior schema. Examples: par_level (ingredient), unit (lb/kg), allow-early-completion toggle. (Schema: `cardinality=per_item`.) *NOT in this builder.*

**Per custom field, user tags reuse scope:**
- `global` → field is discoverable in any tracker's builder ("severity" reusable across migraine + headache).
- `this-tracker-only` → field is scoped to the origin item. Use case: "aura" — migraine-specific, don't pollute global picker.

## Entry points

1. **New tracker create flow.** User picks "Tracker" preset → Create form → optional "Build log template" step → builder opens. Skippable; can come back later.
2. **Existing item options dropdown.** Item Detail → ⋯ → "Add custom field" → opens same builder, item already populated.
3. **Module install (M2+, out of scope here).** Pre-shipped modules (Migraine, Bird Sightings, Mood) seed the log template; user can edit/extend after install.

## Surface contents

### Builder screen

- Item name (read-only or editable depending on entry point).
- List of current fields, in order. Each row shows:
  - Field name
  - Type chip (Number, Scale, Text, Date, Tag, Multi-tag, Yes/No)
  - Reuse-scope chip (Global / This-tracker-only)
  - Drag handle (reorder)
  - Edit / Remove affordances
- "Add field" CTA at bottom (or top — design call).
- Save / Cancel.

### Add-field flow

- **Pre-shipped picker.** A searchable list of global property_defs already in the system. Example seeds: `severity (1-10)`, `dose (number + unit)`, `notes (text)`, `quantity (number)`, `mood (1-5)`, `duration (minutes)`, `taken with food (yes/no)`. User picks one → it's added; done.
- **"Create new field"** at bottom of picker → opens field-detail subform:
  - Name (text)
  - Type (radio or chip select; see field types below)
  - Type-specific config (range for scale, options list for tag, allowed-values for enum, unit for number)
  - Default value (optional, type-aware)
  - Required at log time? (yes/no toggle)
  - **Reuse scope:** Global / This-tracker-only (radio). Hint copy explaining each.
  - Save → field added to item.

### Field types (v1 catalog — open to refinement during design pass)

| Type | Storage | Example | UI at log time |
|---|---|---|---|
| Number | `value_num` | Dose: 200 (mg) | Numeric input + unit display |
| Scale | `value_num` (clamped) | Severity: 7/10 | Slider or 1-10 chip row |
| Text | `value_text` | Notes: "couldn't sleep" | Single-line input |
| Date | `value_date` | Onset: 2026-05-14 09:15 | Date/time picker |
| Tag (single) | `value_text` (enum-validated) | Trigger: "wine" | Chip select |
| Multi-tag | `value_json` (json_array) | Triggers: ["wine", "stress"] | Multi-chip select |
| Yes/No | `value_num` (0/1) | Aura: yes | Toggle / two-chip |

(All map cleanly onto existing `property_defs.type` enum + the typed `value_*` columns in `item_properties` and `action_logs` per dec-0014.)

### Log-time form rendering (out of scope to design here, but flag for design agent's awareness)

After fields are defined, the next time user arms+taps this item, an inline expanded form appears with these fields in the order set. Currently every tap auto-emits `pd-tap` whether or not user fills custom fields — fields are optional unless flagged required.

## Locked architecture this design can rely on

- **Schema (dec-0014):** `property_defs(id, name, type, cardinality, validation, allowed_values)` + `item_properties(item_id, property_def_id, value_text, value_num, value_date, value_json)`. Per-event values live in `action_logs` rows tagged with the `property_def_id`.
- **Auto-tap row:** every log writes `pd-tap` (value_num=1) even if user fills no custom fields. Count of logs = `COUNT(*) WHERE property_def_id='pd-tap'`.
- **Behavior contract:** `per-log-fields` behavior is the trigger that says "this item collects log-time fields." Item must have this behavior; if it doesn't, builder won't surface as available.
- **Reuse-scope flag** = new column to be added: `property_defs.scope` (enum: `global` | `item_scoped`) + `property_defs.origin_item_id` (FK, nullable, set when scope=item_scoped). Design agent should NOT need to model this — just accept it as available.
- **Tokens, dense rows, Direction C nav** — see `docs/design/README.md`. Use `src/theme/tokens.ts` colors/type/spacing.

## Open Qs for design agent (small — fold into design pass)

1. **Pre-shipped picker default catalog:** what's the seeded list? Above table is a start; design agent should propose the 10-15 most-likely-reused fields.
2. **Reuse-scope visual:** chip color? icon? short label? Lean: small chip ("Global" pill vs "Just this tracker" pill) on each field row.
3. **Drag-to-reorder vs. up/down arrows.** Lean: drag handle on phone, but feels iffy in long lists — fallback?
4. **Editing a global field that's used elsewhere** — warn? clone-on-edit? lean: warn + offer "scope to just this tracker" as alternative to mutating shared field.
5. **Empty state** copy when no fields yet ("Decide what to capture each time you log this. Add a field to get started.")
6. **Required-at-log toggle** — visual on log-time form: red dot? "*" suffix? Disabled save until filled?

## Out of scope for this bundle

- Log-time form rendering itself (that's a separate bundle, downstream).
- Item-config (per_item) field surface on EditItem.
- Module install flow (M2+).
- Charting/history surface for captured field values (downstream).
- Migration UX when a user changes a field's type after logs exist.

## Deliverables expected

- HTML/CSS/JS prototype of:
  - Builder screen w/ 0, 1, 4 fields populated states.
  - Add-field picker (pre-shipped list + "create new" entry).
  - Field-detail subform w/ each field type's config visible.
  - Edit-field state (re-opening an existing field for change).
- Iteration notes / chat transcript per `docs/design/README.md` bundle convention.
- Token references from `tokens.js`.

## Stories to read for context (for design agent)

- `docs/user-stories.md` — "Migraine tracking and reporting" (S10), "Installing a tracker module" (S25), "Capturing details when I log" (S26), "Follow-up data on a logged event" (S27), "Child stats tracking" (S28).
