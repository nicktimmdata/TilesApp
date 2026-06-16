---
id: 0019
title: Occurrence-as-item — lazy materialization + uniform DAO
date: 2026-05-14
status: accepted
summary: "Each occurrence of a recurring item is its own items row (kind=occurrence, origin_id=def), DAO-identical to single-event item; lazy materialization on first occurrence-bound write at create; templates handled via thin side table (Path B+C hybrid, not a kind enum value); amends dec-0014 (cardinality drop, payload→field_set, storage unification), dec-0016 (kind enum replaces is_template, materialize_occurrence as 3rd cloned.mode, lineage cols dual-purpose), dec-0013 (3 derivation extensions for child-overlay + allowed_kinds filter); resolves the forward-time-shift breakage that originally surfaced via W-B's per_event pds. Amended 2026-05-16: pd-recurrence shape Rule → Rule[] (multi-rule per origin item); UNIQUE partial index (origin_id, original_slot) DROPPED — race-safety moved to app-level materialization handler keyed by (origin_id, rule_id, slot); lifecycle:cloned payload.mode=materialize_occurrence extends to carry rule_id."
key_locks:
  - "Each occurrence = own items row (kind='occurrence', origin_id=def). DAO-identical to single-event item. Lazy materialization = pure optimization, not a semantic difference."
  - "Materialization trigger: occurrence row created iff occurrence-bound property must be written at create. Scheduled event w/ start_time → materialize at create (DAO-symmetric N=1/N=2). Bare loggable upgrade → no occurrence until first log."
  - "items.kind TEXT NOT NULL DEFAULT 'regular' CHECK(kind IN ('regular','occurrence')) REPLACES items.is_template INTEGER. Enum LOCKED to {regular, occurrence} — Path B + Path C hybrid (template kind value DROPPED)."
  - "property_defs.cardinality column DROPPED entirely. Replaced by 2 JSON cols on property_defs: allowed_kinds (kinds where pd CAN be set, constraint) + defaulted_active_kinds (subset; auto-appears in default UI for that kind). Same pd reusable across kinds (NS-1 win — pd-notes single def)."
  - "action_logs.payload semantics EXTENDED — now allowed on field_set rows w/ nested namespaced JSON shape {source_details, history, <future_ns>}. Empty = NULL. WAS lifecycle-only per dec-0014 Resolved refinements #2 — that rule SUPERSEDED."
  - "Storage unification: ALL field_set values land in item_properties cache regardless of pd. action_logs = pure event/audit stream (no longer dual-purpose store for per_event values). Single storage path."
  - "Lineage cols cloned_from_id + origin_id DUAL-PURPOSE: serve clone-of relation AND occurrence-of relation. kind enum disambiguates at query (WHERE kind='occurrence' AND origin_id=X for all occurrences across all clones of definition X). NO new FK col."
  - "lifecycle:cloned.mode enum gains 3rd value: materialize_occurrence (alongside use-template, duplicate). Payload also carries original_slot datetime."
  - "3 distinct time fields, no overlap: pd-scheduled_at (planned), pd-actioned_at (real-world time, backfill-friendly), action_logs.created_at (canonical 'when user hit log button'). pd-logged_at NOT seeded — collapses to created_at per dec-0014 R' invariant (created_at != actioned_at = backfill signal)."
  - "Untouched past/future = virtual (no row, no event). Derivation infers state from rule + absence-of-log. NO system-emitted 'missed' event."
  - "Materialized children identified by (origin_id, original_slot) frozen at materialization time. Off-rule children (rule shrank below) stay as orphans, render distinctly. ~~UNIQUE constraint on (origin_id, original_slot) WHERE kind='occurrence'~~ DROPPED 2026-05-16 — race-safety moved to app-level materialization handler keyed by (origin_id, rule_id, slot). Two stacked rules firing same slot can legitimately produce two child rows (allow-overlap lock 2026-05-12)."
  - "items.original_slot TEXT (ISO 8601 datetime) — frozen rule-slot at materialization time; populated from matched rule output. NULL for kind='regular', NOT NULL for kind='occurrence' (CHECK constraint). Independent from pd-scheduled_at (user-shiftable override). Enables: ~~(a) race-safe materialization via UNIQUE partial index~~ DROPPED 2026-05-16 (handler now owns race-safety); (b) off-rule child detection when rule shrinks below; (c) stable identity after user time-shifts pd-scheduled_at. Frozen — rule mutations DON'T invalidate; child renders distinctly if off-rule."
  - "pd-recurrence shape: Rule[] (array of rule fragments), NOT single Rule (locked 2026-05-16). Each fragment carries stable internal id (uuid, minted at create, persisted inside value_json). Mutations via field_set whole-array replace events on pd-recurrence; per-rule provenance optionally annotated in payload.source_details.rule_id. New event vocab (lifecycle:rule_*) REJECTED — stays inside 2-channel {field_set, lifecycle} per dec-0014. Empty array allowed (item has no recurrence)."
  - "Multi-rule overlap at same (date, time) slot ALLOWED w/ UI warning (locked 2026-05-12, reaffirmed 2026-05-16). Real use case: two vitamin doses scheduled 7am. effectiveOccurrences emits duplicates; render layer may dedupe visually (separate calendar-clutter concern). Stats roll up to origin item — no per-rule reporting; users wanting split create separate items."
  - "Materialization handler keys on (origin_id, rule_id, slot), processes sequentially per JS event-loop. rule_id lives in-memory at materialize time + persists in lifecycle:cloned payload (NOT on items row column). Inference at query time = timestamp-aware effectiveProperty('pd-recurrence', materialized_at) replay reconstructs which rules were active when. Handler architecture LOCKED per dec-0023 (2026-05-17): single global Promise-chain serializer + stateless event-log idempotency scan against action_logs (no in-memory map, no per-origin parallelism)."
  - "lifecycle:cloned payload.mode='materialize_occurrence' EXTENDS to carry rule_id (the fragment uuid that spawned this child) alongside original_slot. Enables historical rule-attribution reconstruction via log replay if ever needed."
  - "Materialize_occurrence inheritance = use-template-style via dec-0016 1-hop origin_id fallback. Identity fields (name, behaviors[], pd-recurrence) stored on parent only; child reads via fallback. Occurrence-only pds (allowed_kinds=[occurrence]) start fresh; no parent value to fall back to. Cross-kind pds (e.g. pd-notes) start fresh on occurrence; 1-hop fallback to parent if occurrence has none — parent's pd-notes = standing note, occurrence's pd-notes masks. Implied defaults (pd-scheduled_at = matched rule slot) derived, not stored unless user shifts."
  - "Tap-matching: ±10% recurrence-interval window. Tap on parent recurring item w/ no occurrence selected → match closest rule output within window (24h recurrence → 2.4h window). Else target NEXT future occurrence. UX shows matched occurrence (toast w/ date+time)."
  - "Cascade-on-delete default = delete-forward (calendar-event pattern). Past occurrences preserved (history, stats); future materialized + virtual stop generating. Hard-delete UI prompts: 'delete past too?' + 'preserve stats?' if tracking enabled. Soft-delete (default) = parent archived; past untouched."
  - "Templates handled via thin side table (Path C): templates(item_id TEXT PK REFERENCES items(id), promoted_at TEXT NOT NULL, promoted_by TEXT, clone_count INTEGER NOT NULL DEFAULT 0, last_cloned_at TEXT). Index: idx_templates_last_cloned. Replaces kind='template' (Path A foreclosed). Promotion = explicit user action at M1; auto-promote on Nth clone deferred to dogfood (hybrid C+D extension)."
  - "templates.clone_count incremented on user-initiated use-template + duplicate clones only. NOT bumped by materialize_occurrence (recurrence isn't templating; otherwise daily habit logged 365 times = template w/ 365 clones, nonsense)."
  - "item_memberships(parent_id, child_id, position) ORTHOGONAL to occurrence-of relation. List nesting separate from clone/occurrence lineage. Members are their own items rows (regular OR occurrence)."
  - "DAO uniformity confirmed across 4 occurrence types: migraine log occurrence ≡ recurring-event occurrence ≡ single-event occurrence ≡ to-do completion. Same items row shape (kind=occurrence, origin_id=def, field_set events on its id). Differs only in WHICH pds are valid (behavior-driven via allowed_kinds), not HOW stored."
  - "effectiveOccurrences(item_id, range) derivation EXTENDS w/ child-overlay. Old: rule output filtered by parentActiveOn. New: rule output + materialized children overlay via WHERE origin_id=parent. For each rule-output date, check if materialized child exists for that slot — use child's properties (e.g. shifted time, skip-state) if present, else use rule output."
  - "effectiveProperty(item_id, property_def_id) derivation EXTENDS w/ allowed_kinds filter. When walking lineage, only consider pds whose allowed_kinds includes the resolving item's kind. Prevents pulling parent-level pds (e.g. pd-recurrence) onto kind=occurrence children where they don't belong."
  - "done derivation predicate EXTENDS w/ child-overlay. Currently complete OR windowClosed OR targetReached. Now must also consider materialized child's is_archived (skip semantics) when reading on a recurring parent. Single-hop → multi-hop. Dashboard 'what's open' filter on recurring items affected."
  - "Frozen-at-time read mode is default for pd-recurrence rule history (per dec-0014 R' + dec-0013 timestamp-aware derivations). Rule mutations are field_set events; historical rule queryable via WHERE actioned_at <= occurrence_date. Re-derived-now mode available as explicit UX toggle."
  - "W-B's 3 per_event pds (pd-occurrence_skip, pd-occurrence_note, pd-occurrence_actioned_at) DROPPED entirely. Replaced by per-item pds on materialized child: is_archived (skip), pd-notes (note), pd-scheduled_at (override time)."
open_specifics:
  - "dec-0018 amendment for target_occurrence_id correlation reframe (small) — for materialized occurrence: target_item_id (the child's items.id); for ghost: composite (target_parent_id, target_scheduled_at). Engagement query JOIN restructured. Held ACK 2026-05-14 'small key issue, not a problem'. Defer to M1-S8 dispatch when dec-0018 itself locks accepted."
  - "H6 'this and future' series-split × materialized occurrence interplay (story 19's 'this and future' scope = dec-0016 series-split). Materialized occurrence-item is itself an item, can be cloned via dec-0016 mechanism. Compose cleanly because both use the same origin_id machinery. Walk deferred to next round of conversation occurrence-as-item-reframe."
  - "Off-rule materialized child render UX — locked direction: render distinctly in calendar (don't drop user data). Specific render style defers to UI sprint."
  - "Property-fallback depth >1 hop (clone-of-a-clone case) — locked at one hop for now. May extend or flatten-at-clone-time if dogfood shows common (preserved from dec-0016 open_specifics)."
  - "Hybrid C+D auto-promote threshold N (e.g. N=3 clones → auto-INSERT into templates table) — deferred to dogfood. M1 = explicit user promotion only."
  - "pd-promoted_to_template lifecycle event vs pure cache-table writes — lean pure cache (template promotion is UX state, not item state; drop the templates table = no item data lost)."
  - "H3 perf smoke-test on child-overlay calendar query at M1 scale (~100s of items, ~10s of materialized overrides per power user) — acceptable per back-of-envelope; verify before code phase."
  - "Tap-matching ±10% threshold tunable per behavior (non-architectural). May refine in dogfood."
  - "Cascade-on-delete type-specific overrides — defer to behavior catalog walk (e.g. lists may want different cascade than recurring items)."
sprint: M1-S6.5
revisit_at: M1-S8.1
north_stars: [1, 2, 4, 5]
---

<!-- HOW TO READ: current state = everything ABOVE the "HISTORY-BELOW" marker.
     Cheapest: grep frontmatter (summary / key_locks).
     Deeper: grep -n HISTORY-BELOW <file>  ->  Read with limit = (markerLine - 1).
     Below the marker is append-only history; read only for "why did this change". -->

> **Writer:** `/pm-decision-explore`. Don't hand-edit — skill manages frontmatter + status transitions. Direct edits drift the corpus.

## What's being decided

How per-occurrence exception data is stored, addressed, and queried across all four occurrence types (recurring-event occurrence, single-event occurrence, to-do completion, irregular-log occurrence like migraine) — and how the storage shape unifies vs differentiates them at the DAO layer. Resolves the forward-time-shift breakage that originally surfaced via W-B's per_event pds (`pd-occurrence_skip`, `pd-occurrence_note`, `pd-occurrence_actioned_at` keyed by `occurrence_id`).

## Why now

W-B's locked plan (Window B story 19 review, 2026-05-12) used 3 per_event pds keyed by `occurrence_id` to capture per-occurrence overrides. The 2026-05-13 walk surfaced a critical breakage: forward time-shift (e.g. "move next Tuesday's run to Wednesday") can't write a per_event pd because no `occurrence_id` is minted until tap time per dec-0014 §"Resolved refinements" #2. The breakage forced re-examination of the per-occurrence-data primitive question entirely.

Walking three brainstormed shapes (A — per_event pds; B — lifecycle events with `payload.action`; C — per_item JSON blob) against story 19 + R/W matrix showed all three either broke on the forward-shift case (A), routed through irregular-shapes channel that didn't fit (B), or lost queryability (C). The unlock came from leaning into Critical Rule 2 ("items are universal"): if every entity in the system is an item, then an occurrence with persistent data is also an item. That reframe collapses the per_event-vs-per_item distinction into a kind discriminator and eliminates the special-case storage path entirely.

Cascading dependencies: dec-0014 (cardinality enum, payload semantics, storage routing), dec-0016 (lineage architecture, kind concept), dec-0013 (effectiveOccurrences + effectiveProperty + done derivations), dec-0018 (notification target_occurrence_id correlation key). Touches NS-1 (one storage path vs two), NS-2 (lazy materialization defers row creation), NS-4 (state still derived from log via item_properties cache), NS-5 (FK semantics on lineage), and Critical Rule 2 (items universal). Must resolve before M1-S6.5 ships migrations 004-010.

## Options considered

### Shape A — per_event pds (W-B's original lock)
- **App:** invisible. Per-occurrence overrides logged as `field_set` events keyed by `occurrence_id`.
- **Data:** 3 per_event pds (`pd-occurrence_skip`, `pd-occurrence_note`, `pd-occurrence_actioned_at`). Read via `WHERE item_id=X AND property_def_id=Y AND occurrence_id=Z` against `action_logs`.
- **North star fit:** NS-2 ✓ (no new tables); NS-4 ✓ (event-sourced).
- **Tradeoff:** **Breaks on forward time-shift** — `occurrence_id` only minted at tap time per dec-0014. Future-occurrence override has no key. Also: separate storage path for per_event vs per_item violates NS-1 (DAO has to branch on cardinality).

### Shape B — lifecycle events with payload.action
- **App:** invisible. Per-occurrence overrides as `lifecycle:occurrence_*` events with `payload.action='skip'` / `'shift'` / `'note'`.
- **Data:** new lifecycle vocab entries; payload carries occurrence reference + override value.
- **North star fit:** NS-2 partial (no new tables but new vocab); NS-4 ✓.
- **Tradeoff:** Verb-event channel is for state transitions, not per-occurrence value writes. Conflates query patterns. Doesn't solve forward-shift addressing without inventing a `(parent_id, scheduled_at)` composite key the rest of the system doesn't use.

### Shape C — per_item JSON blob
- **App:** invisible.
- **Data:** new `pd-occurrence_overrides` per_item pd holding `{slot_datetime: {skip: bool, note: str, shifted_to: datetime}}` JSON.
- **North star fit:** NS-2 ✓ (single pd); NS-4 partial (event log captures blob mutations but loses per-field grain).
- **Tradeoff:** Opaque storage — can't query "all skipped occurrences in March" without JSON scan. Loses RI on per-field validation. JSON sprawl.

### Shape D — hybrid (tap-on-parent / overrides-on-child)
- **App:** invisible.
- **Data:** taps log on parent (W-B as-is); overrides on materialized child item. Mixed semantics depending on action type.
- **North star fit:** NS-1 partial (one storage primitive but two write paths).
- **Tradeoff:** Walked early in 2026-05-13 session; superseded by Shape X. The split between tap-on-parent and override-on-child created a question of which actions go where, with no clean answer. Forward-shift + skip-then-tap interleaving exposed inconsistencies.

### Shape X — occurrence-as-item (LOCKED)
- **App:** invisible. Each occurrence with persistent data becomes its own item row. User experiences no surface change — calendar, dashboard, item-detail all unchanged. Recurring items still feel "recurring"; templates still feel "template-like."
- **Data:** Each occurrence = own `items` row (`kind='occurrence'`, `origin_id=parent`). Lazy materialization on occurrence-bound write at create. Property reads via dec-0016 1-hop origin_id fallback (use-template-style inheritance). All four occurrence types (recurring / single / to-do / irregular log) collapse to the same items row shape; behavior catalog declares which pds are valid via `allowed_kinds`.
- **North star fit:** NS-1 ✓✓ (DAO uniformity across 4 occurrence types; single storage path); NS-2 ✓ (lazy materialization defers row creation; cardinality 1 col dropped + allowed_kinds 2 cols added = net +1 col, but storage paths down 1); NS-4 ✓ (state still derived from log via item_properties cache); NS-5 ✓ (FK semantics on lineage cols preserved); CR2 ✓✓ (most-faithful expression of "items are universal" — was actually violated by Shape A's separate per_event storage path).
- **Tradeoff:** Read paths now consider 3 sources (rule output, materialized children, action_logs) where Shape A had 2. Mitigated: `effectiveOccurrences` derivation extension wraps the join. Conceptual complexity SHIFTS from cardinality routing to materialization triggers — net mechanical complexity flat.

## Decision

**Shape X (occurrence-as-item) with lazy materialization, Path B + Path C template hybrid, and locks A-F from session 2 (refined session 3 audit 2026-05-14).** Each occurrence with persistent data lives as its own items row. Templates handled via separate `templates` side table (no kind enum value).

## Reasoning

NS-1 is load-bearing here. W-B's per_event pd shape was the actual NS-1 violation — it created a separate storage path (action_logs only, no item_properties cache) and a separate read pattern (`WHERE occurrence_id=...` instead of `WHERE item_id=...`). Shape X collapses both: every occurrence with data is an item, every read is an items query, every write is a `field_set` event landing in `item_properties`. The "feels like going backwards" gut check (denormalization risk) is reframed by recognizing per_event pds were the actual deviation from Critical Rule 2; Shape X restores it.

NS-2 holds because materialization is lazy: untouched future occurrences stay virtual (no row, no event). The 1-yr daily habit touched daily = 365 child rows — bounded, ~11k action_log rows/yr per dec-0014 volume analysis (trivial in SQLite). Cardinality enum drop offsets the +1 col cost (allowed_kinds + defaulted_active_kinds = 2 cols vs cardinality 1 col, but storage paths down 1).

NS-4 holds because state is still derived from `action_logs`. The `item_properties` cache is a derivation of the log; rebuild canary still works (drop cache → replay log → zero diff). Materialized child rows are themselves recoverable from `lifecycle:cloned` events with `payload.mode='materialize_occurrence'`. No field mutation; everything goes through events.

Path B+C template hybrid (rather than Path A's `kind='template'` enum value) keeps the kind enum minimal ({regular, occurrence}) and isolates template UX state in a thin side table. Drop the templates table = drop template-picker UX, no item data lost. Cleaner separation of concerns: kind = system-level discriminator; templates = UX-level affordance.

## Consequences

### Commits to (locks above + downstream files)

- **Schema (M1-S6.5 migrations 004, 005, 007, 008, 010 — see `docs/sessions/M1-S6.5-prep.md`):**
  - Migration 004: `property_defs` gains `allowed_kinds JSON` + `defaulted_active_kinds JSON`; `cardinality` col dropped.
  - Migration 005: `items.kind TEXT` replaces `is_template INTEGER`; UNIQUE on `(origin_id, original_slot) WHERE kind='occurrence'`; new indexes (`kind`, `(kind, origin_id)`, `origin_id`).
  - Migration 007: `action_logs.payload` semantics extended to field_set rows w/ nested namespace; `occurrence_id` retained for dec-0018 correlation; `pd-logged_at` NOT seeded.
  - Migration 008: W-B's 3 per_event pds dropped from seed; new occurrence-only pds added (`pd-aura`, `pd-severity`, `pd-occurrence_color`, `pd-scheduled_at`, `pd-actioned_at`); `pd-notes` reused across all kinds (NS-1).
  - Migration 010 (NEW): `templates(item_id PK, promoted_at, promoted_by, clone_count, last_cloned_at)` + `idx_templates_last_cloned`.
- **DAO uniformity:** all field_set writes follow same path (event row + item_properties upsert) regardless of pd. Materialization trigger logic added to clone DAO (`materialize_occurrence` mode of `lifecycle:cloned`).
- **Derivations registry (dec-0013 amendment):** `effectiveOccurrences` extends w/ child-overlay; `effectiveProperty` extends w/ allowed_kinds filter; `done` predicate extends w/ child-overlay (multi-hop on recurring parents).
- **Lineage architecture (dec-0016 amendment):** kind enum replaces is_template; lineage cols dual-purpose; materialize_occurrence as 3rd cloned.mode; templates side table replaces template kind.
- **Property storage architecture (dec-0014 amendment):** cardinality drop; payload extension to field_set; storage unification via item_properties; pd-logged_at collapse to created_at.
- **Notifications (dec-0018, status remains open):** `target_occurrence_id` correlation reframe — for materialized: `target_item_id`; for ghost: composite `(target_parent_id, target_scheduled_at)`. Lock when dec-0018 itself flips accepted at M1-S8 dispatch.

### Forecloses

- W-B's per_event pd pattern (separate storage path keyed by `occurrence_id`).
- `cardinality` enum on `property_defs` (per_item vs per_event distinction).
- `kind='template'` enum value (Path A foreclosed in favor of Path B+C side table).
- `pd-logged_at` as its own property_def (collapses to `action_logs.created_at`).
- `pd-bound` (already dropped per dec-0014 amendment 2026-05-12; reaffirmed redundant).
- Hybrid Shape D (tap-on-parent / overrides-on-child) — superseded by uniform child-row storage.
- System-emitted "missed" event (untouched past stays virtual; derivation infers state).
- New FK column for occurrence-of relation (lineage cols dual-purpose w/ kind disambig).
- Forward-shift architecture as PENDING (resolved by occurrence-as-item materialization on `pd-scheduled_at` write).

### Leaves open

See `open_specifics:` frontmatter. Highlights:
- dec-0018 amendment lands when M1-S8 dispatches.
- H6 "this and future" interplay deferred to next conversation round.
- Hybrid C+D auto-promote threshold N deferred to dogfood.
- H3 perf smoke-test on child-overlay calendar query before code phase.

## Notes

- Conversation source: `docs/sessions/conversation-occurrence-as-item-reframe/running.md` (sessions 1+2 walks 2026-05-13/14, audit 2026-05-14, items 1-5 lock-ins 2026-05-14). Handoff: `docs/sessions/conversation-occurrence-as-item-reframe/handoff.md`.
- Parent conversation: `docs/sessions/conversation-type-behavior-from-stories/running.md` — surfaced the original W-B per_event pd lock (story 19 review).
- Brainstorm-queue entry: "Occurrence-level scheduling exceptions — unified primitive" (pinned 2026-05-13). Status flips `exploring` → `promoted-to-decision` via `/pm-brainstorm-explore` follow-up.
- 2026-05-14 audit: 3 parallel investigators verified zero code breakage today (migrations 004-010 don't yet exist; no DAO refactor needed) + surfaced 10 grenades, all resolvable. Audit findings consolidated into running.md ## Drafts §"ADR 0019 + downstream amendment drafts (2026-05-14)".
- Held-buffer ACKs (2026-05-14): pd-logged_at collapse confirmed; kind enum approach confirmed; dec-0018 close-call deemed small; template needs separate discussion (resolved this session as Path B+C hybrid).
- Related decisions: dec-0001/0002 (labels — enumerated values stay in labels, not B'); dec-0013 (derivations registry — extends per this ADR); dec-0014 (property storage architecture — amends per this ADR); dec-0016 (lineage architecture — amends per this ADR); dec-0017 (creation taxonomy — unaffected, behaviors compose unchanged); dec-0018 (notification triggers — small amendment pending).
- Story sources affected: story 5 (refs `is_template` — terminology refresh to `kind`); story 18 (refs `cardinality` TBD — terminology refresh to allowed_kinds); story 19 (this and future series-split — H6 round upcoming); story 20 (date-bounded courses — auto-archive rules unchanged); story 22 (count-bounded — pd-bound drop reaffirmed).
- Volume analysis: per dec-0014 — ~11k action_log rows/yr per active user. Materialized child rows add ~365/yr per active recurring item touched daily (bounded, trivial). Templates table <100 rows/user.
- Critical Rule alignment: CR2 (items universal) ✓✓ strengthened; CR4 (event-sourced) ✓ preserved; CR5 (migrations append-only) ✓ — migrations 004/005/007/008 are pre-launch reshape, migration 010 is net-add; CR6 (JSON in TEXT) ✓ — allowed_kinds, defaulted_active_kinds, payload all TEXT; CR9 (tests for critical logic) — `materialize_occurrence` DAO logic + `effectiveOccurrences` child-overlay derivation get unit tests at S6.5 implementation.

<!-- HISTORY-BELOW :: current state ends above this line -->
## History
(append-only, newest last)

### Amendment 2026-05-16 — Schedule fragment grammar (pd-recurrence shape Rule → Rule[])

Surfaced in side-quest conversation `schedule-fragment-grammar` (spun from `brainstorm-status-drift-audit` walk #7, 2026-05-16). User walked the multi-rule-per-origin scenario (vitamin = daily 7am + Tue/Thu extra dose, both fire on same origin item). Five paired Qs (rule identity, event payload shape, occurrence→rule linkage, mig 008 seed, derivation) ran through 3 parallel decision agents; PM reframed the load-bearing concern (race-safety as app-level handler, not DB UNIQUE).

**Six locked changes flow back to this ADR:**

**1. `pd-recurrence` shape: `Rule` → `Rule[]`.** One origin item can hold multiple recurrence rules stacked. Each rule = independent fragment w/ source / period / schedule shape / validity window. Trivial daily case = `[{rule}]`. Empty array allowed.

**2. Rule identity (uuid per fragment).** Each fragment carries stable internal `id` (uuid, minted at create, persisted inside `value_json`). Enables edit/delete event targeting via log replay. Precedent: dec-0014 checklist bullet ids ("Bullet IDs stable so `field_set` events can reference bullets across reorders/edits/deletes"). Fragment id ≠ items column.

**3. Event payload shape: whole-array replace via `field_set`.** Mutations land as `field_set { property_def_id: 'pd-recurrence', value_json: [...all rules] }`. Optional `payload.source_details.rule_id` for per-rule audit grain. New event vocab (`lifecycle:rule_added/edited/removed`) REJECTED — stays inside dec-0014 2-channel `{field_set, lifecycle}` vocab ("new property = new payload field, never new event_type").

**4. UNIQUE index `(origin_id, original_slot) WHERE kind='occurrence'` DROPPED.** Race-safety moves to app-level materialization handler keyed by `(origin_id, rule_id, slot)`, sequential processing per JS event-loop. Two stacked rules firing same slot can legitimately produce two child rows (overlap lock 2026-05-12 — vitamin 7am dual-dose case). `items.original_rule_id` column NOT added — `rule_id` lives in-memory at materialize time + persists in `lifecycle:cloned.payload`. Historical attribution = timestamp-replay of pd-recurrence rules active at `materialized_at`.

**5. `lifecycle:cloned.payload.mode='materialize_occurrence'` carries `rule_id`.** Existing `original_slot` payload field joined by `rule_id` (the fragment uuid that spawned the child). Enables historical rule-attribution reconstruction via log replay if ever needed (current scope: never queried; future-proofing).

**6. `effectiveOccurrences` derivation extends w/ multi-rule union.** Loop over rules → concat outputs → child-overlay → parentActiveOn. Allow duplicates at same `(date, time)` slot (per overlap lock). Perf ~linear in rule count; realistic count 1-3 per item, M1-acceptable. Render-side dedupe (calendar-clutter concern) orthogonal.

**Implication:** key_locks updated (UNIQUE-index line struck; original_slot line strike (a); 4 new locks added — see frontmatter). Migration 005 amendment: drop UNIQUE partial index (no `original_rule_id` column added). Migration 008: `pd-recurrence` validation reshapes from `RuleObj` to `array<RuleObj>` (single-rule case writes `[{rule}]`); no item-data migration needed (pre-launch). DAO rewires: materialization handler design = forward-plan M1-S6.5. dec-0014 sibling amendment 2026-05-16 captures `pd-recurrence` shape change.

**Out of scope of this amendment** (separately tracked):
- Source enum vocab (`custom` / `item-pick` / `template` / `module-install` / `interruption` / `ad-hoc-override`) — what values are load-bearing in M1 vs M2. Open Q in conversation State.
- Period taxonomy (`range-recurring` / `weekly` / `single` / `multi-day` / `open-ended`) — grammar for stories 17-22, 24. Open Q in conversation State.
- Schedule shape per source — universal `[{day, time}]` vs per-source sub-shape. Open Q.
- Edit/delete UI per source type — likely M2 dogfood.
- Calendar-clutter render-layer dedupe — adjacent brainstorm-queue entry (separate concern).
- Materialization handler architecture (queue location, idempotency check mechanism) — RESOLVED 2026-05-17 per dec-0023 (global queue + event-log scan).
- dec-0018 amendment will need `target_rule_id` field on notification trigger (deferred to M1-S8 amendment dispatch alongside existing `target_occurrence_id` reframe).

### Amendment 2026-05-19 — RuleObj.slots `string[]` → `Slot[]` discriminated union

Surfaced in side-quest conversation `xb-scheduling-impl` (2026-05-19). Multi-slot Routine design pass (`docs/design/project/Multi-slot Routine.html`) drove the need to represent mixed routines — e.g. "7am specific dose + sometime second dose." Bare `string[]` of HH:MM can express the first but not the second; encoding sentinel like `null` in the array conflates "no time" with "anytime" (which is a first-class user intent per CQ-B Anytime C lock).

**Locked change.**

- `RuleObj.slots` reshapes from `string[]` to **`Slot[]`** where `Slot = {kind:'specific', hhmm: string, reminder_offset_min?: number} | {kind:'anytime'}`.
- `generateOccurrences` filters `slots.filter(s => s.kind === 'specific')` before emitting timed occurrences — `anytime` slots are NOT emitted (no scheduled time = no scheduler dispatch).
- `reminder_offset_min` is M1-S8 territory (pd-alert_offset surface); Xb renders the affordance but does NOT persist offset.

**Read-path implication.** `effectiveOccurrences` reads slots from inside each `RuleObj` rather than from `behavior_config.scheduled.slots` (which is removed from the behavior_config denormalization for Xb). Single source of truth: `pd-recurrence.value_json[].slots`.

**Out of scope of this amendment** (separately tracked):
- `pd-alert_offset` persistence — M1-S8.
- Per-slot edit affordance UX evolution (slot reordering, slot duplication) — backlog, dogfood-driven.
- Multi-rule stacked UX (e.g. "weekly base + monthly extra") — Xb supports single-rule per call; multi-rule UI deferred to S7+ if dogfood demands.
