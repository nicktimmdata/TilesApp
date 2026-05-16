# Conversation: notes-as-behavior-debate

Started: 2026-05-16
Parent: ../conversation-occurrence-as-item-reframe/running.md

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The five sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` / `## Working artifact` are expected as the conversation evolves.

---

## State

**Purpose.** Walk pinned brainstorm-queue entry "Notes as behavior — primitive vs property" (`docs/brainstorm-queue.md`, pinned 2026-05-14). Decide whether `notes` joins `behavior_types` catalog as a 9th row (amending dec-0017 lock #5) or stays as `pd-notes` universal property only.

**Side-quest of** `conversation-occurrence-as-item-reframe` session 2 unifying frame ("Note → +loggable → +completable → +scheduled → +recurrence" accretion).

**Origin trigger.** User opened `/pm-brainstorm-explore` on the pinned entry. Entry had a 2026-05-15 addendum tilting toward "9th behavior in catalog" via design-team friction signal ("Note is a kind"). User requested debate via `/pm-sidebar` w/ design-screen mental-model angle: "felt from item-detail + create-item screens like clearly a Note has behavior settings... but maybe that was wrong."

**Walk shape (this session, 2026-05-16):**

1. Entry status flipped `untouched` → `exploring` at walk start.
2. `/pm-sidebar` decision/debate mode — spawned Advocate (variant 1b: behavior + property both, orthogonal Qs frame) + Skeptic (status-quo pd-notes only) in parallel. Both returned high-confidence.
3. Judge spawned w/ both verdicts embedded — reconciled to **B (Skeptic)** high-confidence. 6 factual rulings resolved disputes; "hardest losing arg" named honestly = accretion-base asymmetry.
4. Discussion on how Note item-detail surface is controlled under B (no `behavior_config.notes` home):
   - Content → `pd-notes.value_text` on `item_properties` (universal, `defaulted_active_kinds=[regular, occurrence]` per dec-0014 amend 2026-05-14).
   - Classification ("IS a Note") → reuse `pd-intent` extension OR system label per dec-0001/0002.
   - UI knobs (pin_to_top, default_visibility, format) → `object_settings` per dec-0020.
5. Refined: per-kind "feel" emerges from composition state (`behaviors[]` + present pds), no per-kind catalog needed. Predicate-driven tile composition per `docs/design/handoff-drafts/02-item-detail-tiles.md:44-56`. Note + `pd-checklist` morphs to Note w/ checklist tile (same composition path as To-Do).
6. User flagged risk: composition-predicate complexity / overlapping-behavior confusion may surface. Routed via `/pm-backlog-add` → new entry in `docs/backlog.md` "Edge cases to watch": **Item-detail composition-predicate confusion (overlapping behaviors)**. Re-open trigger captured: re-walk brainstorm if symptom surfaces in dogfood.
7. Brainstorm entry flipped `exploring` → `dropped` 2026-05-16 w/ Judge verdict resolution + cross-ref to backlog watch (pin auto-stripped per terminal-status convention).
8. User requested formal ADR + conv doc. Status vocab discussion: "decided for now but watch" = `status: accepted` + `revisit_at: <trigger>` field + `open_specifics: [...]` (no single status value for this composite).

**Current direction.** ADR landed at `docs/decisions/0021-notes-as-property-not-behavior.md` (status `accepted`, `revisit_at: dogfood — predicate-confusion symptom`, north_stars [1,2,3]). All 6 affected_files entries marked DONE: brainstorm entry status flipped (corpus), backlog Edge cases entry added, conv doc w/ transcripts (this file), handoff 02:56 Notes tile predicate amended, dec-0017 + dec-0014 cross-links added. Walk closed. About to perm-wrap.

---

## Parked

_(none)_

---

## Drafts

_(none)_

---

## Working artifact

_(ADR body will land here once `/pm-decision-explore` walk produces it.)_

---

## Sidebar verdicts

### Sidebar 2026-05-16 — Debate: notes as behavior vs property

**Mode:** debate (Advocate + Skeptic in parallel, Judge after). Subagent type: general-purpose. Model: inherited (Opus 4.7).

**Brief context.** User asked for design-screen-mental-model angle to be engaged: item-detail + create-item handoffs FELT like Note has behavior settings — challenge that intuition.

#### Advocate verdict (variant 1b: behavior + property both)

**Position:** `notes` joins catalog as 9th behavior + `pd-notes` stays. Orthogonal Qs: `'notes' IN behaviors` = "IS a Note"; `pd-notes` value present = "HAS notes attached."

**Strongest case:**
- NS-3 hits harder than NS-1; design-team intuition recorded at `docs/brainstorm-queue.md:80`. Eight of nine picker entries dispatch on a behavior — only Note doesn't. Asymmetry leaks.
- dec-0017 lock #5 provably amendable on this axis (`loggable` already dropped, `revisit_at: M1-S6.5` in frontmatter, §"Leaves open" names behavior-name decisions for walk).
- `behavior_config.notes` has concrete dev-controlled keys w/ no other home: `default_visibility`, `format`, `pin_to_top`, `alert_attachment_default`, `search_indexable`. Property-only model has nowhere clean to put them.
- Filter asymmetry: `WHERE 'notes' IN behaviors` is JSON-array predicate on single column (hot read path) vs property-only `EXISTS (SELECT … FROM item_properties WHERE pd='pd-notes' AND value_text != '')` w/ join + dedupe.
- ADR 0019 accretion frame ("Note → +loggable → +completable → +scheduled → +recurrence") names Note as starting primitive; empty-behaviors[] isn't a thing to accrete onto.
- Orthogonality reframe defeats apparent NS-1 violation: example tracker w/ note = `behaviors=[scheduled, countable]` + `pd-notes="ran out of paper"`. Not a note, has notes. Same row can be neither/either/both.
- pd-notes cross-kind 1-hop fallback (parent/occurrence) is value-carrier semantics; behavior layers over as kind discriminator. (1a) would force fallback chain into behavior_config — breaks dec-0019 child-overlay model. (1b) leaves dec-0019 untouched.
- dec-0014's "behaviors declare requirements by name" infrastructure was built for exactly this — `notes` behavior w/ `required_properties=['pd-notes']` is canonical shape.

**Confidence:** high. Weakens if `behavior_config.notes` keys stay empty for M1, OR user reframes "IS a Note" as `pd-intent`-style property (preserves orthogonality w/o behavior row), OR migration 006 closes before walk completes.

#### Skeptic verdict (status quo)

**Position:** `notes` is NOT a behavior; stays as `pd-notes` universal property only. dec-0017 holds at 8.

**Strongest case:**
- Catalog row earns nothing — hypothetical `notes` row body = `required_properties: ['pd-notes']` only. Same failure mode dec-0017 just used to drop `loggable` (6 days prior). NS-2 violation.
- `pd-notes` already explicitly the cross-kind canonical anchor — `allowed_kinds=[regular, occurrence]`, `defaulted_active_kinds=[regular, occurrence]`. dec-0019 cites this exact pd as load-bearing NS-1 win.
- dec-0017 lock stability matters; loggable drop driven by concrete dogfood pressure (pass-through dispatch + gesture-context gating). Notes-as-behavior pitch is inverse: design-team gut feeling.
- dec-0019 unifying frame seeds pd-notes w/ both kinds defaulted-active and seeds **zero** `notes` behavior anywhere in migrations 004/005/007/008/010. Author of unifying frame did not interpret it as "Note needs catalog row."
- `behavior_config.notes` UI config = YAGNI + category error. dec-0014 key_lock 7: `behavior_config` is denormalized read cache; mutations route through `field_set` events on `pd-*`. UI knobs would be `pd-notes_format` etc., not behavior_config.
- dec-0020 (`object_settings`, accepted 2026-05-16) is actual home for any future per-(surface × item) notes UI knobs. `pin_to_top` is textbook object_settings case.
- Design-screen "Note has behavior settings" was pattern-matching. Handoff 04:24 locks Note as `(text only) | Title, body`; handoff 02:56 defines Notes tile explicitly as `Free-text note attached to item (per_item pd-notes)`. No behavior reference anywhere in actual locked handoffs.
- NS-7 inverse: don't ship features that drown signal. Pre-emptive catalog growth = same trap dec-0017 just untrapped.

**Confidence:** high. Weakens if dogfood post-M1 shows pd-notes filter perf hurts at 10k+ items; OR user story demands per-item-class UI knobs that can't land on pd-* or object_settings; OR second cross-kind pd needs same classification pattern (pattern emerges, not just notes).

#### Judge verdict — B (Skeptic) wins, high confidence

**Recommendation:** B holds. `notes` is NOT a behavior. Stays as `pd-notes` universal property only. dec-0017 holds at 8 behaviors. No amendment.

**Factual rulings (one per disputed claim):**

1. **`behavior_config.notes` load-bearing keys?** YAGNI. Cited keys (`default_visibility`, `format`, `pin_to_top`, etc.) appear only in Advocate's own brainstorm-queue addendum. Zero stories, zero backlog entries, zero migrations reference them. Worse, `pin_to_top` is explicitly enumerated as `object_settings` key in `docs/sessions/conversation-ui-object-architecture/running.md:44` — named home is dec-0020, not behavior_config.

2. **Empty-behaviors[] as accretion base?** Yes — implied by actual seed shape. dec-0019 seeds pd-notes w/ both `allowed_kinds` and `defaulted_active_kinds` filled; migrations 004/005/007/008/010 seed zero `notes` behavior. Author of unifying frame did not interpret accretion phrase as "Note needs catalog row." Advocate's "empty isn't a thing to accrete onto" = rhetorical assertion contradicted by actual seeds.

3. **Filter asymmetry?** Refuted. pd-notes value lives in `item_properties` cache (post-dec-0014 storage unification), indexed `(item_id, property_def_id)`. Single FK join, no dedupe. Advocate's "EXISTS w/ dedupe" framing describes `action_logs` (event stream), not `item_properties` (cache that exists precisely to answer this read). SQLite plans for `WHERE 'notes' IN behaviors` require LIKE/JSON1 scan; FK join is at least competitive. Asymmetry claim refuted.

4. **dec-0020 as better home for notes UI config?** Yes, definitively. `object_settings(key, value_*, item_id?, object_id?)` w/ code-side `PRECEDENCE` const. `pin_to_top` enumerated in source convo as `cascade_on_tap`-class setting. "Default visibility on dashboard," "pin to top of mode," "format in widget" are textbook object_settings cases. Putting them in behavior_config.notes would re-create exactly the missing-owner sprawl dec-0020 was authored to prevent.

5. **Design-team intuition real or pattern-matching?** Pattern-matching artifact. Handoff 04:24 shows Note row: `(text only) | Title, body` — zero behavior fields, zero behavior chips, zero composition extensions in locked column. Handoff 02:56 defines Notes tile explicitly as UI over pd-notes, no behavior reference. The "felt like behavior settings" intuition exists nowhere in actual locked handoff drafts; reading absence-of-advanced-options on Note as signal-of-gap when locked design treats absence as spec.

6. **"IS a Note" — behavior-shaped or property/label-shaped?** Property/label-shaped. Per dec-0017 key_lock 8, `intent` is a property (`pd-intent`, values `{tracker, habit}`) — not a behavior — because intent is *classification*, not *mechanic*. Notes follows identical shape. Behaviors gate dispatch and machinery (`completable` → mark-done UI; `countable` → tap-to-count; `scheduled` → time-anchor). A `notes` behavior w/ `required_properties=['pd-notes']` and nothing else gates nothing the picker entry doesn't already gate.

7. **Picker entry alone provides dispatch?** Yes. Per dec-0017 lock #5, "+ Note" picker = DAO call w/ pd-notes seeded as defaulted-active on new item. 8-behavior tap-dispatch predicate in gesture handler explicitly enumerates `completable / countable / per-log-fields` and excludes `list` — adding `notes` to that predicate gates nothing (pure-text item is not tap-to-log). Picker entry IS dispatch primitive; behaviors[] is downstream.

**Reasoning:**
- Cleanest analogy is one Advocate offered as proof-by-pattern: `intent` is property, `per-log-fields` is behavior, they co-exist orthogonally. Pattern *cuts the other way*. Advocate's "9th behavior" is the `intent`-shape (classification, no mechanic) dressed in `per-log-fields` clothing.
- dec-0017's `loggable` drop is precedent that disqualifies amendment by gut feeling. Same shape (catalog row w/ `required_properties=['pd-X']`, no unique signal) re-added under different name 6 days later = regression.
- dec-0020 closes the only door Advocate's case stayed live behind. Where do surface-scoped UI knobs live? Named home that is neither behavior_config nor item_properties.
- NS-3 framing applies to user-facing surfaces, not schema. User-facing surface ("+ New → Note") matches user mental model perfectly per dec-0017 locked picker. What lives in `behaviors[]` is invisible to user. "Asymmetry leaks" claim conflates schema asymmetry w/ UX asymmetry. No UX leak.
- dec-0014 amendment 2026-05-14 explicitly tasks pd-notes as canonical cross-kind reuse example for NS-1. Adding `notes` behavior whose only job is `required_properties=['pd-notes']` reintroduces exactly the dual-pathing the amendment removed.
- Orthogonal-Qs frame is real but solvable without behavior row. "IS a Note" = `pd-intent='note'` OR system label per dec-0001/0002. "HAS notes attached" = `pd-notes IS NOT NULL`. Two questions, two properties; behavior catalog untouched.

**Strongest argument from losing side (honest):** Accretion-base asymmetry. Advocate's framing — "every other picker entry has a behavior-shaped dispatch surface; Note alone has nothing to accrete onto, so promoting Note → To-Do is a *category* shift not a *composition* extension" — is a real and unflattering observation about the current schema. Skeptic's reply ("empty IS the base") is technically correct per dec-0019's actual seed shape, but rhetorically weaker — "compose-from-nothing" is genuinely asymmetric w/ "compose-from-Note + completable." If future ADR finds composition machinery that needs uniform non-empty starting position, this argument re-enters live. Does not win today (accretion is descriptive, not load-bearing on any current write/read path) but worth naming, not papering over.

**Confidence:** high.

**Weakens if:** (a) story surfaces per-item-class UI knob for Notes that genuinely can't land on `pd-*` (e.g. setting indexed by item-class, not by item-id or surface-id); or (b) second classification case appears (`pd-intent` extending to `{tracker, habit, note, reminder}` and resolver gets ugly enough that classification-as-behavior earns its own pattern); or (c) accretion machinery lands in code requiring uniform non-empty base.

**Recommended next move:** Update brainstorm entry status `exploring` → `dropped`. No ADR amendment. dec-0017 holds at 8. dec-0019 holds on pd-notes cross-kind shape. dec-0020 owns any "notes UI config" pressure that materializes. Defer-to-trigger re-open clause if real per-class-of-item UI knob surfaces in dogfood OR second classification case lands.

---

## Held

_(none)_
