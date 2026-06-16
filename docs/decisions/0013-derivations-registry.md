---
id: 0013
title: Derivations registry — formal pattern for derived item state
date: 2026-05-06
status: accepted
summary: "Registry pattern (Part 1) ACCEPTED in principle — `src/derivations/{name}.ts` per-derivation w/ pure compute, programmatic registration, behaviors-derivations contract; materialization strategy (Part 2) PENDING — defaulting to Option A (pure registry, no materialization) at S7 entry, Option D (hybrid promote-hot-paths) as escape hatch, Options B/C/E rejected; seed catalog of 17 derivations + 1 parameterized view locked for S6.5/S7 split. Amended 2026-05-14: 3 derivations EXTEND per ADR 0019 — effectiveOccurrences gains child-overlay, effectiveProperty gains allowed_kinds filter, done predicate gains child-overlay (multi-hop on recurring parents). Amended 2026-05-17 (S6.8 sprint-wrap): Part 1 shipped — 7 first citizens operational in programmatic catalog at `src/derivations/index.ts` (lastLogged, done partial, effectiveConfig, effectiveProperty origin_id-only, parentActiveOn, effectiveOccurrences w/ child-overlay, periodCount w/ Monday-of-week fix); Q1-Q4 sprint-start locks recorded; perf-bench informational green (1.32ms p95 << 50ms). Amended 2026-05-20 (S7 sprint-start): status open→accepted; Part 2 LOCKED Option A default + Option D escape hatch; promotion threshold 100ms p95; S7 first-citizen derivation set locked (goalMet, goalProgressPct, currentStreak, attendance% helper, goalsOverdue); streak skip semantics LOCKED via pd-skip_reason + per-goal excused_mode_enabled; softDueHint propagation modes RESOLVED-ELSEWHERE via synthesis-paired (2026-05-08)."
key_locks:
  - "Part 1: registry pattern accepted — `Derivation<T>` declarations pair result type w/ behavior dependencies + source reads"
  - "Part 2: Option A (pure registry, no materialization) is the default starting point; Option D (hybrid, per-derivation promotion on measured pressure) is the named escape hatch"
  - "Option B (in-session cache) rejected — invalidation cost rarely beats indexed live queries at this scale"
  - "Option C (full materialized read table) deferred — only if Option D's per-derivation promotion proves insufficient"
  - "Option E (continuous projection / CQRS-strict) rejected — overkill for single-user local-first M1"
  - "File layout locked (S6.5 entry): `src/derivations/types.ts` + `index.ts` (programmatic registration) + `{name}.ts` per derivation"
  - "Behaviors-derivations contract: each derivation declares `appliesTo: BehaviorName[]` + `dependsOn` source enum"
  - "Tests live per-derivation as pure-logic Jest units (CR9); UI consumers trust the formula"
  - "Symmetric catalogs: `behavior_types` (write-side, DB seed) ↔ `derivations/index.ts` (read-side, code)"
  - "Seed catalog (18 derivations + 1 parameterized view; 18th `isPaused` added 2026-05-14 per dec-0012 Option A lock): lastLogged, done, periodCount, goalMet, cycleWindow, windowClosed, targetReached, listCompletionState, listCompletionRate, parentActiveOn, effectiveOccurrences, softDueHint, defaultVsExplicitRate, effectiveConfig, effectiveProperty, propertyInScope, isPaused + v_list_completion_by_label"
  - "S6.5 first citizens (10; isPaused added 2026-05-14): lastLogged, done, windowClosed, targetReached, effectiveConfig, effectiveProperty, propertyInScope, parentActiveOn, effectiveOccurrences, isPaused"
  - "S7 deferred (7): periodCount, goalMet, cycleWindow, softDueHint, defaultVsExplicitRate, listCompletionState, listCompletionRate"
  - "`done` derivation amended 2026-05-12: predicate flips on `complete OR windowClosed OR targetReached`; auto-archive lifecycle event dropped; manual archive still emits `lifecycle:archived`"
  - "`agedOut` split into `windowClosed` + `targetReached` (T5 walk 2026-05-11) to distinguish failure-mode from success-mode end-states"
  - "TypeScript derivation names (camelCase) are canonical formula-of-record; SQL `v_*` views are an impl choice for hot paths, not parallel source of truth"
  - "`effectiveOccurrences(item_id, range)` EXTENDS w/ child-overlay (amended 2026-05-14 per ADR 0019): rule output + materialized children overlay via WHERE origin_id=parent AND kind='occurrence'. Per rule-output slot, use child's pds (e.g. pd-scheduled_at shift, is_archived skip) if materialized child exists for that slot; else use rule output. parentActiveOn filter still applies"
  - "`effectiveProperty(item_id, property_def_id)` EXTENDS w/ allowed_kinds filter (amended 2026-05-14 per ADR 0019): when walking lineage, only consider pds whose allowed_kinds JSON includes resolving item's kind. Prevents pulling parent-only pds (e.g. pd-recurrence) onto kind='occurrence' children where they don't belong"
  - "`done` predicate EXTENDS w/ child-overlay (amended 2026-05-14 per ADR 0019): on recurring parents, must consider materialized children's is_archived (skip semantics) — single-hop → multi-hop. Dashboard 'what's open' filter on recurring items affected"
  - "S6.8 wrap (2026-05-17): Part 1 shipped — 7 first citizens registered in programmatic catalog at `src/derivations/index.ts`: lastLogged, done (partial — complete branch + child-overlay only; windowClosed/targetReached deferred to S6.9+), effectiveConfig, effectiveProperty (origin_id walk only — membership-tree walk deferred), parentActiveOn (direct-parent only), effectiveOccurrences (w/ child-overlay + parentActiveOn filter), periodCount (Monday-of-week math fixed). `lib/generateOccurrences` slot generator (daily+weekly; monthly/custom deferred). `appliesUnion` helper enforces Q2 union semantics."
  - "S6.8 wrap: rebuild canary phase 3 green — derivation re-resolution after action_logs replay produces identical snapshot (pure registry, no cache to wipe). Pattern proves Option A `state from events` invariant for the read-side."
  - "S6.8 wrap Q1 lock: deferred to S6.9+: `windowClosed`, `targetReached` (bound-branch implementations of `done`), `isPaused` (blocks on lifecycle:pause writers landing). `propertyInScope` (membership-tree walk variant of effectiveProperty) deferred — S6.5-prep 2026-05-15 loose lock narrowed effectiveProperty to origin_id-only; membership inheritance surfaces via render-time join when needed."
  - "S6.8 wrap Q2 lock: `appliesTo: BehaviorName[]` union semantics by default (item matches if it has ANY listed behavior; empty array = universal). Forward-planned gate at M1-S6.9-prep.md 2026-05-17 entry — re-review before S6.9 implementation; if AND-case surfaces, add `requiresAll: true` flag per derivation or re-litigate default. **SUPERSEDED 2026-05-17 (S6.10 sprint-start) — see shape-union lock below.**"
  - "S6.10 sprint-start (2026-05-17) supersedes Q2 union-default lock: shape-union variant. `appliesTo: BehaviorName[]` (bare array) = union; `appliesTo: { all: BehaviorName[] }` = intersection. Empty array = universal. Helper renamed `appliesUnion` → `appliesGate`. Bound-branch derivations (windowClosed/targetReached/listCompletion family) use `{all: [...]}` shape."
  - "S6.8 wrap Q3 lock: TS-only confirmed; no SQL `v_*` materialization landed. Option D escape hatch unused. `sqlite-smoke/queries/` untouched. Promotion to Option D triggers only on measured pressure (S7+)."
  - "S6.8 wrap Q4 lock: H3 back-of-envelope measured — `effectiveOccurrences` over 100 parents × 10 overrides × 30-day range = 1.32ms p95 over 20 samples, ~38× headroom under 50ms threshold. NOT a sprint gate per Q4 lock (test passes regardless; warn-on-miss only). Resolves prior `H3 perf smoke-test pending` open_specific."
  - "S7 sprint-start (2026-05-20): Part 2 LOCKED — Option A (pure registry, no materialization) default + Option D (per-derivation promotion to stored column or denormalized side-table when measured pressure surfaces) escape hatch. Status open→accepted. Evidence: S6.8 H3 bench 1.32ms p95 (~38× headroom). No measured pressure yet. See Amendment 2026-05-20 §Q1."
  - "S7 sprint-start (2026-05-20): promotion threshold LOCKED at 100ms p95 (user-perception boundary). When derivation on hot path exceeds 100ms p95 in real dogfood, file Option D promotion ticket per derivation. 100ms picked over 50ms because false-alarm cost of 50ms exceeds catch-rate gain at this scale; NS-2 tilts toward 'promote when user feels it, not when instrumentation flags it.' See Amendment 2026-05-20 §Q2."
  - "S7 sprint-start (2026-05-20): S7 first-citizen derivation set LOCKED — goalMet(item, period) (current + past for calendar look-back), goalProgressPct(item) (current period %), currentStreak(item) (branches on skip semantics per Q4), attendance%(item, range) (thin aggregate of goalMet — query helper, not separate derivation), goalsOverdue(item) (past-period unmet, dashboard 'what's behind' filter). UI surfaces this sprint (named for plan; not registry concern): Goals tile on Item Detail (cycles multiple goals; mini-dashboard inside), tap-tile→full breakdown, header progress chip on Item Detail, dashboard tile progress, calendar look-back. Deferred to M2+: streak lifetime/total, goalProgressPct variants beyond current period, listCompletionState/Rate, softDueHint (Story 24 mode, build when list-deadline UX lands), defaultVsExplicitRate, propertyInScope membership-tree variant, cycleWindow (build only if Q3 derivation forces). See Amendment 2026-05-20 §Q3."
  - "S7 sprint-start (2026-05-20): streak skip semantics LOCKED — two distinct skip actions ship at occurrence level. 'Won't do' (explicit decline; streak BREAKS, equivalent to miss) always available. 'Excused' (out-of-hands sick/travel/etc; streak PRESERVES, occurrence treated as non-event) available only when per-goal `excused_mode_enabled` setting is ON (default OFF). Storage: new `pd-skip_reason` property_def (allowed_kinds=[occurrence], type=text, values 'wont_do' | 'excused' | null) + new `goals.excused_mode_enabled INTEGER NOT NULL DEFAULT 0` column. currentStreak derivation branches on skip_reason × goal.excused_mode_enabled. Resolves H4 open_specific. Polish (configurable reason categories — vacation/sick/weather/other) backlogged. See Amendment 2026-05-20 §Q4."
  - "S7 sprint-start (2026-05-20): softDueHint propagation modes RESOLVED-ELSEWHERE via synthesis-paired (`docs/sessions/conversation-type-behavior-from-stories/synthesis-paired.md`, 2026-05-08 `Two propagation modes` table) — Story 9 (implicit inheritance: list.deadline propagates as soft member-deadline) + Story 24 (display-only hint: rendered in header, children carry no deadline) both locked. softDueHint derivation covers Story 24 mode. Story 9 implicit inheritance is list-config consumer pattern, not separate derivation. Remaining open piece: HOW a list flags its mode (explicit behavior_config.list.deadline_propagation key vs derive-from-composition) — list-deadline UX scope, NOT S7 Goals scope. Surfaces when list-deadline UX lands (M1-S6.5+ continuation or M2). See Amendment 2026-05-20 §Q5."
open_specifics:
  - "~~Part 2 materialization strategy — genuinely pending S7 walk; Option A is the lean, not the lock~~ — **RESOLVED 2026-05-20 (S7 sprint-start):** Option A (pure registry) default LOCKED; Option D (per-derivation promotion on measured pressure) confirmed as escape hatch. Options B/C/E remain rejected per original ADR. See Amendment 2026-05-20 §Q1."
  - "~~Promotion threshold (50ms vs 100ms p95) — TBD at S7 walk~~ — **RESOLVED 2026-05-20 (S7 sprint-start):** 100ms p95 (user-perception boundary). See Amendment 2026-05-20 §Q2."
  - "~~`appliesTo: BehaviorName[]` union vs intersection semantics when multiple behaviors listed — open sub-question. S6.9 wrap (2026-05-17): re-review gate carries forward to **S6.10 sprint-start dispatch** (no new derivations landed in S6.9 — windowClosed/targetReached/isPaused still deferred per Q1 lock). Forward-plan note filed in `M1-S6.10-prep.md`. Resolution paths unchanged: (a) keep union default if no AND-case surfaces, (b) add `requiresAll: true` flag if one derivation needs intersection, (c) re-litigate default via `/pm-decision-explore` if multiple surface.~~ **RESOLVED 2026-05-17 (S6.10 sprint-start):** shape-union variant locked — `appliesTo: BehaviorName[] | { all: BehaviorName[] }`. Bare array = union (current behavior); `{all: [...]}` = intersection. ~22% of seed catalog wants AND (bound-branches windowClosed/targetReached; listCompletion family). Helper `appliesUnion` → `appliesGate`. See Amendment 2026-05-17 (S6.10 sprint-start) below."
  - "Exact S6.5/S7 split of remaining derivations — S6.8 ships 7 first citizens; S6.9+ ships windowClosed/targetReached/isPaused (bound branches + pause writers); S7 ships (locked 2026-05-20): goalMet (current+past), goalProgressPct (current period), currentStreak, attendance% (thin aggregate helper, not separate derivation), goalsOverdue. Deferred to M2+ (S7 sprint-start lock 2026-05-20): streak lifetime/total, goalProgressPct variants beyond current period, listCompletionState, listCompletionRate, softDueHint (Story 24 display-only mode — built when list-deadline UX lands), defaultVsExplicitRate, propertyInScope membership-tree variant, cycleWindow (build only if a Q3 derivation forces it). propertyInScope membership-tree walk variant deferred per S6.5-prep 2026-05-15 loose lock."
  - "~~`goalProgressPct`, `goalsOverdue`, `streak`, `currentStreak`, `attendance%` — deferred to M1-S7 entry, not seeded~~ — **PARTIALLY RESOLVED 2026-05-20 (S7 sprint-start):** current-period variants of `goalProgressPct` + `currentStreak` + `attendance%` (thin aggregate helper) + `goalsOverdue` land S7 as first citizens. `streak` lifetime/total + non-current-period `goalProgressPct` variants deferred to M2+. See Amendment 2026-05-20 §Q3."
  - "`softDueHint` propagation mode — synthesis-paired (`docs/sessions/conversation-type-behavior-from-stories/synthesis-paired.md`, 2026-05-08 `Two propagation modes` table) locked both modes: Story 9 (implicit inheritance — list.deadline propagates as soft member-deadline) + Story 24 (display-only hint — list.deadline rendered in header, children carry no deadline). `softDueHint` derivation covers Story 24 mode. Remaining open: HOW a list flags its mode (explicit `behavior_config.list.deadline_propagation` key vs derive-from-composition) — list-deadline UX scope, NOT derivation scope. Surfaces when list-deadline UX lands. See Amendment 2026-05-20 §Q5."
  - "`defaultVsExplicitRate` — TS-only, no SQL view yet; data-quality nudges (CSV 4.1) deferred"
  - "SQL view materialization layer in `sqlite-smoke/queries/` exists as eventual cache surface but not yet promoted to production"
  - "Pin candidate: this decision ↔ data-model.md once registry shape is locked (NS-4 interaction)"
  - "~~H3 perf smoke-test pending: child-overlay calendar query at M1 scale (~100s of items, ~10s of materialized overrides per power user). Back-of-envelope acceptable; verify before code phase. (added 2026-05-14)~~ — **RESOLVED 2026-05-17 (S6.8 wrap):** measured 1.32ms p95 over 20 samples (100 parents × 10 overrides × 30-day range) via `src/derivations/__tests__/perf-bench.test.ts`. ~38× headroom under 50ms threshold. NOT a sprint gate; informational only."
  - "~~H4 streak semantics w/ skip — does materialized-and-skipped occurrence count as miss / excused / non-event? Punt to S7 streak spec. (added 2026-05-14)~~ — **RESOLVED 2026-05-20 (S7 sprint-start):** two skip actions ship — 'Won't do' (breaks streak) + 'Excused' (preserves streak) via new `pd-skip_reason` occurrence property (values: 'wont_do' | 'excused' | null). Per-goal `excused_mode_enabled` boolean (default OFF) gates 'Excused' visibility. `currentStreak` derivation branches on skip_reason × goal.excused_mode_enabled. See Amendment 2026-05-20 §Q4."
revisit_at: M2-dogfood
affected_files:
  - "docs/data-model.md#derivations — add S7 first citizens (goalMet, goalProgressPct, currentStreak, attendance% helper, goalsOverdue) to derivations registry section"
  - "docs/data-model.md#property-defs — seed pd-skip_reason property_def (allowed_kinds=[occurrence], type=text, values 'wont_do' | 'excused' | null)"
  - "docs/data-model.md#goals — add excused_mode_enabled INTEGER NOT NULL DEFAULT 0 column"
  - "docs/sessions/M1-S7-prep.md#scope — fill Scope section w/ S7 derivation set + skip-semantic impl + excused_mode_enabled setting + migration plan for pd-skip_reason seed + goals.excused_mode_enabled column"
  - "docs/backlog.md — add Build-when entry 'Configurable excused-reason categories' (M2 candidate; vacation/sick/weather/other)"
north_stars: [1, 2, 4]
---

<!-- HOW TO READ: current state = everything ABOVE the "HISTORY-BELOW" marker.
     Cheapest: grep frontmatter (summary / key_locks).
     Deeper: grep -n HISTORY-BELOW <file>  ->  Read with limit = (markerLine - 1).
     Below the marker is append-only history; read only for "why did this change". -->

> **Writer:** `/pm-decision-explore`. This file was hand-authored to capture the current guess during the deepdive-item-types conversation (2026-05-06) — refine via the skill at S7 entry. Skill manages frontmatter + status transitions from then on.

**Pinned:** 2026-05-06

## What's being decided

Two-part:

1. **Registry pattern.** Should TilesApp formalize "derived item state" (done? streak? overdue? goal-met?) as a first-class concept — a registry of `Derivation<T>` declarations, each pairing a result type with the behaviors it depends on and the sources it reads — rather than letting derivation logic re-emerge ad-hoc across screens?
2. **Materialization strategy.** Pure-on-demand functions vs cached vs materialized read tables vs continuous projections — what's the read-side architecture, and when do we cross from one to the next?

Both parts are now resolved (see Decision). Part 1 (registry pattern) is accepted and shipped; Part 2 (materialization strategy) was walked at M1-S7 entry and locked Option A default + Option D escape hatch (see History 2026-05-20).

## Why now

Surfaced 2026-05-06 in deepdive-item-types conversation while reasoning about what `done` means. User observation: "done" is a calculated property, not a stored field — same shape applies to streak, last-logged, overdue, attendance%, goal-met. Pattern parallels semantic models in the data world (dbt, LookML, Cube.js metric layers) and read-side projections in CQRS.

Forcing function: M1-S7 (Goals) adds at least four new derivations (`currentPeriodCount`, `goalMet`, `goalProgressPct`, `goalsOverdue`) consumed by 3+ surfaces (dashboard rows, item-detail, future widgets). Without a registry, each surface re-implements the math — drift inevitable, behavior changes touch many files, tests scattered.

## Options considered

### A — Lightweight TypeScript registry (no materialization)

- **Shape.** `src/derivations/{name}.ts` per derivation; `index.ts` exports a catalog keyed by name. Each derivation declares `appliesTo: BehaviorName[]`, `dependsOn: ('action_logs'|'goals'|'config'|'memberships')[]`, `compute: (item, ctx) => T`. Pure functions, called on read.
- **Read path.** UI/DAO calls `derivations.done.compute(item, ctx)` etc. Each call hits `action_logs` (or relevant tables) live.
- **NS fit.** NS-1 ✓ (reusable across surfaces), NS-2 ✓ (no extra storage), NS-4 ✓ (state always derived, never mirrored).
- **Tradeoff.** Performance unproven at scale. For an item with 1000+ logs, a "streak over last 90 days" call is O(logs in window). Mitigated by indexes (`idx_action_logs_item_actioned` already exists). Acceptable for M1; revisit when a derivation is on a hot path AND queries get slow.

### B — Cached registry (in-memory, invalidated on write)

- **Shape.** Same registry as A; results cached in a session-scoped Map keyed by `(item_id, derivation_name)`. Cache cleared for an item whenever a new `action_logs` row writes against it (or a goal/membership changes).
- **Read path.** First call computes; subsequent calls in the same session return cached value until invalidated.
- **NS fit.** NS-1 ✓, NS-2 ≈ (cache invalidation logic added), NS-4 ✓ (cache is a read accelerator, not authoritative state — rebuilt from logs on demand).
- **Tradeoff.** Standard cache-invalidation hazards. Subtle bugs when invalidation misses a path (e.g., a goal edit affects `goalMet` but doesn't touch the item or its logs — cache stays stale). Worth it only when measurable read pressure justifies it.

### C — Materialized read table (`item_derived_state`)

- **Shape.** New SQLite table mirroring derived values (`item_id`, `done`, `last_logged_at`, `current_streak`, ...). Maintained via app-layer writes on every event (log write → recompute affected derivations → upsert row).
- **Read path.** UI reads from `item_derived_state` directly; bypasses derivation registry except for cold rebuilds.
- **NS fit.** NS-1 ≈ (registry still owns the formulas), NS-2 ✗ (a whole table for performance not yet proven needed), NS-4 ≈ (mirror is fine if treated as cache, but the mirror itself becomes a thing to maintain — drift hazard).
- **Tradeoff.** Standard CQRS read-model pattern. Best perf at scale. Heavy lift to introduce; rebuild logic must be airtight (or every schema change risks corruption). Not earned in M1.

### D — Hybrid — registry-first, materialize hot paths only

- **Shape.** A as the default; specific derivations promoted to a stored column (on `items`) or a small denormalized side-table when query metrics show pressure. Mirrors CONTEXT §4 promotion rule for `behavior_config` keys.
- **Read path.** Most derivations live; promoted ones read from column/side-table; registry still owns the formula and rebuild logic.
- **NS fit.** NS-1 ✓, NS-2 ✓ (complexity earned per-derivation), NS-4 ✓ (mirrored fields treated as cache, formula-of-record stays in registry).
- **Tradeoff.** Slight overhead deciding when to promote. Promotion path needs convention (likely: identify slow derivation → add column → write trigger via app code → registry's `compute` reads column if present, falls back to formula).

### E — Continuous projection (CQRS-strict)

- **Shape.** Every `action_logs` write fires a projection step that updates a separate read model. Read side never re-derives — only reads projections.
- **NS fit.** NS-2 ✗✗ (huge complexity for an Android app with one user), NS-4 ✓ (writes are the only mutation; reads are pure lookups).
- **Tradeoff.** Industrial-grade pattern. Massively overkill for M1 single-user local-first. Includes for completeness only.

## Decision

**Part 1 — Registry pattern: ACCEPTED.** The registry is the right primitive; without it, derivation logic fragments across UI surfaces. Confirmed needed (user, 2026-05-06); shipped as the programmatic catalog at `src/derivations/index.ts` (see History 2026-05-17 S6.8).

**Part 2 — Materialization strategy: ACCEPTED — Option A default + Option D escape hatch** (locked 2026-05-20; see History). **Option A (pure registry, no materialization)** is the default starting point. Promote to Option D (hybrid — per-derivation promotion to a stored column or denormalized side-table) when a specific derivation shows measurable read pressure (promotion threshold: 100ms p95 in real dogfooding). Option C (full materialized read table) is the next stop only if D's per-derivation promotion proves insufficient. Option B (in-session cache) and Option E (continuous projection / CQRS-strict) rejected — B's invalidation cost rarely beats well-indexed live queries at this scale, E is overkill for single-user local-first M1.

Status: `accepted`.

## Reasoning

- **NS-4 is the load-bearing principle.** "State from events" means the formula is canonical, not the value. Any materialization is a cache, never authoritative. Option A respects this absolutely; D respects it via the promotion convention; C/E require extra discipline to not drift.
- **NS-2 says don't earn complexity until pressure shows up.** SQLite + indexes + ~100s of items + ~1000s of logs (M1 reality) is unlikely to feel slow. Option A is correct *until proven otherwise*.
- **Promotion path must be cheap.** Once Option D is the model, promoting a single derivation is: add column to `items`, add app-side trigger on relevant writes, registry's `compute` falls through to the column if present. This avoids the all-or-nothing trap of Option C.

## Consequences

If accepted (registry + Option A start, D as escape hatch):

- **New top-level dir** — `src/derivations/{name}.ts` + `index.ts` + `types.ts` + `context.ts`. Convention locked at S7 entry.
- **Behaviors-derivations contract** — each derivation declares which behaviors must be present. Adding a new behavior may add new derivations; adding a new derivation can add to existing behaviors' surfaces.
- **Tests live per-derivation.** `done.test.ts`, `streak.test.ts`, etc. Pure-logic Jest unit tests (CR9). Test the formula once; UI consumers trust it.
- **Symmetric catalogs.** `behavior_types` table = "what an item can DO" (write-side). `derivations/index.ts` = "what we can ASK about an item" (read-side). One in DB seed, one in code.
- **Performance budget convention.** When a derivation hits a hot path AND query time exceeds 100ms p95 in real dogfooding (user-perception boundary; locked 2026-05-20, see History), file a promotion ticket. Promotion = add stored column on `items` + app-write trigger + registry fallback. Documented per-derivation in code header.
- **Data-world export path is free.** When this app eventually exports to BI / dbt, derivations port over as semantic-layer measures/dimensions. Same mental model.
- **Reshapes M1-S7 plan.** Goals work introduces the registry as part of the goal-derivation set. Doesn't add a separate "build the registry" sprint — it ships under S7 as scaffolding for goal derivations.

## Initial registry seed (M1-S6.5)

Catalog of inaugural derivations, surfaced from three sources: M1-S6.5-prep §"Derivation views" (post-smoke-test, 2026-05-09); `conversation-friday-logoff-deepdive` handoff (2026-05-08); the original 2026-05-06 deepdive (`done`, `lastLogged`).

TypeScript derivation names (camelCase) are canonical (the formula-of-record per Decision Part 1). Listed alongside each is the corresponding SQL view name (`v_*` prefix) used by the materialization path in `sqlite-smoke/queries/` and the future production cache layer.

| TS derivation | SQL view | Cardinality / inputs | Purpose | Source |
|---|---|---|---|---|
| `lastLogged` | `v_last_logged` | per item; reads `action_logs` w/ `event_type=field_set` AND `property_def_id=pd-tap` | "Xm ago" / last activity timestamp | 2026-05-06 deepdive |
| `done` | `v_done` | per item; reads through `v_effective_property` chain w/ behavior_config fallback | predicate flips on **`complete OR windowClosed OR targetReached`** — three contributors each gating dashboard `WHERE NOT done` filter (`completable` mark, Cluster A `date-bounded` close, Cluster A `count-bounded` target hit). Auto-archive lifecycle event dropped; bound-met cases flow into `done`, not a separate `lifecycle:archived` event. Manual archive (user-driven) still emits `lifecycle:archived` (captures user intent). Predicate EXTENDS w/ child-overlay (multi-hop on recurring parents): if parent has materialized children where `kind='occurrence' AND is_archived=1` for current period, those occurrences contribute to `done` rather than counting as miss. (see History 2026-05-14) | 2026-05-09 smoke test |
| `periodCount` | `v_period_count` | per item per period window; reads `action_logs` w/ `pd-tap` | count of taps in current period (day / week / month) — primary input to goalMet. **Bug fix vs prior sketch:** Monday-of-week off-by-one — replace `date(d, 'weekday 1', '-7 days')` w/ `date(d, '-' || ((cast(strftime('%w', d) as int) + 6) % 7) || ' days')`. | 2026-05-09 smoke test |
| `goalMet` | `v_goal_met` | per item; combines `periodCount` w/ active-goal resolution (window-aware) | does the item meet its goal for the current period? Feeds S7 goal surface. | 2026-05-09 smoke test |
| `cycleWindow` | `v_cycle_window` | per (item, cycle); derives from `scheduled.recurrence` + cycle bounds | "what window does this occurrence belong to?" Underpins aged-out + period rollups. | Friday handoff |
| `windowClosed` | `v_window_closed` | per item per cycle; checks `scheduled.deadline` / `end_date` + now(), AND gates on NOT archived AND NOT complete | is this item's window closed in failure-mode (user was engaged, didn't finish)? Covers stories 9, 20, 24 age-out. **Replaces prior single `agedOut` row** (T5 #1 walk, 2026-05-11): split into windowClosed + targetReached to distinguish failure-mode from success-mode end-states. Gates exclude archived/complete items so analytics for "members of aged-out lists" cleanly exclude voluntary opt-outs (T5 #2). | T5 walk |
| `targetReached` | `v_target_reached` | per item; checks `count_target` reached via `periodCount` (window-less) | did this count-bounded item hit its goal? Covers stories 21, 22 success-mode end-state. **Split from prior single `agedOut` row** (T5 #1 walk, 2026-05-11): distinct emotional state from windowClosed — celebrate success vs neutral on missed window. Same dashboard-hide behavior. | T5 walk |
| `listCompletionState` | `v_list_completion_state` | per list item; `true` if user marked list complete OR every member marked complete by deadline (using `event_at`) | binary completion state of a list cycle. T8 walk verdict #1. | T8 walk |
| `listCompletionRate` | `v_list_completion_rate` | per list item per cycle window; `members_completed_by_deadline / total_members` using `event_at` | completion rate of a list cycle. Aggregates to "completion-rate-by-priority across past Friday-logoff cycles" via `v_list_completion_by_label`. T8 walk verdict #1. | T8 walk |
| (view-only) | `v_list_completion_by_label(template_id, label_axis, window)` | parameterized view; joins `listCompletionRate` per cycle to a label_axis (e.g. Priority) | "completion-rate-by-priority across all Friday-logoff cycles" — story 9 analytics query. T8 walk verdict #2. | T8 walk |
| `parentActiveOn` | `v_parent_active_on(child_id, date)` | per (child item, candidate date); checks if any parent cycle of the direct membership-parent is active on that date | predicate used by `effectiveOccurrences` to filter child rule output by parent bounds (T6 walk verdict #1). Direct-parent-only — multi-level enforcement is via write-time cascade, not chain walk at read. | T6 walk |
| `effectiveOccurrences` | `v_effective_occurrences(item_id, range)` | per (item, date range); rule-generator output + child-overlay (per ADR 0019) filtered by `parentActiveOn` for each candidate | the consolidated helper all callers use to get a child item's visible occurrences (calendar render, analytics, streak, notification scheduling, backfill UI). Wraps pure rule generator + child-overlay + parent-bounds filter so callers can't forget any step. Child-overlay: for each rule-output slot, check `WHERE origin_id=item_id AND kind='occurrence' AND original_slot=date`; use child's pds (shifted time, skip state) if present, else rule output. T6 walk verdict #1. (see History 2026-05-14) | T6 walk |
| `softDueHint` | `v_soft_due_hint` | per item (child of `list+scheduled`); derives via `v_effective_property` w/ propagation mode | implicit deadline inheritance (story 9) vs display-only header hint (story 24). Differentiator currently open (see synthesis-paired "Two propagation modes" table). | Friday handoff |
| `defaultVsExplicitRate` | (no view yet — TS-only candidate) | per (item, property); reads `action_logs.source ∈ {default, user-explicit}` | what % of values on this property were user-set vs defaulted? Surfaces data-quality nudges (CSV 4.1 deferred). | Friday handoff |
| `effectiveConfig` | `v_effective_config(item_id, behavior, key)` | per (item, behavior, config key); 1-hop `origin_id` fallback | collapses dec-0016 lineage property-fallback into a reusable view. Bent for it across 14 smoke-test scenarios — promote to first-class derivation rather than re-derive per call site. | 2026-05-09 smoke test |
| `effectiveProperty` | `v_effective_property(item_id, property_def_id)` | per (item, property_def); membership-tree walk for inherited per_item properties | weekend-deadline-inheritance lookup. Distinct from `effectiveConfig` — that's behavior_config keys; this is item_properties values. allowed_kinds filter: when walking lineage, only consider pds whose `property_defs.allowed_kinds` includes resolving item's `kind`. Prevents pulling parent-only pds (e.g. pd-recurrence) onto kind='occurrence' children. (see History 2026-05-14) | 2026-05-09 smoke test |
| `propertyInScope` | `v_property_in_scope(item_id, property_def_id)` | per (item, property_def); timestamp-aware T2 (descendant inherits ancestor's `field_set` IFF `actioned_at <= descendant.created_at`) | guards against backfilled-after-clone propagation (weekend S11 scenario). Used by `done` rewrite to read inherited values correctly. | 2026-05-09 smoke test |
| `isPaused` | `v_is_paused(item_id, asof_date)` | per (item, asof_date); reads last `event_type='lifecycle'` row w/ `payload.action ∈ {pause_start, pause_end}` ≤ asof | predicate: true iff last pause-related lifecycle event is `pause_start`. Powers notification suppression, dashboard hide/render-distinctly, `lastLogged` skip-paused-windows, calendar render. Added per dec-0012 Option A lock (pause/resume as lifecycle events; zero schema impact). S6.5 first citizen. Auto-resume: DAO emits `lifecycle:pause_end` when scheduled `payload.pause_end_at` time hits; derivation may also short-circuit (treat `now > pause_end_at` as resumed) for read-time accuracy between DAO emissions. | dec-0012 lock 2026-05-14 |

**Goal derivations (added to scope at S7, locked 2026-05-20 — see History):** `goalMet(item, period)`, `goalProgressPct(item)` (current period), `currentStreak(item)`, `attendance%(item, range)` (thin aggregate helper around `goalMet`, not a separate derivation), `goalsOverdue(item)` ship as S7 first citizens. Deferred to M2+: `streak` lifetime/total, `goalProgressPct` variants beyond current period.

**File layout (locked at S6.5 entry):**
- `src/derivations/types.ts` — Derivation<T> shape + Context + DependsOn enum.
- `src/derivations/index.ts` — programmatic registration (per Notes sub-question — declarative vs programmatic resolved as programmatic on the lean that adding a derivation should be one file write w/o touching a manifest).
- `src/derivations/{name}.ts` — one file per derivation. `src/derivations/lib/generateOccurrences.ts` — pure slot helper (daily + weekly; monthly/custom deferred). `types.ts` exports `Derivation<T, Args>` + `DerivContext` + `DbHandle` + `DependsOn` enum + `appliesGate` helper.

**Shipped first citizens (S6.8, see History 2026-05-17 S6.8):** `lastLogged`, `done` (complete branch + child-overlay; `windowClosed`/`targetReached` branches stub to false), `effectiveConfig`, `effectiveProperty` (origin_id walk + allowed_kinds gate), `parentActiveOn`, `effectiveOccurrences` (rule output + child-overlay + parent-bounds filter), `periodCount`. **S6.9+:** `windowClosed`, `targetReached` (bound branches of `done`), `isPaused` (blocks on lifecycle:pause writers). **S7 (Goals):** `goalMet`, `goalProgressPct`, `currentStreak`, `attendance%` (helper), `goalsOverdue`. `propertyInScope` resolved to render-time-join-only (no separate derivation) per S6.5-prep 2026-05-15 loose lock.

**`appliesTo` semantics (locked 2026-05-17 S6.10, see History):** bare array `appliesTo: ['scheduled']` = union (item matches if it has ANY listed behavior; `[]` = universal); shape variant `appliesTo: { all: [...] }` = intersection (matches iff item has ALL listed behaviors). `appliesGate(item, derivation)` dispatches on shape. Bound-branch derivations (`windowClosed`, `targetReached`) and the listCompletion family use the `{all: [...]}` form.

**Materialization:** all derivations ship as Option A (pure registry, no materialization). SQL views in `sqlite-smoke/queries/` exist as the eventual cache surface, but the TS derivation is canonical; views are an implementation choice for hot paths, not a parallel source of truth. Promotion (Option D) per-derivation triggers from measured pressure (>100ms p95 in real dogfooding), not pre-emptive.

## Notes

- Source: `docs/sessions/conversation-deepdive-item-types/running.md` (2026-05-06).
- Pattern parallels: dbt semantic layer / LookML / Cube.js metric layer (data world); CQRS read models / projections (event-sourcing); selectors (Redux); computed properties (Vue/Ember); derived attributes (Rails).
- Forward-plan note added to `docs/sessions/M1-S7-prep.md` to surface this at S7 entry.
- Pin candidate: this decision ↔ `data-model.md` once registry shape is locked (interaction with NS-4 invariant).
- Origin sub-questions, all now resolved: registration is programmatic (resolved 2026-05-11, per Initial registry seed §"File layout"); promotion threshold is 100ms p95 and `appliesTo` is shape-union (both locked — see History); declarative-vs-programmatic and union-vs-intersection no longer open.
- Catalog evolution: `agedOut` split into `windowClosed` + `targetReached` (T5 #1, 2026-05-11); `listCompletionState`, `listCompletionRate`, `v_list_completion_by_label` added (T8 #1+2); `parentActiveOn`, `effectiveOccurrences` added (T6 #1); view renames `v_aged_out` → `v_window_closed` + `v_target_reached`. T3-T8 walks closed in `conversation-friday-logoff-deepdive`.

<!-- HISTORY-BELOW :: current state ends above this line -->
## History
(append-only, newest last)

## Amendment 2026-05-14 — derivations extend for child-overlay + allowed_kinds

Surfaced in side-quest conversation `occurrence-as-item-reframe` sessions 1+2 + session 3 audit grenades #1-2 (2026-05-13/14). User walked the per-occurrence-data primitive question; resolved via occurrence-as-items-row model (each occurrence = own `items` row w/ `kind='occurrence'` + `origin_id=parent`, DAO-identical to single-event item). Promoted to ADR 0019 (status accepted, 23 key_locks). Three derivations in the seed catalog must EXTEND to handle the new model — without these extensions, calendar render, dashboard filtering, and lineage property reads all break silently on recurring parents with materialized children.

**1. `effectiveOccurrences(item_id, range)` EXTENDS w/ child-overlay.**

- **Old shape:** rule-generator output filtered by `parentActiveOn` for each candidate slot.
- **New shape:** rule-generator output + materialized children overlay. For each rule-output date in range, check `WHERE origin_id=item_id AND kind='occurrence' AND original_slot=date` — if materialized child exists, use child's properties (shifted time via `pd-scheduled_at`, skip state via `is_archived`, etc.); else use rule output. `parentActiveOn` filter still applies on top.
- **Pseudocode:**
  ```ts
  effectiveOccurrences(item_id, range): Occurrence[] {
    const ruleSlots = generateFromRule(item_id, range);              // dec-0013 §"v_effective_occurrences"
    const children = sql`SELECT * FROM items
                         WHERE origin_id = ${item_id}
                           AND kind = 'occurrence'
                           AND original_slot BETWEEN ${range.start} AND ${range.end}`;
    return ruleSlots
      .map(slot => children.find(c => c.original_slot === slot.date) ?? slot)
      .filter(o => parentActiveOn(o.id ?? item_id, o.date));
  }
  ```
- **Read cost:** one additional indexed lookup on `(origin_id, original_slot)` per rule-output slot. Mitigated by composite index per dec-0016 amendment §10 (`idx_items_origin_id` + UNIQUE on `(origin_id, original_slot) WHERE kind='occurrence'`). H3 smoke-test pending before code phase (added to open_specifics).

**2. `effectiveProperty(item_id, property_def_id)` EXTENDS w/ allowed_kinds filter.**

- **Old shape:** membership-tree walk for inherited per_item properties; 1-hop `origin_id` fallback (and lineage walk for descendants).
- **New shape:** when walking lineage, only consider pds whose `property_defs.allowed_kinds` JSON includes the resolving item's `kind` value. Prevents pulling parent-only pds (e.g. `pd-recurrence` on a recurring parent — `allowed_kinds=[regular]`) onto `kind='occurrence'` children where they don't apply.
- **Why it matters:** without this filter, an occurrence-child querying for `pd-recurrence` would 1-hop fall back to parent and read the rule — semantically nonsense (the occurrence IS one slot in that rule, not subject to it). Filter prevents the bug class entirely.
- **Pseudocode:**
  ```ts
  effectiveProperty(item_id, pd_id): Value | null {
    const item = sql`SELECT kind FROM items WHERE id = ${item_id}`;
    const pd = sql`SELECT allowed_kinds FROM property_defs WHERE id = ${pd_id}`;
    if (!JSON.parse(pd.allowed_kinds).includes(item.kind)) return null;
    // ... rest of lineage walk unchanged
  }
  ```

**3. `done` predicate EXTENDS w/ child-overlay (multi-hop on recurring parents).**

- **Old shape:** `complete OR windowClosed OR targetReached` — single-item evaluation.
- **New shape:** on recurring parents (those w/ kind='regular' AND `pd-recurrence` set), must also consider materialized children's skip state. If parent has children where `kind='occurrence' AND is_archived=1` (skip), those occurrences flow into the `done` calculation for the current period rather than counting as miss.
- **Why it matters:** dashboard "what's open" filter on a recurring item should hide it when the current period's occurrence is skipped (user excused themselves). Without child-overlay, parent's `done` stays false (parent itself isn't archived) — recurring item stays on dashboard even though its current cycle is excused.
- **Audit findings (session 3 grenade #1):** single-hop → multi-hop. Performance: 1 additional query per recurring parent on dashboard render. Acceptable per H3 back-of-envelope (~100s of items, ~10s of materialized overrides per power user); verify in smoke test.

**Implication:** key_locks updated (3 new lines added; seed catalog table rows annotated below). Migration 011+ (M1-S6.5 dispatch) implements these derivation extensions. Per Part 2 still-PENDING materialization strategy: derivations stay Option A (pure registry); promotion to Option D triggers only if measured read pressure surfaces.

**Out of scope of this amendment** (separately tracked):
- ADR 0019 itself — source of truth.
- dec-0014 amendment for cardinality drop + payload extension + storage unification + pd-logged_at collapse.
- dec-0016 amendment for `kind` enum + Path B+C templates + materialize_occurrence.
- dec-0018 amendment for `target_occurrence_id` correlation reframe — deferred to M1-S8 dispatch.
- H4 streak semantics w/ skip — punt to S7 streak spec (added to open_specifics).

## Amendment 2026-05-17 — S6.8 sprint-wrap (Part 1 first citizens shipped)

S6.8 (Derivations scaffold + first views) shipped 13 commits 4b2b5fc..a077471 implementing Part 1 of this ADR. Plan: `docs/superpowers/plans/2026-05-17-m1-s6-8-derivations-scaffold.md`. Q1-Q4 sprint-start locks recorded at `docs/sessions/M1-S6.8-prep.md` Resolved decisions section now formalized here.

**Q1 — First-citizen registry (7 shipped).**

Of the 10 derivations originally locked as "S6.5 first citizens" in this ADR, 7 ship in S6.8:

| Derivation | Status | Notes |
|---|---|---|
| `lastLogged` | shipped | Most-recent pd-tap field_set actioned_at. Returns null on parent (occurrence-only pd-tap; UI walks children for parent-aggregate timing). |
| `done` | partial | Complete branch (via `effectiveProperty('pd-complete')`) + child-overlay multi-hop. `windowClosed`/`targetReached` branches stub to false until S6.9+. |
| `effectiveConfig` | shipped | 1-hop `origin_id` fallback per dec-0016 lineage rule. Universal (`appliesTo: []`). |
| `effectiveProperty` | shipped (origin_id only) | `origin_id` chain walk + `allowed_kinds` gate. Membership-tree walk deferred per S6.5-prep 2026-05-15 loose lock (parent-list properties surface via render-time join, not stored child inheritance). |
| `parentActiveOn` | shipped | Direct membership parent active-on-date predicate. No-parent items trivially active. Inclusive bounds. |
| `effectiveOccurrences` | shipped | Rule output (via `generateOccurrences`) + child-overlay + `parentActiveOn` filter per Amendment 2026-05-14 + T6 walk. `appliesTo: ['scheduled']`. |
| `periodCount` | shipped | day/week/month windows with Monday-of-week math fixed per S6.5-prep bug fix. JS mirror: `(dow + 6) % 7`. Promoted from S7-deferred. |

**Deferred to S6.9+:**
- `windowClosed`, `targetReached` — bound branches of `done`. Land alongside or shortly after S6.9 UI object storage; needed before `done`-on-dashboard becomes a real consumer.
- `isPaused` — blocked on lifecycle:pause writers landing (dec-0012). Read-side stub exists in seed catalog; no writer yet.
- `propertyInScope` — membership-tree walk variant of `effectiveProperty`. Loose-locked to render-time-join-only path per S6.5-prep 2026-05-15; may not need a separate derivation if join pattern proves sufficient.

**Supporting:** `src/derivations/lib/generateOccurrences.ts` — pure helper (daily + weekly only; monthly/custom deferred). `src/derivations/types.ts` exports `Derivation<T, Args>` + `DerivContext` + `DbHandle` + `DependsOn` enum + `appliesUnion` helper. `src/derivations/index.ts` programmatic catalog wired with all 7 first citizens.

**Tests:** pure-logic Jest units against `better-sqlite3` in-memory DB per CR9. Test infra reuses `src/db/__tests__/testDbHelper.ts` (`freshMigratedDb`, `betterSqliteAsExpoApiAdapter`). One `*.test.ts` per derivation + `lib/generateOccurrences.test.ts` + `index.test.ts` + `perf-bench.test.ts`. All green at HEAD a077471.

**Q2 — `appliesTo` union semantics locked default.**

Item matches a derivation if it has ANY listed behavior. Empty `appliesTo: []` = universal. Implemented as `appliesUnion(item, derivation)` helper in `types.ts`. Forward-planned gate at `docs/sessions/M1-S6.9-prep.md` 2026-05-17 Forward-plan note — re-review before S6.9 implementation; if an AND-semantic case surfaces (no concrete example yet from S6.8 first citizens), options are: (a) keep union if no AND case appears; (b) add `requiresAll: true` per-derivation flag; (c) re-litigate the default via `/pm-decision-explore`.

**Q3 — TS-only confirmed; no SQL `v_*` materialization.**

Per the original key_lock "TypeScript derivation names (camelCase) are canonical formula-of-record; SQL `v_*` views are an impl choice for hot paths." S6.8 ships zero SQL views. `sqlite-smoke/queries/` untouched this sprint. Option D escape hatch (per-derivation promotion to a stored column or side-table) remains available but unused. Trigger for promotion stays "measured pressure," not pre-emptive.

**Q4 — H3 perf smoke-test measured.**

`effectiveOccurrences` over the synthetic dataset (100 recurring parents × 10 materialized overrides each, 30-day range) measured at **1.32ms p95 over 20 samples** via `src/derivations/__tests__/perf-bench.test.ts` (commit bde0cec). ~38× headroom under the 50ms threshold. NOT a sprint gate — test passes regardless; only logs a warning if threshold misses. Real-device timing on Android may differ but back-of-envelope target is cleared. Resolves the `H3 perf smoke-test pending` open_specific from Amendment 2026-05-14.

**Rebuild canary phase 3.**

`src/db/__tests__/rebuildCanary.test.ts` extended with a phase 3 describe block testing the read-side invariant: derivations are pure functions of the log + cache; recomputing them after a full `action_logs` replay must produce identical values. Snapshot 5 derivation outputs + catalog size, wipe `item_properties` for the test item, replay `field_set` rows via the phase-1 loop, re-snapshot, assert equality. Green at commit a077471. Proves Option A "state from events" invariant at the read boundary.

**Implication for ADR status:**

Decision stays `status: open` for Part 2 (materialization strategy) walk at S7 entry. Part 1 (registry pattern) now operates as accepted-in-practice via the shipped catalog. Pin date `2026-05-06` keeps (Part 2 still pending). No `revisit_at` change — the trigger remains S7 entry. ~~`H3 perf smoke-test pending`~~ resolved in open_specifics (marked above).

**Out of scope of this amendment** (separately tracked):
- pd-complete seed migration_012 → forward-planned to M1-S6.9-prep.md (real done.ts:24-28 reads both value_text==='true' and value_num===1; canonical type TBD at S6.9 dispatch).
- S6.9 forward-plan note for `appliesTo` review gate — already filed at M1-S6.9-prep.md.
- Bound-branch derivations (windowClosed/targetReached) — S6.9 scope per Q1 lock.
- Part 2 materialization strategy — genuinely pending S7 walk.

## Amendment 2026-05-17 — S6.10 sprint-start (`appliesTo` semantics shape-union variant)

Surfaced via M1-S6.10 sprint-start `/pm-decision-explore` walk per the forward-plan gate filed at `docs/sessions/M1-S6.9-prep.md` and re-filed at `docs/sessions/M1-S6.10-prep.md`. Gate carried forward through S6.9 (zero new derivations shipped) and triggered at S6.10 dispatch per `docs/superpowers/specs/2026-05-17-m1-s6-10-audit-output.md` F2 row. Resolves the Q2 union-default open question — supersedes S6.8 wrap Q2 lock.

**Locked change — `appliesTo` shape-union variant:**

```typescript
type Derivation<T, Args = []> = {
  // ...
  appliesTo: BehaviorName[] | { all: BehaviorName[] };
};
```

- **Bare array** `appliesTo: ['scheduled']` = union semantics. Item matches if it has ANY listed behavior. Empty array `[]` = universal. Matches S6.8 Q2 lock for all currently shipped derivations.
- **Shape variant** `appliesTo: { all: ['date-bounded', 'scheduled'] }` = intersection. Item matches iff it has ALL listed behaviors. Used by bound-branch derivations.
- **Helper rename** `appliesUnion(item, derivation)` → `appliesGate(item, derivation)` in `src/derivations/types.ts`. New helper dispatches on shape: array → union check, object → all-of check. ~6 LOC extension.

**Why shape-union over alternatives:**

Seed-catalog audit (18 derivations + 1 view) at S6.10 dispatch:
- ~10/18 universal `appliesTo: []` — semantics moot (lastLogged, done, effectiveConfig, effectiveProperty, parentActiveOn, isPaused, propertyInScope, etc).
- ~4/18 want intersection: `windowClosed` (needs `date-bounded` AND `scheduled` to read `scheduled.deadline`); `targetReached` (needs `count-bounded` AND `countable`); `listCompletionState` + `listCompletionRate` (need `list` AND `scheduled` for clone-per-cycle case).
- ~4/18 single-behavior (effectiveOccurrences, softDueHint, defaultVsExplicitRate, periodCount) — semantics moot.

Alternatives walked:
- **(a) keep union, internal compute handles partial cases** — pushes per-derivation gate logic into each `compute` body; fragments intent across files.
- **(b) `requiresAll: true` flag** — adds adjacent line to type; semantic spread across two type fields.
- **(c) flip default to intersection w/ `unionFallback: true`** — breaks ~14/18 derivations that want union; backward-noisy.
- **(d) split into `AnyOfDerivation` + `AllOfDerivation` types** — doubles type machinery, test harness, catalog buckets to serve 22% minority.
- **(e) shape-union variant (LOCKED)** — one type. Semantic declared inline at the call site. Pulls (d)'s clarity into (b)'s footprint. ~6 LOC for `appliesGate` helper.

**NS fit:** NS-1 ✓ (one derivation primitive). NS-2 ✓ (intersection earned per-use, no flag clutter for the majority case). NS-3-adjacent ✓ (catalog reads honestly at declaration site — `{all: ['date-bounded','scheduled']}` is self-documenting at registration).

**Implication:**
- key_locks updated (Q2 union-default superseded; new shape-union lock added).
- open_specific "appliesTo union vs intersection" RESOLVED.
- S7 bound-branch derivations (`windowClosed`, `targetReached`) declare `appliesTo: { all: [...] }` at registration.
- listCompletion family (S7) lands with `appliesTo: { all: ['list', 'scheduled'] }`.
- No data migration (registry is code-side; pure type extension).
- S6.10 implementation: rename `appliesUnion` → `appliesGate`, extend gate to dispatch on array vs object shape, update existing 7 first citizens (no semantic change — all currently use bare-array form).

**Out of scope of this amendment** (separately tracked):
- Bound-branch derivations themselves (windowClosed, targetReached) — S7 scope per dec-0013 Q1 lock (deferred to S6.9+; landing-sprint TBD).
- Re-registering S6.8 first citizens — semantics unchanged (all use bare-array form).
- Part 2 materialization strategy — still pending S7 walk per Decision Part 2.

## Amendment 2026-05-20 — S7 sprint-start walk (Part 2 locked + 4 sub-questions resolved)

Surfaced via M1-S7 `/pm-sprint-start` walk on 2026-05-20. Five open sub-questions from prior amendments + original open_specifics walked sequentially. Part 2 (materialization strategy) genuinely-pending since 2026-05-06 origin now LOCKED. ADR moves `status: open` → `status: accepted`. Pin date 2026-05-06 retained as historical marker (terminal status auto-unpin per pinning convention).

**Q1 — Part 2 materialization strategy: LOCKED Option A default + Option D escape hatch.**

Confirms the working proposal logged in Decision Part 2 since 2026-05-06. Option A (pure registry, no materialization) is the default starting point; Option D (per-derivation promotion to stored column or denormalized side-table when measured read pressure surfaces) is the named escape hatch. Options B (in-session cache), C (full materialized read table), E (continuous projection / CQRS-strict) remain rejected per original ADR reasoning.

Evidence supporting the lock: S6.8 wrap (Amendment 2026-05-17) H3 bench measured `effectiveOccurrences` at 1.32ms p95 over 20 samples (100 parents × 10 overrides × 30-day range) — ~38× headroom under prior 50ms threshold. No measured pressure has surfaced. Real-device dogfood (M1-S7+) is the next signal source; `revisit_at: M2-dogfood` set.

**Q2 — Promotion threshold: LOCKED 100ms p95.**

Resolves prior `Promotion threshold (50ms vs 100ms p95) — TBD at S7 walk` open_specific. When a derivation on a hot path exceeds 100ms p95 in real dogfooding, file promotion ticket per Option D path:

1. Add stored column on `items` (or denormalized side-table if multi-column).
2. Add app-side trigger on relevant writes (typically `action_logs` insert handlers).
3. Registry's `compute` falls through to column if present; falls back to formula if NULL/missing.

100ms picked over 50ms because the perceptible-lag boundary is the load-bearing signal — false-alarm cost of 50ms (catches marginal slowdowns that don't matter to UX) exceeds the catch-rate gain at this scale. NS-2 (earn complexity) tilts toward "promote when user feels it, not when test instrumentation flags it."

**Q3 — S7 derivation split LOCKED.**

S7 (Goals) ships these derivations as first citizens. UI surfaces named for plan continuity (NOT derivation registry concerns; placement only):

| Derivation | Shape | UI consumer |
|---|---|---|
| `goalMet(item, period)` | per (item, period); reads `periodCount` + active-goal resolution (per-period evaluation; window-aware) | Header chip on Item Detail; dashboard tile; **calendar look-back history (computable for past periods)** |
| `goalProgressPct(item)` | per item, current period; `periodCount / goal.target` | Goals tile mini-dashboard progress bar; dashboard tile progress visual |
| `currentStreak(item)` | per item; consecutive periods w/ `goalMet=true`; branches on skip semantics per Q4 | Goals tile mini-dashboard (Habit-intent chrome per ADR 0015) |
| `attendance%(item, range)` | per (item, range); thin aggregate of `goalMet` over range — NOT a separate derivation, query helper around repeated `goalMet` evaluations | Goals tile mini-dashboard "total %" metric |
| `goalsOverdue(item)` | per item; reads past-period `goalMet=false` rows excluding current period | Dashboard "what's behind" filter |

**Goals tile (Item Detail) shape this sprint** (simple v0; polish deferred):
- Mini-dashboard inside (currentStreak + attendance% + most-recent goalMet)
- Cycles between multiple goals if item has more than one (e.g. daily + weekly + Disney override)
- Tap tile → full breakdown screen (deeper history / per-period grid)
- Original goal value visible in tile body

**Deferred (stay open_specific) unless a Q3 derivation forces them mid-implementation:**
- `streak` lifetime / total (vs `currentStreak`) — punt to M2+ analytics
- `goalProgressPct` variants beyond current period — punt to M2+ (period-snapshots in calendar)
- `listCompletionState`, `listCompletionRate` — not Goals scope
- `softDueHint` — Story 24 mode; build when list-deadline UX lands (see Q5)
- `defaultVsExplicitRate` — separate open_specific; data-quality nudges (CSV 4.1) deferred
- `propertyInScope` — render-time join sufficient per S6.5-prep 2026-05-15 loose lock
- `cycleWindow` — build only if a Q3 derivation needs it during impl

**Q4 — Streak semantics w/ skip: TWO skip options + per-goal toggle. (Resolves H4 open_specific.)**

Per Habit-intent value-add per [dec-0015](0015-intent-routine-tracker-habit-split.md), streak chrome lives on Habit-intent items (and on Tracker/Routine items with goals attached, per Q3 UI plan — generic goals-tile, not Habit-exclusive). Two distinct skip actions ship at the occurrence level:

- **"Won't do"** — user explicitly declines this occurrence. Streak BREAKS (treated equivalent to miss). Always available in occurrence quick-actions / long-press.
- **"Excused"** — user excuses self from this occurrence (sick / traveling / out-of-hands). Streak PRESERVES (occurrence treated as non-event for streak calculation; previous streak count continues unbroken across the excused period). Available only when goal-level setting `excused_mode_enabled` is ON.

**Per-goal setting** `excused_mode_enabled` (boolean, default `false`). When ON, "Excused" quick-action appears in occurrence long-press / quick-actions; when OFF, only "Won't do" exists. Toggle lives in Goal Editor surface (per Q3 UI plan — full breakdown screen).

**Storage:**

- New property_def `pd-skip_reason` — `allowed_kinds=[occurrence]`, type=text (or enum if S7 introduces enum pds; impl pick at plan-step). Values: `'wont_do'` | `'excused'` | `null`. Seeded via S7 migration.
- New column on `goals` table: `excused_mode_enabled INTEGER NOT NULL DEFAULT 0` (SQLite boolean = INTEGER 0/1). Migration appends per CR5.

**Streak derivation logic (pseudocode):**

```
currentStreak(item):
  goal = activeGoal(item, now)
  excusedEnabled = goal?.excused_mode_enabled ?? false
  streak = 0
  for each period back from current (most-recent first):
    skip_reason = pd-skip_reason value on occurrence for this period (or null)
    if skip_reason === 'excused' AND excusedEnabled:
      continue   // non-event; streak unaffected, walk continues
    if skip_reason === 'wont_do':
      break      // explicit fail; streak ends
    if goalMet(item, period) === false:
      break      // missed; streak ends
    streak++
  return streak
```

**Polish backlogged** (M2 candidate): configurable reason categories on `excused` (vacation / sick / weather / other / custom-text). Surfaces from dogfood pattern if "Excused" usage clusters cleanly into categories. S7 ships flat-enum.

**Q5 — softDueHint propagation mode: RESOLVED-ELSEWHERE.**

Synthesis-paired (`docs/sessions/conversation-type-behavior-from-stories/synthesis-paired.md`, 2026-05-08 "Two propagation modes" table) locked both propagation modes:

- **Story 9 (Friday logoff list)** → **implicit inheritance** — `list.deadline` propagates as soft member-deadline (members semantically inherit parent's deadline; affects `done` / overdue derivations).
- **Story 24 (project organizing)** → **display-only hint** — `list.deadline` rendered in header only; children carry no deadline (UI hint only).

`softDueHint` derivation = covers Story 24's display-only mode. Story 9's implicit inheritance mode is a list-config consumer pattern (member items resolve effective deadline via `effectiveProperty` walk into parent list's `behavior_config.list.deadline`), not a separate derivation.

**Remaining open** (carries forward in open_specifics): HOW a given list flags which mode it's in — explicit `behavior_config.list.deadline_propagation` key (`'inherit'` | `'hint'`) vs derive-from-composition (e.g. `list + scheduled + reusable_template=true` → inherit mode; `list + date-bounded` → hint mode). Per friday-logoff-deepdive handoff (2026-05-11): "user call" still TBD. NOT S7 Goals scope; surfaces when list-deadline UX work lands (M1-S6.5+ continuation or M2).

**Implication for ADR status:**

- `status: open` → `status: accepted`. Part 2 LOCKED. Part 1 was already accepted-in-practice via S6.8 wrap.
- `revisit_at:` set to `M2-dogfood` — real-use signal triggers promotion-pressure review per Option D path.
- Pin date 2026-05-06 retained as historical marker (terminal status auto-unpin per pinning convention).
- `affected_files:` added (mandatory per writer template; not on file pre-amendment).
- Frontmatter `summary` appended w/ Amendment 2026-05-20 one-line synopsis.

**Out of scope of this amendment** (separately tracked):

- S7 implementation plan — handled by sprint-start Step 3 sketch (continuation; not derivation-spec concern).
- Migration numbering for `pd-skip_reason` + `goals.excused_mode_enabled` — resolved at plan dispatch (next sequence after migration 018).
- Goal Editor UI design — sprint-start Step 3.5 design mapping covers it.
- List-mode-flag mechanism for Story 9/24 propagation differentiator — open_specific carries forward to list-deadline UX work.
