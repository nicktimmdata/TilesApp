# TilesApp — Portfolio Summary (Web Dev Handoff)

**For:** website developer
**Purpose:** portfolio project entry. Three copy lengths below — use whichever fits the layout (card / list / detail page). All approved copy; edit for fit, not meaning.

---

## Quick facts (for tags / metadata)

- **Project name:** TilesApp
- **Repo:** https://github.com/nicktimmdata/TilesApp
- **Role:** Product owner + developer (AI-assisted)
- **Stack tags:** React Native · Expo · SQLite · TypeScript · NFC
- **Status:** In active development (local-first MVP)
- **Theme:** Data-model exploration — how far one universal primitive stretches

---

## One-liner

> A local-first recurring-event tracker built to test one idea: that lists, habits, tasks, and timers are all the same primitive viewed differently. [GitHub →](https://github.com/nicktimmdata/TilesApp)

---

## Short version (card / list)

**[TilesApp](https://github.com/nicktimmdata/TilesApp)** · React Native · Expo · SQLite · TypeScript

A local-first recurring-event tracker built to test a design hypothesis: that lists, habits, tasks, and timers are all the *same primitive* viewed differently. Instead of separate tables per feature, everything is a single `items` row carrying a `behaviors[]` array — behaviors drive logic, labels drive display. All state is event-sourced through an append-only `action_logs` table; current state is *derived*, never mutated. NFC tap-to-log, stateful timers, and offline-first SQLite (no cloud).

Less a finished app than an exploration of how far a few well-chosen primitives can stretch before you're forced to add complexity.

---

## Long version (detail page)

**[TilesApp](https://github.com/nicktimmdata/TilesApp)**
*React Native · Expo (managed) · SQLite · TypeScript · NFC*

TilesApp is a recurring-event tracker with stateful timers and tap-to-log mechanics — but the app is really a vehicle for a data-modeling thesis I wanted to pressure-test: **what if lists, habits, tasks, and reminders aren't different things, but one universal primitive wearing different hats?**

**The bet that shaped everything:**

- **One universal `items` table** — no separate tables for lists vs. habits vs. tasks. Each item carries a `behaviors[]` array. *Behaviors* drive logic; *labels* drive display; the two never mix.
- **Event-sourced state.** Everything flows through an append-only `action_logs` table. Current state is derived from the log, never by mutating a field — so history, undo, and audit come for free.
- **Local-first, dogfood-first.** Pure on-device SQLite, no cloud. Built to be used daily before it's built to scale.
- **"Earn complexity."** Behaviors stay as a JSON array until a real query proves normalization is needed — abstractions are paid for, not pre-bought.

**What's unique is also *how* it was built.** I approached it as a product owner, not a code-first dev — every non-trivial decision is captured as a lightweight ADR, design choices get HTML mocks before any code, and "done" means *verified working on the phone*, not "tests pass." The repo is as much a record of disciplined product thinking and AI-assisted development workflow as it is an app.

**Stack:** React Native + Expo managed workflow, `expo-sqlite`, `react-native-nfc-manager` (custom NFC config plugin), `expo-notifications`, EAS Build.

---

## Links

- **Source:** https://github.com/nicktimmdata/TilesApp
