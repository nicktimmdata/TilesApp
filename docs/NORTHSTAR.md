# TilesApp — North Star

Six principles to check decisions and suggestions against. These are values,
not rules. They can be argued — but arguing one is itself a decision worth
recording.

When evaluating any non-trivial choice, ask: which of these does the
decision touch, and is any option in tension with a tension test?

---

## 1. Reusable, modular

Prefer one general table or component over many specific ones, even when the
specific version is simpler in isolation. A list is an item with the `list`
behavior, not a separate `lists` table. Tags, Priority, and Status are all
label types in one labels system, not three parallel tables.

**Tension test:** "This needs its own dedicated table/component" usually
means we haven't tried hard enough to fit it into an existing one.

---

## 2. Earn complexity

Every new table, abstraction, screen, or feature must be forced into
existence by real pressure — a query that hurts, a bug class, repeated
dogfooding pain. Default is "don't add it." Three similar lines beat a
premature abstraction.

**Tension test:** "We might want this later."

---

## 3. User mental model wins

What the user sees should match how the user thinks. Code names are
internal. The user sees "Tags" and "Priority"; the code uses "label_types".
Don't leak code-side abstractions into UI.

**Tension test:** A user-facing string mentions a code-side concept
("Manage labels", "behavior config", "DAO").

---

## 4. State derives from events

Current state is computed from immutable history, not stored as mutable
fields. `action_logs` is the source of truth; "last actioned" is a query.
Migrations are append-only — new files, never edits. Decisions are
superseded, not overwritten.

**Tension test:** "Just update this field" instead of "log this event."

**Scope:** Domain state only. UI artifact graph (`objects` +
`object_settings` per [dec-0020](decisions/0020-ui-object-storage.md)) is
direct-mutation, NOT event-sourced — UI prefs aren't a cache of logs;
they're independent state with wipe-and-rebuild semantics. See
[invariants.md inv-001](invariants.md) carve-out.

---

## 5. Constraints in code, not schema

Validation rules evolve faster than tables. `allows_multiple`, cycle
detection, behavior-combo rules all live in TypeScript validation
functions. The DB stores; the code checks.

**Tension test:** "Let's add a CHECK constraint / unique index for this
business rule."

---

## 6. Local-first, dogfood-first

Phase 1 lives entirely on device. Cloud, sync, and integrations are
deferred until the local design has earned its keep through real use. M2
is what dogfooding teaches — not what planning predicts.

**Tension test:** "Let's design this with the cloud version in mind."

---

## 7. Don't ship gaps that drown out dogfood signal

Dogfood is how M1 builds the M2 backlog — what hurts in real use becomes
the next thing to build. But not every missing piece needs M1 onboard.

**Build now if:** absence dominates user interactions, the feature has
real design questions (dogfood would inform the shape), or the gap reads
as "broken" rather than "obviously next."

**Defer freely if:** the missing piece has well-understood shape
(nothing to learn from dogfood), and absence reads as "yeah, that's
coming later" rather than friction.

The trap: shipping minimal where the gap would dominate feedback turns
dogfood into "this feels rough" instead of "here's what I'd want next."

**Tension test:** "Ship minimal, dogfooding will tell us." Valid when
you already know what you'd build. Invalid when you don't.

---

## 8. Speed and ease of data entry

Productivity tools fail because adding data is slow. Capture surfaces
— creating items, logging actions, assigning labels at create time,
NFC scans, voice, widget, share, future integrations — get optimized
ruthlessly for the fast path: minimal required fields, "set everything
you want about it now" beats "edit it later," and every input source
funnels through the same write path so all forms of capture stay on
equal footing.

**Tension test:** Would a soccer mom with five kids actually use this
surface mid-chaos, or could it be simpler still? If capture feels like
one tap too many in a noisy moment, it won't happen — and "edit it
later" doesn't recover data that was never entered in the first place.
