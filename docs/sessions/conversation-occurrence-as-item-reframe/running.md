# Conversation: occurrence-as-item-reframe

Started: 2026-05-13
Last resumed: 2026-05-14 (session 5)
Parent: docs/sessions/conversation-type-behavior-from-stories/running.md
Children: ../conversation-notes-as-behavior-debate/running.md (started 2026-05-16)

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `-handoff.md`) · `/pm-hold-this` (`## Held` buffer). Direct edits to `## State` / `## Parked` / `## Drafts` expected as conversation evolves.

---

## State

**Purpose.** Walk the per-occurrence-data primitive question — where does ALL per-occurrence exception data live (skip / time-shift / note / forward-edit / annotation / future free-text)? Brainstorm-queue entry: "Occurrence-level scheduling exceptions — unified primitive" (pinned 2026-05-13).

**Trigger.** Forward time-shift use case (not-yet-tapped occurrence) breaks Shape A (per_event pds keyed by `occurrence_id`) because `occurrence_id` is only minted at tap time per dec-0014 §"Resolved refinements" #2. Three shapes on table in entry: (A) per_event pds, (B) lifecycle events w/ `payload.action`, (C) per_item json blob.

### Locked direction (2026-05-13)

**Each occurrence = its own item. DAO-identical to any single-event item.** Parent recurring item = template + rule + lineage root + initial UX surface. Children = lazy-materialized rows w/ `origin_id=parent`. Per-occurrence data (incl. taps) lives ONLY on the child — never split across parent/child.

User framing that locked it: "the goal for simplicity would be to treat recurring items exactly the same as their parent from a DAO standpoint... if there were no performance or storage concerns we would create the infinite events." Lazy materialization is pure optimization, not a semantic difference.

**Field bucketing per child** — confirmed intuitive, deferred deep walk:
- **Locked fields** (inherited from parent, child can't change without decoupling): identity (name, behaviors[]), rule (`pd-recurrence`), parent-level lifecycle (archive, pause, label assignments)
- **Free fields** (per-occurrence override): `pd-scheduled_at`, `pd-notes`, `is_archived` (skip), `pd-tap` events, future per-occurrence pds

### Materialization trigger (H1 — locked)

**Rule:** ANY user gesture targeting a specific occurrence triggers materialization. Tap from dashboard = "today's occurrence" = materialize today's child + log `pd-tap` on child. Skip / time-shift / note / future per-occurrence property all materialize.

**Does NOT trigger:** parent-level mutations (rule change, name, label add, archive parent). These stay on parent's row.

**Sprawl bound:** daily 1-yr item touched daily = 365 child rows + 365 tap events. Per dec-0014 volume bound (~11k rows/yr trivial), acceptable.

### Untouched past = virtual

Outstanding recurring w/ no user action stays virtual (no row, no event). Derivation infers state from rule + absence-of-log:

| State | Logic |
|---|---|
| hit | `pd-tap` event for the occurrence slot (`item_id=parent OR origin_id=parent`) |
| miss | rule expected + no `pd-tap` + no skip + no pause |
| excused | materialized child w/ `is_archived=1` (skip), OR parent's pause covers date |
| non-day | rule says no occurrence on that date |
| paused | parent's `lifecycle:pause_start..pause_end` covers date |

No system-emitted "missed" event. Notification ("you missed yesterday") fires from derivation reading rule + log, no DB write.

### Rule history preservation

`pd-recurrence` mutations = `field_set` events w/ `actioned_at`. Per dec-0014 R′ + dec-0013 timestamp-aware derivations, historical rule queryable:

```sql
SELECT value_json FROM action_logs
WHERE item_id=X AND property_def_id='pd-recurrence'
  AND actioned_at <= '<occurrence_date>'
ORDER BY actioned_at DESC LIMIT 1
```

Two read modes available (UX choice, both free):
- **Frozen-at-time** (default) — rule asof occurrence_date. Preserves "what was expected when the user lived through it."
- **Re-derived-now** — rule asof now. Rare; explicit UX toggle.

Default = frozen-at-time per NS-4 (state from events INCLUDING the rule in force).

### Schema deltas (consolidates dec-0016 lock)

Materialized children identified by **(origin_id, original_slot)** frozen at materialization time. Rule changes don't invalidate children. Off-rule children (rule shrank below them) stay as orphans — render distinctly in calendar, don't drop user data.

**Schema collapse (H5 resolved):**
- Replace `items.is_template INTEGER` w/ `items.kind TEXT NOT NULL DEFAULT 'regular'`.
- Enum values: `regular | template | occurrence`. Mutually exclusive at schema level. Indexable. Hot read path.
- Dashboard filter: `WHERE kind='regular'`.
- Calendar render of parent: `WHERE origin_id=parent AND kind='occurrence'`.
- Template picker (if kept): `WHERE kind='template'`.
- **Net drop one column** vs current dec-0016 plan (`is_template` removed, `kind` added; 3 lineage cols total: `kind`, `cloned_from_id`, `origin_id`).

**Template kind value — open Path A/B (parked):**
- Path A: keep `kind='template'` as opt-in hide-from-main flag. Earns keep for items used ONLY as starting points (never directly logged).
- Path B: drop the value. Any item cloneable. Archive doubles as "template pool" (cloning from archived = revive-fresh). `kind ∈ {regular, occurrence}`.
- Lean B as M1 default (simpler). Promote to A if dogfood proves users want explicit hide-from-main.

### Other locks reached

**1. `pd-scheduled_at`** = NEW per_item pd. Lives on materialized occurrence-item w/ override time. Replaces W-B's per_event `pd-occurrence_actioned_at`.

**2. W-B's 3 per_event pds DROP entirely.** `pd-occurrence_skip` (use `is_archived` on child instead), `pd-occurrence_note` (use `pd-notes` on child), `pd-occurrence_actioned_at` (use `pd-scheduled_at` on child). Migration 008 seed slimmer.

**3. dec-0016 `lifecycle:cloned.mode` enum extends** w/ `materialize_occurrence` as 3rd value (alongside `use-template`, `duplicate`). Each materialization writes `lifecycle:cloned` event + `payload={action:'cloned', mode:'materialize_occurrence', original_slot:'<datetime>', source_details:{trigger:'<gesture>'}}`.

**4. `action_logs.payload` opens to `field_set` rows** w/ nested namespaced JSON shape:
```
payload = {
  source_details: {...},
  history: {...},
  <future_ns>: {...}
}
```
Empty payload = NULL (current rule for un-annotated field_set still holds). Use cases earn keys from dogfood. **Amends dec-0014** §"Resolved refinements" #2 (current rule: payload NULL for field_set, lifecycle-only).

**5. W7 — cross-item batch provenance.** New write-category: bulk operations producing N field_sets across many items. Identity in `payload.source_details.batch_op_id`. Example: "moved all `tag=Morning Routine` items back 30min" → each affected item's `pd-scheduled_at` field_set carries `payload.source_details.batch_op_id`. No new tables; one payload namespace.

**Method.** Walked inventory in `## Drafts §Read/write inventory` from previous round (W1-W6 + R1-R16 + 7 hard reads). Walk session 2026-05-13 superseded Shape D (hybrid tap-on-parent / overrides-on-child) — new model resolves the hybrid by putting everything on child + materializing on tap.

### Session 2 locks (2026-05-14)

User walked unifying frame: Note → +loggable → +completable → +scheduled → +recurrence (add-only behaviors, same items row accretes). ALL occurrences uniform across migraine / recurring / single / to-do at DAO level. 3 field sources merged at read: behavior-defined / item-definition / occurrence-tagged.

**A. Materialization trigger refined.** Occurrence row created iff occurrence-bound property must be written at create. Scheduled event w/ start_time → materializes at create (DAO-symmetric N=1/N=2). Bare loggable upgrade → no occurrence until first log. Sharpens H1 lock.

**B. 3 distinct time fields, no overlap:** `pd-scheduled_at` (when planned), `pd-logged_at` (when user hit log button in app), `pd-actioned_at` (when it really happened — backfill-friendly). Separate property_defs.

**C. Occurrence-of relation reuses existing FK cols.** `cloned_from_id` (immediate parent) + `origin_id` (root) per dec-0016. `kind` enum disambiguates occurrence-of from clone-of at query time. NO new FK column added.

| Query | SQL pattern |
|---|---|
| All migraines across tracker clones | `WHERE kind='occurrence' AND origin_id=T1` |
| Course 2 logs only | `WHERE kind='occurrence' AND cloned_from_id=T2` |
| All clones in lineage | `WHERE kind='regular' AND origin_id=T1 AND id!=T1` |

**D. Cardinality enum DROPPED.** Replaced by 2 list cols on `property_defs`:
- `allowed_kinds JSON` — kinds where pd CAN be set (constraint).
- `defaulted_active_kinds JSON` — subset of allowed_kinds; pd auto-appears in default UI for that kind.

| pd | allowed_kinds | defaulted_active_kinds |
|---|---|---|
| pd-notes | `[regular, template, occurrence]` | `[regular, template, occurrence]` |
| pd-aura | `[occurrence]` | `[occurrence]` |
| pd-tracker_color | `[regular, template]` | `[regular, template]` |
| pd-occurrence_color | `[occurrence]` | `[]` (allowed but user opt-in) |
| pd-tap | `[occurrence]` | `[occurrence]` |

Wins: pd-notes single def reused (NS-1); no 2x pds for same concept; two-axis control; forward-flex on new kinds.

**Storage unification.** All field_set values land in `item_properties` cache keyed by item_id. `action_logs` becomes pure event/audit stream — no longer dual-purpose store for per_event values. Behavior-context filtering (e.g., aura only surfaces on items whose parent has `per-log-fields`) is a separate layer above allowed_kinds — behavior catalog declares which pds it surfaces; allowed_kinds is pd-level global constraint.

**E. Uniformity confirmed.** Migraine log occurrence ≡ recurring-event occurrence ≡ single-event occurrence ≡ to-do completion at DAO level. Same items row shape (kind=occurrence, origin_id=def, field_set events on its id). Differs only in which pds are valid (behavior-driven), not how stored.

**F. List nesting orthogonal.** `item_memberships(parent_id, child_id, position)` join table per dec-0016. NOT cloned_from/origin. List-of relation completely separate from occurrence-of. Members are their own items rows (regular OR occurrence).

### Drift flags surfaced (session 2)

- **dec-0014 R′ shape changes** — drops `cardinality` col on `property_defs`; adds `allowed_kinds` + `defaulted_active_kinds` JSON cols. action_logs no longer dual-purpose store for per_event values — pure event/audit log.
- **dec-0016 lineage cols dual-purpose** — `cloned_from_id` + `origin_id` now serve BOTH clone-lineage AND occurrence-of-definition (disambig via `kind` enum). No new FK col.
- **Migration 008 seed** — W-B's 3 per_event pds drop entirely (session 1); per-occurrence pds (`pd-aura`, `pd-severity`, `pd-tap`, `pd-scheduled_at`) seeded as `allowed_kinds=[occurrence]`.
- **`data-model.md` schema updates** — items.kind (session 1), property_defs col swap (session 2: cardinality → allowed_kinds + defaulted_active_kinds), item_properties canonical store.
- **dec-0013 `effectiveOccurrences`** — child-overlay extension still pending (carried from session 1).

### Open / next round

1. **Template kind value** (Path A vs Path B above) — confirm B for M1, defer A to dogfood signal.
2. **H2 ghost identity** — `(parent_id, scheduled_at)` tuple addressing for not-yet-materialized occurrences (notifications, deeplinks). Likely fine — materialization preserves tuple — but confirm flow for notification-pre-materialization.
3. **H3 calendar-render perf** — child-overlay query per render. Acceptable at M1 scale per back-of-envelope; verify via smoke test.
4. **H4 streak semantics w/ skip** — does materialized-and-skipped count as miss / excused / non-event? Punt to S7 streak spec per dec-0013.
5. **H6 "this and future" series-split + materialized occurrence interplay** — story 19's "this and future" scope = dec-0016 series-split. Compose w/ materialized occurrence-items.
6. **Promote conversation outputs to ADR.** Locks above warrant an ADR (e.g. "0018 — Occurrence-as-item: lazy materialization for recurrence"). Amends dec-0014 (payload) + dec-0016 (kind enum + new clone mode).

---

## Parked

_(none yet)_

---

## Drafts

### Read/write inventory (v1 — 2026-05-13)

**Source.** Synthesized from dec-0013 derivations registry (17 derivations + 1 parameterized view, locked 2026-05-11), dec-0014 write-path invariant + 2 event channels (locked 2026-05-09, amended 2026-05-12), dec-0016 lineage architecture (locked 2026-05-11), data-model.md schema (S6.5 shape), user-stories.md surface reads.

#### WRITE actions

| # | Category | What it is | Today's primitive | Shape D impact |
|---|---|---|---|---|
| W1 | **Tap-log** | User actions an item ("I did it") | `field_set` w/ `pd-tap` (+ optional other pds) — mints `occurrence_id` | No change. Tap on parent recurring item = same. Tap on materialized child = same. |
| W2 | **Property mutation (per_item)** | Change recurrence rule, count_target, end_date, behavior_config keys | `field_set` event on `pd-{name}` w/ typed value → updates `item_properties` cache | No change. |
| W3 | **Lifecycle transition (verb)** | Archive / restore / pause / resume / complete / clone / delete | `lifecycle` event w/ `payload.action` verb (per dec-0014 Amend 2026-05-12) | Parent unchanged. **Materialized occurrence-item gets its own lifecycle events** — e.g. skip = `lifecycle:archived` on the materialized child (or a `pd-skipped` flag if we want softer semantics). |
| W4 | **Per-occurrence override** | Forward time-shift, skip, note, annotation on a specific occurrence | **OPEN** — current W-B lock = 3 per_event pds (`pd-occurrence_actioned_at`, `pd-occurrence_skip`, `pd-occurrence_note`) keyed by `occurrence_id`. Breaks for forward shift (no `occurrence_id` minted yet). | **Materialize occurrence-item** (lazy, on first override write). Write per-item properties on the new item: `pd-scheduled_at` (override time), `pd-notes` (note), `lifecycle:archived` or `pd-skipped` (skip). Per-event pds drop entirely. |
| W5 | **Structural** | Add/remove labels, add/remove list members, reorder | `lifecycle:label_assigned`/`label_removed` + `item_memberships` row writes | No change. |
| W6 | **Clone / series-split** | "This and future" series-split per story 19 | `lifecycle:cloned` w/ `payload.mode` per dec-0016 | No change. Materialized occurrence-item can itself be cloned for "this and future" semantics if user wants — composes naturally. |

#### READ queries

| # | Category | The user question / system question | Today's primitive | Shape D test |
|---|---|---|---|---|
| R1 | **Visibility — dashboard** | "Show this item in dashboard?" | `done` derivation (`complete OR windowClosed OR targetReached`); dashboard `WHERE NOT done` | ✅ Parent visible via `done`. **OPEN:** does materialized occurrence-item appear in dashboard separately, or only via parent? Lean = only via parent (it's a child, not a top-level item). Filter `WHERE origin_id IS NULL OR is_template = 1` or similar. |
| R2 | **Calendar render — effectiveOccurrences** | "What occurrences for item X in date range R?" | `effectiveOccurrences(item_id, range)` derivation: rule output filtered by `parentActiveOn` | ⚠️ **EXTENDS:** rule output + overlay materialized children. For each rule-output date, check `items WHERE origin_id=parent AND scheduled_at=date`. If exists → use materialized child's properties (e.g. shifted time, skip-state); else → rule output. Adds one child-query per render. |
| R3 | **Next-up** | "What is the next item the user should do?" | `effectiveOccurrences(now, +∞).filter(NOT done).orderBy(scheduled_at).first()` | ✅ Same query, just uses extended `effectiveOccurrences` (R2). |
| R4 | **"Is this occurrence skipped?"** | Per occurrence (date or occurrence_id) — UI strikethrough, notification suppression | Shape A: `pd-occurrence_skip` per occurrence_id. Forward-skip can't key by occurrence_id (not yet minted). | ✅ Check materialized child for `(parent, date)` AND `lifecycle:archived` event present (or `pd-skipped=1`). Works pre-tap. |
| R5 | **"What time was this rescheduled to?"** | Forward time-shift display in calendar | Shape A: `pd-occurrence_actioned_at` per occurrence_id. Forward shift = breakage (no occurrence_id). | ✅ Materialized child's `pd-scheduled_at` value. Symmetric pre/post tap. |
| R6 | **"What note is on this occurrence?"** | Display occurrence-level note in calendar / quick-view | Shape A: `pd-occurrence_note` per occurrence_id. | ✅ Materialized child's `pd-notes` value (reuses item-level notes property). |
| R7 | **History / all logs** | "Show every log for item X" — backfill UI, history viewer | `action_logs WHERE item_id=X` (or `WHERE item_id=X OR origin_id=X` for lineage per dec-0016) | ✅ Lineage query already handles. Materialized children's logs roll up to parent via origin_id. |
| R8 | **State-at-time** | "What was property P on item X at time T?" — backfill resolution, conflict detection | Latest `field_set` event for `(item, property)` w/ `actioned_at ≤ T` | ✅ Unchanged. Materialized child has its own state-at-time. |
| R9 | **Period count / goalMet** | "Has user met daily/weekly goal?" | `periodCount` derivation: `COUNT(*) WHERE item_id=X AND property_def_id='pd-tap' AND actioned_at BETWEEN ...` | ⚠️ Does materialized child's tap roll up to parent's count? **Lean: yes via lineage** (`item_id=X OR origin_id=X`). Confirms dec-0016's aggregate-by-origin pattern handles it. |
| R10 | **Streak / consecutive periods** | "How many consecutive periods met?" — deferred S7 per dec-0013 | Not in seed catalog yet | ⚠️ **OPEN:** does a skipped materialized occurrence count as miss, excused, or non-event? Same question Shape A has — not Shape-D-specific. Punt to S7 streak spec. |
| R11 | **List members** | "What's in this list?" | `item_memberships WHERE parent_id=X` | ✅ Unchanged. (Materialized occurrence-children of a recurring item are NOT list members — they use `origin_id`, not `item_memberships`.) |
| R12 | **Lineage aggregate** | "All migraines across antibiotic courses 1 + 2" — cross-clone stats | `WHERE id=X OR origin_id=X` (dec-0016 single-pass) | ✅ Unchanged. Materialized occurrence-children fall under same pattern. |
| R13 | **Backfill / edit past log** | "I forgot to log yesterday's run — record it now" | New `field_set` event w/ `actioned_at` in past + `created_at = now` (dec-0014 diff = backfill signal) | ✅ Unchanged for taps. For "I should have done it yesterday but skipped" → materialize occurrence-item w/ skip. |
| R14 | **Property value at item-level** | "What's current recurrence rule on this item?" | `item_properties WHERE item_id=X AND property_def_id='pd-recurrence'` (cache) — fallback to `action_logs` replay | ✅ Unchanged. |
| R15 | **`effectiveConfig` / `effectiveProperty` / `propertyInScope`** | "What's the resolved value through lineage / membership?" | Lineage-aware property reads (dec-0013 first-citizens) | ✅ Materialized child uses these to fall back to parent for properties it doesn't override (e.g. inherits parent's `pd-recurrence` if child doesn't have one — but it shouldn't need one, parent's rule is canonical). |
| R16 | **Parent-active-on** | "Is child item active on date D given parent bounds?" | `parentActiveOn(child_id, date)` derivation (dec-0013) | ✅ Unchanged. Applies to list members; materialized occurrence-children of recurring (non-list) items aren't affected. |

#### Hard reads / open questions

**H1. Materialization trigger condition.** What user actions trigger creating the materialized occurrence-item row?
- (a) Any per-occurrence write — note, skip, time-shift, custom-field
- (b) Only specific verbs — skip + time-shift (annotations could stay light)
- (c) First non-tap touch on a specific occurrence
- **Lean (a):** any persistent per-occurrence data → materialize. Tap-log alone does NOT materialize (it's the parent's log, already shape-perfect).

**H2. Identity of not-yet-materialized occurrence.** Notification ID, deeplink target, "open this occurrence" URL all need to address a ghost.
- Tuple `(parent_id, scheduled_at)` is the natural key. Materialization preserves it (materialized item retains `origin_id=parent` + `pd-scheduled_at=original_date`).
- Notification fired for ghost references tuple; if user taps notification post-materialization, routes to materialized item; if pre, materializes on action.

**H3. Calendar-render perf.** Every render of a recurring item's calendar slot must check for materialized children.
- For most items: zero or few materialized children. Query is fast (`origin_id` indexed per dec-0016).
- Hot-path concern when window is wide (year view). Mitigation: range-bounded child query (only fetch children w/ `pd-scheduled_at IN range`).
- **Lean: not a problem at M1 scale** (~100s of items, ~10s of materialized overrides per power user).

**H4. Streak semantics w/ skip.** Does a materialized-and-skipped occurrence count as miss / excused / non-event?
- Same question Shape A would face. Punt to S7 streak spec per dec-0013.

**H5. Dashboard visibility of materialized occurrence-items.** Should they appear as standalone items in the main list?
- **Lean: no** — they're children of parent recurring item. Show via parent's calendar / occurrence list. Filter dashboard: `WHERE origin_id IS NULL` (or similar). May need an `is_materialized_occurrence` flag if `origin_id` alone is ambiguous (existing clones already use `origin_id`).
- This intersects w/ dec-0016: clones already use `origin_id`. Materialized occurrences are a sub-flavor of clone (lazy + per-cycle). Need a flag or query convention to distinguish.

**H6. "This and future" series-split + materialized occurrence interplay.** Story 19's "this and future" scope = dec-0016 series-split. Does a materialized occurrence-item also get series-split-able?
- **Lean: yes** — materialized occurrence-item is itself an item, can be cloned via dec-0016 mechanism. "This and future" from a materialized override means: clone the materialized item, end-date the parent's recurrence at the materialized date, new lineage forward.
- Composes cleanly because both use the same `origin_id` machinery.

**H7. Are W-B's 3 `pd-occurrence_*` per_event pds DROPPED entirely?**
- Under Shape D: yes — they're replaced by per_item pds on the materialized occurrence-item (`pd-scheduled_at`, `pd-notes`, `lifecycle:archived`).
- **Confirms migration 008 seed change** — drop `pd-occurrence_actioned_at`, `pd-occurrence_skip`, `pd-occurrence_note` from per_event pd list.
- `pd-tap` (per_event, system) STAYS — it's the canonical "user action happened" event, not a per-occurrence override.

### ADR 0019 + downstream amendment drafts (2026-05-14)

Stubs for `/pm-decision-explore` to promote. Sourced from sessions 1+2 locks (handoff §"What's done" + §"Drift flags surfaced") + audit findings (3 parallel investigators, 2026-05-14) + held-buffer ACKs.

#### ADR 0019 (NEW) — Occurrence-as-item: lazy materialization + uniform DAO

- **What's being decided.** Where per-occurrence exception data lives across all four occurrence types (migraine log, recurring-event occurrence, single-event occurrence, to-do completion) — and how the storage shape unifies vs differentiates them.
- **Decision.** Each occurrence = own `items` row (`kind='occurrence'`, `origin_id=def`). DAO-identical to single-event item. Lazy materialization = pure optimization (row created iff occurrence-bound property must be written at create — session 2 lock A). Untouched future occurrences stay virtual; derivation infers state from rule + absence-of-log.
- **Amends:** dec-0014 (cardinality drop, payload→field_set, item_properties as single store), dec-0016 (kind enum replaces is_template, materialize_occurrence as 3rd cloned.mode, lineage cols dual-purpose), dec-0013 (effectiveOccurrences child-overlay, effectiveProperty allowed_kinds filter, done predicate child-overlay).
- **Locks (A-F per session 2):** A. materialization trigger (occurrence-bound write at create). B. 3 distinct time pds (`pd-scheduled_at` planned / `pd-actioned_at` real / created_at = logged-button — `pd-logged_at` NOT seeded, collapses to created_at per held ACK 2026-05-14). C. occurrence-of relation reuses `cloned_from_id` + `origin_id` (kind disambiguates). D. cardinality DROPPED → `allowed_kinds` + `defaulted_active_kinds` JSON cols. E. DAO uniformity confirmed across 4 occurrence types. F. list nesting orthogonal via `item_memberships`.
- **Template handling LOCKED 2026-05-14: Path B + Path C hybrid.** `kind` enum = `{regular, occurrence}` (template value DROPPED). Templates handled via thin side table `templates(item_id PK, promoted_at, promoted_by, clone_count, last_cloned_at)`. Promotion = explicit user action at M1 (auto-promote on Nth clone deferred to dogfood). Picker UX: `SELECT items.* FROM items JOIN templates ...`. Migration 005 unblocked; new migration 010 creates templates table.
- **Materialize_occurrence inheritance LOCKED 2026-05-14:** use-template-style via dec-0016 1-hop origin_id fallback. (a) **Identity fields** (name, behaviors[], pd-recurrence, etc.) — stored on parent only; occurrence reads via fallback. (b) **Occurrence-only pds** (`allowed_kinds=[occurrence]`: pd-scheduled_at, pd-aura, pd-severity, pd-occurrence_color, pd-actioned_at) — start fresh; no parent value to fall back to. (c) **Cross-kind pds** (e.g. pd-notes, allowed_kinds includes both): start fresh on occurrence; 1-hop fallback to parent if occurrence has none. Parent's pd-notes = "standing note" surfaced on every occurrence by default; occurrence's pd-notes masks. (d) **Implied defaults**: pd-scheduled_at on materialized child defaults to matched rule slot (derived, not stored unless user shifts). Edge cases punted to dogfood.
- **Tap-matching LOCKED 2026-05-14: ±10% recurrence-interval window.** When user taps parent recurring item w/ no occurrence selected, find rule outputs within ±10% of recurrence interval (24h recurrence → 2.4h window). Match closest if any in window; else target NEXT future occurrence. UX shows matched occurrence (toast/snackbar w/ date+time) so user knows which got logged. Tweakable per behavior; non-architectural.
- **Concurrent materialization LOCKED 2026-05-14:** UNIQUE constraint on `(origin_id, original_slot) WHERE kind='occurrence'`. Second concurrent write sees first's row, upserts onto it. No double-materialization.
- **Cascade-on-delete LOCKED 2026-05-14: default = delete-forward** (calendar-event pattern). Past occurrences preserved (history, stats). Future materialized + virtual occurrences stop. Hard-delete UI prompts: "delete past too?" (Y/N), "preserve stats?" (Y/N if stats tracking enabled). Soft-delete default = parent archived; past untouched; future virtual occurrences stop generating. Type-specific overrides possible (defer to behavior catalog walk).
- **`templates.clone_count` LOCKED 2026-05-14:** incremented only on user-initiated clones (`use-template`, `duplicate`). NOT on `materialize_occurrence` (recurrence isn't templating; otherwise daily habit logged 365 times = template w/ 365 clones, nonsense).
- **Open before code phase:** dec-0018 amendment for `target_occurrence_id` correlation reframe (small, deferred to M1-S8 dispatch).
- **NS fit:** NS-1 ✓✓ (DAO uniformity, single storage path); NS-2 ✓ (lazy materialization defers row creation; cardinality 1 col dropped, allowed_kinds 2 cols added — net +1 col, but storage paths down 1); NS-4 ✓ (state still derived from log via item_properties cache); CR2 ✓✓ (most faithful expression of "items are universal").
- **Forecloses:** per_event property storage path (W-B's 3 per_event pds dropped); cardinality enum routing; W-B's hybrid tap-on-parent / overrides-on-child shape; forward-shift unresolved (was PENDING in S6.5-prep).

#### dec-0014 amendment (2026-05-14) — cardinality drop + payload extension + storage unification

- **Surfaced in:** `conversation-occurrence-as-item-reframe` sessions 1+2.
- **Locked changes:**
  1. `property_defs.cardinality` col DROPPED entirely. Replaced by 2 JSON cols: `allowed_kinds` (kinds where pd CAN be set, constraint) + `defaulted_active_kinds` (subset; auto-appears in default UI for that kind).
  2. `action_logs.payload` SEMANTICS EXTENDED. Now allowed on `field_set` rows w/ nested namespaced JSON shape `{source_details, history, <future_ns>}`. Empty = NULL. WAS lifecycle-only per Resolved refinements #2 — that rule SUPERSEDED.
  3. **Storage unification.** ALL `field_set` values land in `item_properties` cache regardless of pd. `action_logs` becomes pure event/audit stream (no longer dual-purpose store for "per_event" values).
  4. `pd-logged_at` NOT seeded — collapses to `action_logs.created_at` per dec-0014 R' invariant (`created_at != actioned_at` = backfill signal). 3 time pds reduce to 2 + 1 col reuse.
- **Implication:** key_locks line "property_defs.cardinality = per_item | per_event" REMOVED. Resolved refinements #1 (Per-event vs per-item value semantics) RESCINDED — replaced by occurrence-as-item materialization model. Resolved refinements #2 `field_set` payload-IS-NULL rule INVERTED.
- **Out of scope (this amendment):** ADR 0019 itself (separate doc). Behavior-context filtering layer above `allowed_kinds` (catalog declares which pds it surfaces; allowed_kinds is global pd-level constraint).

#### dec-0016 amendment (2026-05-14) — kind enum + 3rd clone mode + lineage dual-purpose

- **Surfaced in:** `conversation-occurrence-as-item-reframe` sessions 1+2.
- **Locked changes:**
  1. `items.is_template INTEGER` REPLACED by `items.kind TEXT NOT NULL DEFAULT 'regular'`. **Enum value list LOCKED 2026-05-14: `{regular, occurrence}` (Path B + Path C hybrid).** Template intent migrates to thin side table `templates(item_id PK, promoted_at, promoted_by, clone_count, last_cloned_at)` — explicit user promotion at M1; auto-promote on Nth clone deferred to dogfood. Resolves dec-0016 Notes §"Uncertainty on is_template" — surfacing the "drop later" outcome earlier than dogfood.
  2. `lifecycle:cloned.mode` enum gains 3rd value: `materialize_occurrence` (alongside `use-template`, `duplicate`). Payload also carries `original_slot` datetime for materialized occurrences.
  3. `cloned_from_id` + `origin_id` lineage cols are now DUAL-PURPOSE: serve clone-of relation AND occurrence-of relation. `kind` enum disambiguates at query (`WHERE kind='occurrence' AND origin_id=X` for all occurrences across all clones of definition X). NO new FK col.
  4. New indexes required: `idx_items_kind`, composite `(kind, origin_id)`, `idx_items_origin_id` (hot-read paths per session 2 grenade #5).
- **Implication:** key_locks line "Four new columns on items: ..., is_template (soft promotion flag — see open_specifics), ..." → kind enum replaces. Notes §"Uncertainty on is_template" UPDATED with Path A vs B framing and lean-B-as-M1-default rationale. Lazy materialization key_lock SHARPENED to "row created iff occurrence-bound property must be written at create."
- **Path A vs B decision needed before migration 005 ships.**

#### dec-0013 amendment (2026-05-14) — derivations extend for child-overlay + allowed_kinds

- **Surfaced in:** `conversation-occurrence-as-item-reframe` session 1 + audit grenades #1-2 (2026-05-14).
- **Locked changes:**
  1. `effectiveOccurrences(item_id, range)` derivation EXTENDS w/ child-overlay. Old: rule output filtered by `parentActiveOn`. New: rule output + materialized children overlay via `WHERE origin_id=parent`. For each rule-output date, check if materialized child exists for that slot — use child's properties (e.g. shifted time, skip-state) if present, else use rule output.
  2. `effectiveProperty(item_id, property_def_id)` derivation EXTENDS w/ `allowed_kinds` filter. When walking lineage, only consider pds whose `allowed_kinds` includes the resolving item's `kind`. Prevents pulling parent-level pds (e.g. `pd-recurrence`) onto kind=occurrence children where they don't belong.
  3. `done` derivation predicate EXTENDS w/ child-overlay (audit grenade #1). Currently `complete OR windowClosed OR targetReached`. Now must also consider materialized child's `is_archived` (skip semantics) when reading on a recurring parent. Single-hop → multi-hop. Dashboard "what's open" filter on recurring items affected.
- **Performance smoke test (H3 from session 1):** child-overlay calendar query at M1 scale (~100s of items, ~10s of materialized overrides per power user) — acceptable per back-of-envelope; verify before code phase.

#### dec-0018 amendment (2026-05-14) — `target_occurrence_id` reframe (small)

- **Surfaced in:** audit grenade #3 (2026-05-14, session 2).
- **Issue:** dec-0018 (status=open) heavily depends on `occurrence_id` as canonical event-correlation key (key_locks: "Engagement query = read-time JOIN of lifecycle row to response log via shared occurrence_id"; Notes L120: "reinforces `occurrence_id` as the canonical event-correlation field"). New occurrence-as-item model replaces with `item_id` (materialized child) OR `(parent_id, scheduled_at)` tuple (ghost pre-materialization).
- **Locked changes:** notifications table `target_occurrence_id` col REFRAMED — for materialized occurrence: `target_item_id` (the child's items.id); for ghost: composite `(target_parent_id, target_scheduled_at)`. Engagement query JOIN restructured to handle both. action_logs lifecycle payload `target_occurrence_id` similarly reframed.
- **Status:** dec-0018 stays `open` (was already pre-lock); amendment lands as part of A-direction lock when M1-S8 dispatches. Held ACK 2026-05-14: "small key issue. not a problem."

### Other follow-ups (low priority)

- `data-model.md` schema delta sweep — pending ADR 0019 lock (high-impact doc, announce-first per workflow).
- `docs/user-stories.md` find-replace pass — story 5 L829 `is_template` → `kind`; story 18 L1475/L1492 `cardinality` terminology refresh.
- `docs/ui-map.md` L89 (ListDetail) reword for child-visibility post-locks; L96 calendar wording refined per session 2 lock A.
- `CONTEXT.md §4 (schema)` — quick grep + amend if `is_template` / `cardinality` referenced.
- `docs/brainstorm-queue.md` entry "Occurrence-level scheduling exceptions" status flip `exploring` → `promoted-to-decision` via `/pm-brainstorm-explore` skill (Writers block requires it).

---

## Held

_(none)_
