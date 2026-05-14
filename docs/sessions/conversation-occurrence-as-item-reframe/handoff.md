# Conversation handoff: occurrence-as-item-reframe

Wrapped: 2026-05-14 (temp — supersedes 2026-05-13 temp wrap)
Running doc: `docs/sessions/conversation-occurrence-as-item-reframe/running.md`
Side-quest of: `conversation-type-behavior-from-stories`

---

## What's done

**Session 1 (2026-05-13):** locked occurrence-as-items-row model (Option X). Each occurrence = own items row, DAO-identical to single-event item. Lazy materialization = pure optimization. ALL per-occurrence data lives on child row (incl. taps). `items.kind TEXT ∈ {regular, template, occurrence}` replaces `is_template INTEGER`. `action_logs.payload` opens to `field_set` rows w/ nested namespaced shape. dec-0016 `lifecycle:cloned.mode` adds `materialize_occurrence`. W-B's 3 per_event pds drop entirely (→ child `is_archived` / `pd-notes` / `pd-scheduled_at`). Untouched past = virtual (rule + log derivation, no system "missed" event).

**Session 2 (2026-05-14):** unifying frame surfaced via user walk (Note → +loggable → +completable → +scheduled → +recurrence, add-only behaviors, same items row accretes). Confirmed migraine log occurrence ≡ recurring-event occurrence ≡ single-event occurrence ≡ to-do completion at DAO level. Reaffirmed Option X (flexibility wins over NS-2/NS-4 storage purity).

**Session 2 locks (A-F):**
- **A.** Materialization trigger refined: occurrence row created iff occurrence-bound property must be written at create. Scheduled event w/ start_time → materialize at create (DAO-symmetric N=1/N=2). Bare loggable upgrade → no occurrence until first log.
- **B.** 3 distinct time fields, no overlap: `pd-scheduled_at` (planned), `pd-logged_at` (user hit log), `pd-actioned_at` (when really happened). Separate property_defs.
- **C.** Occurrence-of relation reuses dec-0016's `cloned_from_id` + `origin_id` cols. `kind` enum disambiguates clone-of vs occurrence-of at query. NO new FK col added. Single-pass `WHERE kind='occurrence' AND origin_id=X` retrieves all occurrences across all clones of definition X.
- **D.** **`cardinality` enum DROPPED.** Replaced by 2 list cols on `property_defs`:
  - `allowed_kinds JSON` — kinds where pd CAN be set (constraint).
  - `defaulted_active_kinds JSON` — subset; pd auto-appears in default UI for that kind.

  `pd-notes` single def reused across all kinds (NS-1). `pd-aura` allowed+default `[occurrence]`. `pd-occurrence_color` allowed `[occurrence]` w/ default `[]` (user opt-in). Storage unifies — all field_set values land in `item_properties` cache keyed by item_id; `action_logs` becomes pure event/audit stream.
- **E.** DAO-uniformity confirmed: migraine log ≡ recurring event ≡ single event ≡ to-do completion — same items row shape (kind=occurrence, origin_id=def, field_set events on its id). Differs only in WHICH pds are valid (behavior-driven), not HOW stored.
- **F.** List nesting via `item_memberships(parent_id, child_id, position)` join table per dec-0016 — orthogonal to occurrence-of. Members are their own items rows (regular OR occurrence).

## What's next

**Order matters:**

1. **ADR 0019 — promote sessions 1+2 locks.** Title: "Occurrence-as-item: lazy materialization + uniform DAO for all occurrence types." Amends: dec-0014 (cardinality drop + col swap on property_defs + payload→field_set + nested namespace), dec-0016 (lineage cols dual-purpose for clone-of AND occurrence-of, kind enum, materialize_occurrence mode), dec-0013 (`effectiveOccurrences` child-overlay extension).
2. **H6 walk** — "this and future" series-split + materialized occurrence interplay (story 19 scope-3).
3. **Path B confirm on template kind value** — drop `kind='template'` for M1, defer to dogfood. Or commit to Path A.
4. **Downstream doc rewrites** —
   - `data-model.md`: items.kind, property_defs col swap (`cardinality` → `allowed_kinds` + `defaulted_active_kinds`), drop W-B per_event pds, add per-occurrence pds + 3 time-field pds.
   - `M1-S6.5-prep.md`: migration 005 (lineage cols + kind enum), migration 008 seed shrink + new shape.
   - `dec-0013`: `effectiveOccurrences` child-overlay extension.
5. **H3 perf smoke-test** — child-overlay calendar query at M1 scale.

## Files touched

- `docs/sessions/conversation-occurrence-as-item-reframe/running.md` — added `### Session 2 locks (2026-05-14)` block (A-F) + `### Drift flags surfaced (session 2)`.
- `docs/sessions/conversation-occurrence-as-item-reframe/handoff.md` — this file (replaces 2026-05-13 temp handoff).

## Files to read first (next agent)

1. **This handoff** — outcome summary, supersedes 2026-05-13 temp wrap.
2. **`docs/sessions/conversation-occurrence-as-item-reframe/running.md`** §State — full lock chain (session 1 + session 2 locks).
3. **`docs/decisions/0014-item-property-storage-architecture.md`** §B′ + Resolved refinements — needs amendment (cardinality drop, col swap, payload-on-field_set).
4. **`docs/decisions/0016-item-lineage-architecture.md`** — needs amendment (kind enum, materialize_occurrence mode, lineage cols dual-purpose).
5. **`docs/decisions/0013-derivations-registry.md`** §effectiveOccurrences — child-overlay extension pending.
6. **`docs/brainstorm-queue.md`** entry "Occurrence-level scheduling exceptions — unified primitive" — context for original 3 shapes A/B/C; status `exploring` (flip to `promoted-to-decision` when ADR 0019 opens).

## Key locked conventions / decisions

- **Each occurrence is its own item row** (kind=occurrence, origin_id=parent). DAO-identical to single-event item. Lazy materialization = optimization only.
- **Materialize iff** user gesture writes occurrence-bound property at create (Session 2 lock A — sharpens H1).
- **Untouched past = virtual** (derived from rule + log; no system "missed" event).
- **Materialized children identified by `(origin_id, original_slot)`** frozen at mat time. Off-rule children remain as orphans.
- **`items.kind TEXT ∈ {regular, template, occurrence}`** replaces `is_template INTEGER`.
- **`action_logs.payload` allowed on field_set rows** w/ nested namespaced JSON shape. Empty = NULL.
- **`property_defs.cardinality` DROPPED** → replaced by `allowed_kinds JSON` + `defaulted_active_kinds JSON`. Same pd reusable across kinds (NS-1).
- **All field_set values land in `item_properties`** cache keyed by item_id. `action_logs` = pure event/audit stream.
- **`cloned_from_id` + `origin_id` serve clone-of AND occurrence-of** relations. `kind` enum disambiguates at query.
- **List nesting orthogonal** via `item_memberships` join table. Not cloned_from/origin.
- **3 distinct time fields:** `pd-scheduled_at`, `pd-logged_at`, `pd-actioned_at`. Separate property_defs.
- **dec-0016 `lifecycle:cloned.mode` enum** includes `materialize_occurrence` (3rd value alongside `use-template`, `duplicate`).

## Out of scope (queued separate)

- **H4 streak semantics w/ skip** — punt to S7 streak spec per dec-0013.
- **H6 "this and future" series-split + materialized occurrence interplay** — next round of this conversation.
- **Template kind value (Path A vs Path B)** — defer to dogfood signal; lean B (drop value).
- **Smart tags / auto-assigned overrides on materialized children** — separate brainstorm entry, not this thread.
- **`adr-status-accepted-principles` side quest** — parent-convo dependency for ADR 0019 framing (principle-locked / specifics-open?).
- **Behavior-context filtering layer** — separate from `allowed_kinds` (behavior catalog declares which pds it surfaces; allowed_kinds is global pd-level constraint). M1 mechanics out-of-scope here.

## Drift flags surfaced

- **`docs/decisions/0014-item-property-storage-architecture.md`** — needs amendment: drop `cardinality` col, add `allowed_kinds` + `defaulted_active_kinds` JSON cols on `property_defs`. `action_logs.payload` opens to field_set rows w/ nested-namespace shape (currently locked as lifecycle-only). action_logs no longer dual-purpose store for per_event values.
- **`docs/decisions/0016-item-lineage-architecture.md`** — needs amendment: (a) `is_template INTEGER` → `kind TEXT` enum, (b) `materialize_occurrence` as 3rd `lifecycle:cloned.mode` value, (c) lineage cols (`cloned_from_id` + `origin_id`) dual-purpose for clone-of AND occurrence-of (`kind` enum disambiguates).
- **`docs/decisions/0013-derivations-registry.md`** — `effectiveOccurrences` derivation needs child-overlay extension (rule output + materialized-child overlay via `origin_id`).
- **`docs/data-model.md`** — schema deltas: items.kind replaces is_template; drop per_event `pd-occurrence_*` trio; property_defs col swap (cardinality → allowed_kinds + defaulted_active_kinds); add `pd-scheduled_at` / `pd-logged_at` / `pd-actioned_at` / `pd-aura` / `pd-severity` / etc. per-occurrence pd seeds; item_properties remains canonical store.
- **`docs/sessions/M1-S6.5-prep.md`** — migration 005 gains `kind` (instead of `is_template`); migration 008 seed shrinks + reshapes per Session 2 lock D.
- **`docs/brainstorm-queue.md`** — entry "Occurrence-level scheduling exceptions" status `exploring` → `promoted-to-decision` when ADR 0019 opens.

## Suggested startup prompt for new chat

> Resuming `occurrence-as-item-reframe`. Read `docs/sessions/conversation-occurrence-as-item-reframe/handoff.md` first — captures sessions 1+2 locks (occurrence-as-items-row model + cardinality-replaced-by-allowed_kinds + DAO-uniformity confirmation). The architecture model is locked across both sessions — do NOT re-litigate Option X vs Y, or per_event vs per_item cardinality. Next move: open ADR 0019 promoting the full lock chain (amends dec-0014 + dec-0016 + dec-0013). After ADR drafted, walk H6 ("this and future" + materialized occurrence interplay). Then downstream doc rewrites (data-model.md schema delta, M1-S6.5-prep.md migration reshape, dec-0013 child-overlay extension). Confirm Path B on template kind value (drop kind='template' for M1) along the way.
