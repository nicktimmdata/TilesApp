# Debate: Drop `loggable` from the behavior catalog

> **Agent B position paper.** Adversarial. Not consensus. Counter-position lives in `debate-loggable-keep.md` (Agent A).

---

## 1. Position

`loggable` should be **dropped** from `behavior_types`. Post dec-0014 + dec-0015 + dec-0013, every signal it carries is already produced by primitives the schema has already earned. Keeping it is catalog bloat that violates NS-1 (reusable/modular) and NS-2 (earn complexity) at the exact moment we are renaming and reshaping the catalog — the cheapest possible moment to delete it.

---

## 2. Why redundant

Walk the four things `loggable` is claimed to provide. Every one is already carried by a different primitive that exists *for an independent reason*.

**(a) "This item writes `action_logs` events."** Per dec-0014 write-path invariant (`docs/decisions/0014-item-property-storage-architecture.md` §"Write-path invariant", lines 71): **every** item state change writes an `action_logs` row, transactionally. Items writing logs is not a *behavior* — it is the universal write path. Notes, Lists, Templates, archived items: all of them write `field_set` / `lifecycle` / `status_change` events. `loggable` as "this item writes events" is a tautology in a B′ world.

**(b) "Counts work on this item."** The `periodCount` derivation (`docs/decisions/0013-derivations-registry.md` line 100) reads `action_logs WHERE property_def_id='pd-tap'`. `pd-tap` is **auto-emitted by the DAO on every user occurrence-action** (dec-0014 line 92, §"Resolved refinements" #2; S6.5-prep DAO rewires line 105: *"DAO writes one `field_set` row per property being set, ALWAYS including a `pd-tap` row"*). Count works on any item the user has tapped. Zero dependence on a `loggable` flag.

**(c) "lastLogged works on this item."** `lastLogged` reads the same `pd-tap` stream (dec-0013 line 98). Same auto-emit. Same independence.

**(d) "Tap-to-log UX surface."** This is the interaction model from dec-0003, not a behavior gate. The gesture model (CLAUDE.md §Design: two-tap-to-act, long-press = quick-details, NFC = right-half tap) applies to any non-list, non-navigational tile. The decision "is this tile tappable to log" can be derived from "does it have a behavior that *isn't* purely structural" — i.e., the **absence** of `list`/`navigation-only` is the gate, not the presence of `loggable`.

**(e) "Per-log fields belong here."** Per-log fields are `property_defs` with `cardinality=per_event` (dec-0014 line 78, §"Resolved refinements" #1). They attach via `behavior_types.optional_properties` *on whichever behavior actually carries them* (e.g. on `completable` for routine-as-tracker, or directly on the new tracker/habit primitive). The container doesn't need to be `loggable`.

Stack these and `loggable` adds no signal of its own. It is a label for "the item participates in the write path" — which is now universal.

---

## 3. Concrete examples (3+ items where outcome falls out without `loggable`)

**Tracker — migraine (story 10).** Matrix row says "loggable + per-log fields" with intent=tracker. Drop `loggable`: item has `intent=tracker` (dec-0015) + `behavior_types.optional_properties=["severity","aura","trigger","dose","mood"]` declared on whichever behavior carries the capture form (or on a new minimal `tracker` behavior that exists only to advertise optional_properties). Tap-to-log still works — DAO emits `pd-tap` + the per_event property field_set rows under one `occurrence_id`. `lastLogged`, `periodCount`, `goalMet` all derive from `pd-tap`. **Nothing changes in behavior. The `loggable` row is a no-op.**

**Habit — water 8x/day.** "loggable + per-log fields, intent=habit." Same shape. The `intent=habit` property (dec-0015 §Decision, line 53) is the discriminator that lights up streaks/accountability — not the presence of `loggable`. Goals attach to the item via the `goals` table; `goalMet` reads `pd-tap` count vs goal target. Drop `loggable`: literally identical user behavior.

**Routine — antibiotic 2x/day with completable + scheduled (story 20).** CONTEXT.md §4 currently lists Routine as `scheduled + completable (+ loggable for archive)`. The "+ loggable for archive" clause is exactly the smell: `loggable` is being bolted on *purely to make the item show up in history*. But history is auto-emitted (`pd-tap` on every dose-tap; `status_change` on each completion). The archive surface is `WHERE item_id=X ORDER BY actioned_at`. **`loggable` is decorative here.** Drop it, history still renders.

**Note item (CSV 2.1).** Currently NOT `loggable` — but the user does edit it, and each edit writes `field_set` events on `pd-note` (per dec-0014). Notes already participate in the event stream. Either Notes are `loggable` (in which case `loggable` means nothing distinguishing) or Notes are not `loggable` and the line is drawn by *whether tapping the primary tile fires `pd-tap`*. That line is **already** drawn by the absence of `list` behavior + the presence of a non-structural surface — no `loggable` row needed.

**Lifetime aggregate parent (story 23).** A list-item that aggregates child courses. Today it would not be `loggable`. After drop: still not. The fact that *we don't need to do anything* to keep this case correct is the proof — the catalog row was carrying no load.

---

## 4. What breaks if KEPT

**(a) "Every item is loggable" semantics rot.** With the write-path invariant + auto `pd-tap`, every interactive item participates in the log. The behavior catalog now contains a row whose semantic is "this thing writes events," which describes everything. NS-3 hazard: a developer reading the catalog sees `loggable` and thinks "ah, only some items log" — wrong. The model lies.

**(b) Catalog bloat at the exact moment we are pruning it.** S6.5 already deletes `checklist` (now `pd-checklist` per dec-0014 Notes) and `countable` is "collapse decision deferred — surfaces during code walk" (S6.5-prep line 132). The pattern is clear: behaviors that are really just config/property data are being demoted out of `behavior_types`. `loggable` is the next domino. Keep it = stop the pruning momentum half-way and leave the catalog incoherent.

**(c) Three-way ambiguity with `intent`.** dec-0015 makes `intent` (tracker / habit) the discriminator for surface affordances. `loggable` then carries nothing — it's "always present alongside intent." Two flags for one fact. NS-1 violation.

**(d) `behavior_config` sprawl for a no-op.** `behavior_types(name="loggable")` will need `default_config`, `schema`, `ui_schema`, `required_properties`, `optional_properties` — all of which will end up either empty or duplicated by what `tracker`/`habit` primitive would carry anyway. Empty schemas in a typed registry are a code-smell, not zero-cost.

**(e) "+ loggable for archive" gymnastics.** Routines bolt `loggable` just to surface history. This is exactly the *premature complexity* NS-2 warns against — a behavior added not because the item needs the mechanic but because the *display* path is gated wrong. Fix the display path (read `action_logs` on any item) and the bolt-on disappears.

**(f) Test/seed/migration cost.** Migration 006 must INSERT the renamed `loggable` row, seed its `default_config` + `optional_properties` JSON, write a `behavior_types` UI fixture, and add at least one Jest test for "loggable resolver merge." All of that disappears if we delete the row instead of renaming `recurring_habit → loggable`.

---

## 5. Alternative carriers

| What `loggable` claimed to signal | Alternative carrier | Migration cost |
|---|---|---|
| "Item writes events to `action_logs`" | dec-0014 write-path invariant (universal). | None — already locked. |
| "Counts work on this item" | `pd-tap` auto-emit (dec-0014) + `periodCount`/`goalMet` derivations (dec-0013). | None — already locked. |
| "lastLogged works" | `pd-tap` + `lastLogged` derivation. | None. |
| "Tap-to-log gesture is bound to this tile" | Gesture-model rule: bound iff item lacks `list` behavior (or other navigation-only role). One predicate. | Trivial: one condition in tile renderer / DAO write entrypoint. |
| "Per-log fields capture surface" | `behavior_types.optional_properties` on whichever behavior actually owns the surface — `completable` for routines-as-trackers, or a single new minimal `trackable` behavior if a row is genuinely needed (last resort). | Either zero (use existing behaviors) or migration 006 swaps `loggable` → `trackable` w/ tightly scoped semantics ("declares per-log capture form"). Same migration slot — net zero. |
| "Item shows up in history view" | `SELECT * FROM action_logs WHERE item_id=X` — works for any item with at least one row. | None. |
| "intent=tracker / intent=habit affordances" | dec-0015 `intent` property. | None — already locked. |
| "Archive needs history visible" | Same query as history. `is_archived` flag + log query. | None. |

Net migration cost of dropping `loggable`: **negative** (we delete a row from the migration-006 INSERT list, delete a schema-resolver branch, delete a test). The only thing to retire is the literal `loggable` string in the matrix / CONTEXT.md primitives table — and S6.5 was going to rewrite that section anyway (line 128: "Behavior catalog reshape").

---

## 6. NS / CR fit

**NS-1 (reusable/modular).** Drop wins decisively. The "loggable" notion collapses into the universal write path (one mechanism) + per-event property_defs (one mechanism). Keep = two parallel ways to describe "this item participates in logging."

**NS-2 (earn complexity).** Drop wins. Pressure on `loggable` as a distinct row: zero. Every claimed responsibility has been absorbed elsewhere. Per NS-2 tension test "we might want this later" — `loggable` is exactly that: a row kept because a future behavior *might* want to attach optional_properties to it. Premature.

**NS-3 (user mental model wins).** Drop wins. User says "tracker" or "habit" (dec-0015); user never says "loggable." Code-side concept that doesn't map to a user utterance is exactly what NS-3 flags.

**NS-4 (state from events).** Drop is neutral-to-positive. `loggable` doesn't store state, but its existence as a behavior-row implies "this kind of item logs" — which obscures the universal truth (every kind of item logs).

**CR2 (items are universal).** Drop wins. The same logic that says "lists are items, not a separate `lists` table" applies: "things that log are items, not a separate `loggable` flag." The write path is the universality; `loggable` is the analog of having a `is_list` flag.

**CR3 (behaviors drive logic, labels drive display).** Drop is neutral. `loggable` claims to drive logic but actually drives **display selection** (which surfaces appear). That's not behavior territory.

**CR4 (event-sourced through `action_logs`).** Drop wins. CR4 says current state is derived from the log, never mutated. `loggable` as a flag implies "set this flag to enable logging" — backward of CR4. Logging is the substrate, not a gated feature.

---

## 7. Anticipated rebuttals

**R1: "`loggable` is a UX gate — primary tile tap = arm-to-log, distinct from dec-0014 event-writing."**

Counter: the arm-to-log gesture is gated by *gesture model*, not by `behaviors[]`. Two conditions disqualify a tile from arm-to-log: (1) it's a list (navigates instead — story 7), (2) it has no tappable surface (a pure note?). Both are already determined by `list` behavior presence/absence + Note semantics. No `loggable` row is needed to gate arm-to-log; the gate is "everything except lists/non-tile items." Predicate inversion is the cheapest carrier (NS-2): describe the small set of *non-tappable* surfaces, treat tap-to-log as default.

**R2: "Notes don't get `pd-tap` rows — only true loggable items do, so it's a real signal."**

Counter: That's a DAO routing rule ("emit `pd-tap` only on occurrence-actions, not on field edits"). The routing rule is already encoded by event_type semantics — `lifecycle:edited` vs `field_set:pd-tap`. The discriminator is *what action the user took*, not *what behavior the item has*. A Note item that the user starts "tapping to log every read" would generate `pd-tap` rows — and that would be correct, not a bug. If the user wants count semantics on a Note, the Note becomes a tracker; `intent=tracker` carries that, not `loggable`. The "Notes don't `pd-tap`" claim is a UX convention, not a data invariant — and conventions live in the gesture handler, not the schema.

**R3: "Without `loggable`, the behaviors catalog loses 'this thing is tapped to count' semantic — fold-into-composition gets messy."**

Counter: That semantic is precisely the one **`intent=tracker`** + **`pd-tap` auto-emit** + **`periodCount` derivation** carry. Three locked primitives already say "this thing is tapped to count." Adding `loggable` to also say it is the redundancy. If composition gets "messy" it means we have *too many* names for one fact — drop one (the one with zero unique signal) and the mess clears. The mess is the symptom, not the diagnosis.

**R4: "We need a place to declare per-log optional_properties — that's `loggable.optional_properties`."**

Counter: `behavior_types.optional_properties` is a column on **every** behavior_types row (dec-0014 line 60-62, migration 006 line 96). Per-log fields go on `completable` for routines (effort, abandoned_reason — already documented in CONTEXT.md examples), or on a future `tracker` behavior if dec-0015 graduates intent into a behavior (it didn't — intent is a *property*, dec-0015 line 38). The declaration surface exists everywhere; it doesn't need a dedicated `loggable` row.

**R5: "Renaming `recurring_habit → loggable` is already in S6.5-prep migration 006. Dropping is a separate decision."**

Counter: That's the point — we're at the cheapest moment to flip the call from "rename" to "delete." Migration 006 is unwritten (S6.5-prep §"New schema work" labels it as "proposed"). Cost of changing the call from rename to delete: identical. Cost of revisiting in M2 after the rename ships: real (data migration on rows that picked up the `loggable` literal, behavior_types FK-ish refs from `items.behaviors[]` JSON strings, retraining muscle memory). Decide now, save the round-trip.

---

## 8. Concessions

**Concession 1: a behavior row may be needed to declare the per-log capture form.** If `behavior_types.optional_properties` lookup happens by *some* name and trackers need to advertise "I take severity + aura + trigger," that declaration needs a row to live on. **I concede the row exists.** I do not concede the row must be named `loggable`. Two cleaner names: (a) drop the row entirely and put `optional_properties` on `completable` (routines) plus on a `tracker` mini-behavior born from dec-0015 intent (tightly scoped to "per-log capture form for trackers/habits"), or (b) name the row `trackable` so it means "advertises per-log capture form" rather than "writes events." Both honor NS-3 (the user word is "tracker," not "loggable") and NS-1 (one job per row, not "everything that taps").

**Concession 2: the rename `recurring_habit → loggable` was already a step toward cleanup.** I concede the S6.5 reshape direction is correct — `recurring_habit` was the wrong name. I argue we should take *one more step* in the same direction: don't stop at `loggable` (which is still semantically "the thing that writes events"); go to `trackable` (which is "the thing that owns per-log fields") or drop entirely. The momentum of S6.5's catalog cleanup justifies the harder choice now, not deferring to M2.

**Concession 3: there may be a derivation that genuinely needs `loggable` as `appliesTo[]`.** Per dec-0013 line 32, derivations declare `appliesTo: BehaviorName[]`. Some derivation (a future "engagement score"?) might want to filter to "items with the loggable behavior." I concede a hypothetical filter target. I do not concede a hypothetical filter justifies a present-day catalog row — that is NS-2 "we might want this later" exactly. When the filter is needed, it can target `intent` or `completable` or a new `trackable` row born from real pressure.

**Why the position still holds despite the concessions.** All three concessions argue for *renaming* / *redrawing* the row, not keeping `loggable` as-named. The current `loggable` row carries no unique signal in a dec-0014 + dec-0015 + dec-0013 world. Either delete it, or rename it to a name that does carry signal (`trackable`). What we should not do is keep the name `loggable` and pretend it means something distinct from "participates in the universal write path" — because in B′, every item does.

---

*Adversarial draft. Counter: Agent A's keep-position. Resolution: user reads both, decides at S6.5 catalog walk.*
