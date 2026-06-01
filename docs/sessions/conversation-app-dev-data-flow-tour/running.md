# Conversation: app-dev-data-flow-tour

Started: 2026-05-17

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The five sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` / `## Working artifact` are expected as the conversation evolves.

---

## State

Lesson/tour conversation. User wants guided walkthrough of how data flows through the TilesApp codebase end-to-end: migrations → schema → DAOs → derivations/resolvers → UI consumers. Queued in `docs/sessions/M1-S6.10-prep.md` line 133 as user-driven, NOT blocking S6.10 implementation.

Scope on open: undefined. Likely entry points to cover —
- Migration sequencing (`migrations/sqlite/*` + `src/db/migrate.ts`)
- DAO layer (`src/db/*Dao.ts`) — recent adds: `peopleDao`, `itemPeopleDao`, `objectsDao`, `objectSettingsDao`
- Resolver layer (`src/derivations/`, `uiSettingsResolver` PRECEDENCE walker)
- Event-sourcing pipeline (`action_logs` → derivations) — Critical Rule 4
- UI consumption layer (where `tap-dispatcher` lives; S6.10 will rewire it)

Pace: user is PM-side, learning the engineering shape of what's been built across M1-S6.5+ foundation phase. Tour structure (top-down, bottom-up, follow-a-feature) TBD on first user turn.

---

## Parked

_(none)_

---

## Drafts

_(none)_

---

## Working artifact

_(none)_

---

## Held

_(none)_
