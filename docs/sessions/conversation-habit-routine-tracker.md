# Conversation: habit-routine-tracker

Started: 2026-05-08

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `-handoff.md`) · `/pm-hold-this` (`## Held` buffer). The four sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` are expected as the conversation evolves.

---

## State

**Scope.** Explore how to group tasks for the user — user-facing taxonomy / grouping primitives, not internal behaviors.

**Working candidate categories (initial seed):**
- **Habits / routines / trackers** — recurring "do this thing daily / weekly" shape. Three labels in user vocabulary; need to decide whether they're one category w/ 3 names, three distinct things, or a spectrum.
- **Notes** — capture/jot shape (Google-Keep-card-like; intersects T1 `checklist` behavior locked in friday-logoff-deepdive).
- **To-dos / lists** — completable items grouped under a parent container (intersects T2 list architecture locked in friday-logoff-deepdive).

**Open from seed:**
- Which labels does the user see in UX? Are habit/routine/tracker three different things or one?
- How do these grouping categories map onto the behavior composition lock from parent walk (`loggable`, `scheduled`, `completable`, `list`, `checklist`, `alertable`, `countable`)?
- Is "grouping" here about user *creation* entry points (item-type presets per docs/design/item-types planning) or about *organization/views* after items exist?

Authoritative inputs (read first):
- `docs/user-stories.md` — full story corpus, especially habit/routine flavors.
- `docs/sessions/conversation-friday-logoff-deepdive.md` — T1 (checklist) + T2 (list/templates/cloning) locks, behavior catalog snapshot.
- `docs/sessions/conversation-type-behavior-from-stories.md` — type/behavior walk progress.
- `docs/NORTHSTAR.md` — NS-1 (reusable primitives), NS-3 (user mental model wins).

---

## Parked

_(none)_

---

## Drafts

_(none)_

---

## Held

_(none)_
