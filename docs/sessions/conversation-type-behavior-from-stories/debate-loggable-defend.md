# Debate: Defend `loggable` as distinct behavior

Agent A position paper. Adversarial defense, not balanced analysis.

---

## 1. Position

`loggable` MUST survive as a distinct behavior in the catalog. The dec-0014 write-path invariant says *how the database records facts*; `loggable` says *what the item is shaped to capture*. Conflating "every state change writes an event" with "this item's primary contract is human-logged occurrences" collapses two orthogonal layers and breaks half the user-facing catalog.

---

## 2. Layer distinction — what `loggable` gates that dec-0014 doesn't

**dec-0014 is a write-path invariant.** Every mutation — column flip, property change, label assign, clone — emits an `action_logs` event. Universal, behavior-blind, applies to all 10 tables. It is a *plumbing rule* about durability and rebuildability (line 71: "drop the cache, replay log, rebuild").

**`loggable` is a declaration about the item's intent.** It says: "the primary user contract for this row is *humans tap to record an occurrence of a real-world thing*." It gates:

1. **The two-tap arm gesture** (dec-0003 interaction model). A non-loggable item (a `list` of meal types, a `+ Note`) doesn't arm on right-half tap. The gesture surface only appears when `loggable ∈ behaviors`. Without the behavior in the catalog, the dispatch table for "what does right-half tap do here" loses its lookup key.
2. **The per-event property capture form.** dec-0015 (lines 53, 63) makes `intent` only meaningful "on items with `loggable + per-log fields`." The intent property cannot anchor to nothing — it needs `loggable` to declare which items even have a "per-event capture form" surface.
3. **Quick-details + full-detail render fragments** (CONTEXT.md lines 114-119: "per-behavior UI surfaces"). The render registry is keyed on `behavior_types.name`. Drop `loggable` and the loggable-specific dashboard fragment (history strip, last-X timeline, log-form expansion) has no key to register under.
4. **NFC dispatch** (data-model.md `nfc_tags`). Scan → resolve `item_id` → write. The write path needs to know "is this item even loggable?" If the user binds a tag to a `+ Note`, the system must reject. Today that rejection lives in `loggable ∈ item.behaviors` check.
5. **The behavior contract for `required_properties` / `optional_properties` resolution** (dec-0014 B′). `loggable.optional_properties = ["effort", "notes", "mood"]` is the surface that drives the per-event capture form. Strip `loggable` and that surface attaches to nothing.

The dec-0014 invariant says "if you write, log it." `loggable` says "this item is the kind that gets *human-tap* writes via a specific UI gesture, with a specific render contract, with a specific property-capture surface." Different layer.

---

## 3. Concrete examples — items where presence/absence of `loggable` changes behavior

**Example 1: `+ Note` item (story 2 from user-stories.md).**
- Behaviors: `[]` (or future `notable` if we ever earn it).
- dec-0014 invariant: still applies. Note title edit → `field_set` event on `pd-name`. Note body edit → `field_set` on `pd-body`. Drop cache, replay log, rebuild the note's current state. Plumbing rule honored.
- BUT: this item is **not** loggable. Right-half tap should NOT arm. NFC binding should be **rejected**. Per-event capture form does NOT exist. No "last logged Xm ago" badge. No streak math. No `pd-tap` auto-emission on user actions (because the user-actions on a note are *edits*, not *occurrences*).
- If we drop `loggable` and say "presence of `pd-tap` history is the signal" — we have a chicken-and-egg problem. The DAO needs to decide *whether to emit `pd-tap`* on a given action. Today that decision is: "does this item have `loggable`?" Without the behavior flag, the DAO has no anchor for "should this action mint a `pd-tap` row, or just a `field_set` on the field the user edited?"

**Example 2: A `list` item with NO `loggable` (story 7, common case — Meal Library).**
- A list of "Meals I cook." User taps a row to *navigate into it*, not to record an occurrence.
- dec-0014: list-add → `lifecycle:label_assigned`-style event. Plumbing honored.
- But the list itself is **not loggable** — there's nothing to "log" about a meal library. No timer, no streak, no count. Right-half tap = enter list. Long-press = list-config quick-details.
- Now: a `list + loggable` item is *also* valid (story 7 open Q: "Morning routine" list that fires one log when you tap the list itself, signifying "I did the whole routine"). The presence of `loggable` on the list flips the right-half gesture from "navigate" to "arm + log." This decision is at the *behavior* layer, not the write-path layer. Both items write events on edit/membership change. Only the loggable one writes a `pd-tap` event on right-half tap.

**Example 3: An `+ Event` item (story 2 — a calendar entry: "Dentist appt 2026-05-20").**
- Behaviors: `[scheduled]`. NOT loggable.
- dec-0014: any edit (reschedule, cancel) writes events. Plumbing honored.
- But: the user doesn't *tap to log* this. It auto-resolves at its scheduled time (or via `lifecycle:cancelled`). There is no "I just dentisted" tap-to-log moment. No `pd-tap`. No arm-gesture.
- Now an Event that *also* gets `loggable` added (story 14 — `scheduled + loggable + completable` "I took my morning vitamin slot") is fundamentally different. The presence of `loggable` is what tells the system "this scheduled occurrence is satisfied by an explicit user-tap, not by clock-arrival." Drop `loggable` from the catalog and that distinction is unexpressible.

---

## 4. What would break if dropped

**UI / gesture dispatch.**
- `src/ui/RowDispatcher.ts` (proposed) keys "what does right-half tap do?" on `loggable ∈ item.behaviors`. Without the key: every row arms (wrong for notes/events/lists), or no rows arm (wrong for trackers/habits). The fallback "does this item have `pd-tap` history?" fails on first-create — a brand-new tracker has zero history yet must still arm.
- Long-press quick-details fragment registry (CONTEXT.md §4 lines 114-119). Drop `loggable` → "last-logged Xm ago" + "history strip" fragments have no behavior key to register under.

**Derivation registry (dec-0013).**
- `lastLogged` (S6.5 first-citizen, dec-0013 line 98) reads `action_logs WHERE event_type=field_set AND property_def_id=pd-tap`. The derivation's `appliesTo: BehaviorName[]` field (dec-0013 line 32) is `[loggable]`. Strip `loggable` and `appliesTo` becomes `[]` or `[*]` — either degrades to "every item gets a lastLogged surface," which is wrong (Notes, Events, Lists shouldn't carry a "Xm ago" badge). The catalog needs a name to bind to.
- `done` derivation (dec-0013 line 99): three contributors per spec, one of which is "completable.bound falls back through behavior_config." The `appliesTo: [completable]` is fine — but `done`'s composition with `lastLogged` for tracker-mode items needs the `loggable` anchor.

**Reporting / analytics.**
- Story 23 (lifetime aggregate): `WHERE behaviors contains 'loggable'` is the filter that picks "trackable children" out of a mixed list. Drop the behavior — that query becomes "WHERE EXISTS (SELECT 1 FROM action_logs WHERE item_id=... AND property_def_id='pd-tap')" — a 100x more expensive join per row, and *still wrong* because a brand-new tracker has zero `pd-tap` rows but is unambiguously loggable.
- Story 11 (chore completion-rate-per-kid): needs to enumerate "loggable items in this kid's view." Drop the catalog entry — that query has no clean predicate.

**Write-path (dec-0014 itself).**
- The auto-emit of `pd-tap` on every user-occurrence-action (dec-0014 line 92) needs a gate. Today: "is this a tap-to-log action on a loggable item?" Without `loggable`, the DAO can't tell whether a user action *is* an occurrence (mint `pd-tap`) or *is* an edit (no `pd-tap`). The proposal "check if the item has prior `pd-tap` rows" breaks for newly-created loggable items (zero history yet) and breaks for items that *gain* `loggable` mid-life (existing field-edit history doesn't retroactively imply taps).

**Behavior_types schema (data-model.md lines 99-111).**
- `required_properties` + `optional_properties` are *per behavior*. `loggable.required_properties = []`, `loggable.optional_properties = ["effort", "notes", "mood", ...]`. Drop the row → those properties have nowhere to declare "I'm capturable on a loggable item's per-event form." They float homeless.

---

## 5. Anticipated rebuttals from Agent B + counters

**Rebuttal 1: "Drop `loggable`; `pd-tap` presence as a derived signal does the same job."**

Counter: `pd-tap` history is **lagging**. A freshly-created tracker has zero `pd-tap` events but is unambiguously loggable from the moment of creation. The gesture-dispatch decision (arm on right-half tap) must work *before* any event exists. dec-0014 line 92 itself says "DAO auto-emits one `field_set` row on `pd-tap` for every user occurrence-action" — the DAO needs to *know* the item is loggable to emit, not infer it from prior emissions. Circular. Also: an item could lose `loggable` (user changes type to "+ Note") but retain history. `pd-tap`-presence as the signal would falsely keep the arm gesture alive after re-classification. Behavior membership is the lookup; history is the result.

**Rebuttal 2: "Fold into `countable` or `completable` — every tappable item is one of those."**

Counter: Direct contradiction with the locked primitives in dec-0015 (line 53) and data-model.md (lines 296-302). A **tracker** is `loggable + per-log fields` with `intent=tracker` — NOT countable (counting isn't the point; *what happened* is), NOT completable (no binary done-state; bird-watching has no "done"). A **habit** is also `loggable + per-log fields` with `intent=habit` — same shape. Fold `loggable` into `countable` and you forcibly attach a counter primitive to bird-watching trackers ("how many bird-watches today" — meaningless when species, not count, is the data). Fold into `completable` and you forcibly attach a done-state to a sleep tracker, a migraine tracker, a mood log — all items where the dec-0015 primitive table explicitly says no completable. The current Locked Primitives table breaks if `loggable` doesn't stand alone.

**Rebuttal 3: "Notes write events too via dec-0014, so the distinction is fictional."**

Counter: Notes write `field_set` events on `pd-body`, `pd-name`. Loggable items write `field_set` on `pd-tap` (and optionally `pd-effort`, `pd-severity`, etc. per the occurrence). **The property_def being written is the distinction, not the act of writing.** dec-0014 says "everything writes events"; that's the plumbing layer. The semantic layer is "which property_defs are user-emit-able via the tap gesture vs only via the edit gesture." That mapping IS what `loggable` declares (via `optional_properties` + the implicit `pd-tap` auto-emit). Notes have NO `optional_properties` because no per-event form exists for them. Saying "Notes write events so they're loggable" is like saying "every file write to disk means every file is a database row" — true at the storage layer, false at the semantic layer.

**Rebuttal 4 (anticipated, more sophisticated): "Make `loggable` a property_def (`pd-loggable: bool`), not a behavior. Saves a behavior_types row."**

Counter: dec-0014 line 99 explicitly draws the line — `behavior_config` (and by extension behavior catalog) holds *rule shapes* that "lookup at app boot or per-render." Properties are *values*. `loggable` isn't a value the user picks per-item; it's a structural declaration of which surfaces the item participates in (gesture, capture form, derivation, NFC). It changes which **render fragments** load. Properties don't load render fragments. Behaviors do (CONTEXT.md §4 lines 114-119). Demoting it to a property breaks the registration model. Also: behaviors carry `required_properties` / `optional_properties` — properties don't carry properties. Making `loggable` a property would orphan `optional_properties: [pd-effort, ...]` from any registration point.

---

## 6. NS / CR fit

- **NS-1 (reusable & modular):** `loggable` IS the canonical reusable primitive — used by tracker, habit, routine (per dec-0015). One row in `behavior_types`, attached to ~80% of user-created items. Drop it and either (a) duplicate the loggable contract into `countable` + `completable` + `scheduled` (anti-reuse), or (b) make every consumer of "is this loggable?" re-derive from `pd-tap` history (anti-modularity — every derivation, every UI, every NFC handler reinvents the check).
- **NS-3 (user mental model wins):** Users say "I want to *log* migraines." "Log" is the user's word. Dropping the behavior named for that verb because "the plumbing already records writes" trades a user-mental-model name for a database-plumbing fact. Violates NS-3 — feedback memory `feedback_decision_framing_language.md` literally says "frame decisions in product-owner language, not code-speak."
- **NS-4 (state from events):** dec-0014 is event-sourcing-as-plumbing. `loggable` is event-sourcing-as-semantic-contract — declares "this item's state derives from a stream of *user-recorded occurrences*" vs "this item's state derives from a stream of *edits/lifecycle*." Both honor NS-4; they answer different questions.
- **NS-5 (constraints in code):** Gesture dispatch, NFC reject, per-event form rendering, derivation `appliesTo` — all live in TypeScript validation/render layers, all key off `behaviors[]`. CR-6 ("constraints in code") and CR-3 ("behaviors drive logic, labels drive display") both anchor on the behaviors catalog being the named lookup surface.
- **CR-2 (items are universal):** Universal items need *some* discriminator for what surfaces apply. `behaviors[]` IS that discriminator (CR-3). Strip `loggable` from the catalog and the universal-items principle has fewer signals to discriminate on — pushes pressure back toward duplicate tables or special-case items, which CR-2 explicitly forbids.

---

## 7. Concessions

**What I concede to B:**

The *historical* boundary between `loggable` and `recurring_habit` (the pre-S6.5 name, per running.md line 32 "loggable renamed from recurring_habit") was muddier than it should have been — `recurring_habit` carried both "this item logs occurrences" AND "this item recurs on a schedule." Splitting recurrence out into `scheduled` (separate behavior) was correct, and that split DID weaken `loggable`'s standalone identity in the catalog. B's rebuttal "`loggable` is now thin" has *some* truth — post-split, `loggable` is essentially "this item emits `pd-tap` events on user actions and surfaces a per-event capture form."

**Why the position still holds despite the concession:**

"Thin" is not "redundant." A behavior can be thin and still load-bearing. `loggable` is the **named registration point** for:
- The two-tap arm gesture
- The `pd-tap` auto-emit gate
- The per-event capture form render fragment
- The `lastLogged` / `streak` / `periodCount` derivation `appliesTo`
- The NFC-bind-allowed predicate
- The `optional_properties = [pd-effort, pd-severity, ...]` attachment surface
- The `intent` property's gate-of-applicability (dec-0015 line 53)

Seven distinct surfaces key off this one name. Dropping the name doesn't eliminate the seven surfaces — it just forces each one to re-derive "is this item logging-shaped?" from `pd-tap` history (lagging, wrong for new items) or from a composite check of `[scheduled + completable, countable, intent ∈ ...]` (sprawling, brittle). The behavior IS the lookup key. Removing it doesn't simplify — it shatters one anchor into seven re-derivations. NS-1 violation.

`loggable` stays.

---

*Sources cited: CONTEXT.md §3 + §4 (lines 68-119, 114-119), dec-0013 (lines 32, 98-101), dec-0014 (lines 71, 92, 99), dec-0015 (lines 53, 63), data-model.md (lines 39-45, 99-111, 296-302), running.md (lines 32, 120-122).*
