# Invariants

Auto-applied gate for proposals, options, and questions. Each entry is a rule whose answer is already locked by a foundational source — CLAUDE.md Critical Rule, NORTHSTAR value, or an accepted decision. Locked = not litigable in normal conversation.

**Writers:** manual edits + `/pm-decision-explore` (when a new lock graduates to invariant); revisit cadence at `/pm-sprint-wrap` Pass C.

---

## How this gate works

**Before surfacing any question, option, or proposal**, scan this file. Match outcomes:

- **Contradicts an invariant** → reject silently w/ cite. Don't add to backlog / brainstorm / decisions. Don't surface as open Q. (Example: user proposes "toggle `is_paused = true` on the row without writing a `pause_started` event" → reject inline w/ cite NS-4 + CR4. No file write.)
- **Resolved by an invariant** → answer inline w/ cite. (Example: user asks "should we add a `habits` table for routine items?" → answer "no, items universal per CR2; use behaviors. Cite CR2." No further routing.)
- **Genuinely new** (no invariant match) → proceed normal flow: surface, route, walk.

**Escape hatch (v1).** User explicitly overrides by saying "file anyway" / "this probes invariant N" / "edge case to invariant N". Gate steps aside; proposal files normally. No structured flag yet — phrase-level signal.

**Auto-load.** This file is part of session-start context (alongside CLAUDE.md, CONTEXT.md). Read at first turn; re-scan on every proposal.

---

## Entries (v1, 2026-05-14)

Format per entry:
- **Trigger:** the pattern the proposal contains
- **Verdict:** `reject` | `resolve-with-cite` | `surface`
- **Cite:** authoritative source (NS-N, CLAUDE.md CR-N, dec-NNNN)
- **Example kill:** concrete proposal this rule would auto-reject (disambiguates the trigger)

### inv-001 — Logs are source of truth; every state change writes an event

- **Trigger:** proposal changes durable state on a table without writing a corresponding log event. Tables MAY cache state — but the cache must be re-derivable from logs alone. State that exists only on the row, not in logs, is the violation.
- **Verdict:** reject
- **Cite:** NS-4 (state derives from events), CLAUDE.md CR4 (event-sourced through `action_logs`)
- **Example kill:** "toggle `is_paused = true` on the row directly, without writing a `pause_started` event" — now the paused state can't be rebuilt from logs.
- **Carve-out (dec-0020, 2026-05-16):** `objects` + `object_settings` (UI artifact graph) are EXEMPT. UI prefs are NOT a cache of logs — they're independent state with different lifecycle (UI churn ≠ domain event rate) and different sync semantics (UI may stay device-local even after cloud sync lands). Mutate directly; no `action_logs` event required. Wipe-and-rebuild from app defaults is the acceptable recovery model. **Domain state** (anything on `items`, `item_properties`, `goals`, `label_assignments`, `templates`, `nfc_tags`) remains under inv-001.

### inv-002 — Items are universal; no separate table for an items-variant

- **Trigger:** proposal adds a top-level table for a thing that is logically an item (habits, tasks, lists, routines, trackers, courses, projects, …)
- **Verdict:** reject
- **Cite:** CLAUDE.md CR2 (items universal), NS-1 (reusable, modular)
- **Example kill:** "create a `habits` table since habit-tracking is a distinct use case" — habit is an item w/ habit-shaped behaviors.

### inv-003 — User-facing strings use user-language, not developer-language

- **Trigger:** user-facing string (button label, screen title, menu item, error message, toast) contains code-side abstractions — table names, behavior names, property-def names, JSON keys, derivation names, internal taxonomy
- **Verdict:** reject
- **Cite:** NS-3 (user mental model wins)
- **Example kill:** button text "Manage behavior config" — say "Manage Routines" (or whatever user thinks).

---

## Candidates (not yet locked)

Entries that may graduate to invariants once the lock firms OR the audience for the gate broadens (today's gate is product-owner-facing; engineering-domain rules sit here until needed). Surface for review at `/pm-sprint-wrap` Pass C or via `/pm-decision-explore`.

- **Migrations append-only (CR5).** Engineering rule — once a migration commits, never edit; add a new one. Not surfaced in v1 because PM-user isn't the audience for this trigger.
- **DB constraints for business rules (NS-5).** Engineering rule — validation lives in TypeScript, not SQL CHECK / UNIQUE. Same audience reason as above.
- **Tile = 1 occurrence (dec-0019).** Locked but YAGNI for invariant-gate v1 — slot-resolution proposals haven't been a recurring noise source yet.
- **"Label" in UI strings (dec-0001).** Locked but YAGNI — caught by inv-003 in practice.
- **Cloud / sync design in M1 (NS-6).** M1-scoped lock; YAGNI until cloud proposals start surfacing.
- **New behavior added to catalog.** dec-0017 locked 8 behaviors, but `loggable` was dropped post-lock. Catalog evolves — not absolute.
- **Premature abstraction "for future use."** NS-2 (earn complexity) is a value w/ judgment; edge cases warrant case-by-case.
- **New column on `items` for per-story field.** dec-0014 prefers `property_def`, but exceptions exist (`is_template` from dec-0016). Default to property_def w/ explicit justification for column-form.

---

## Maintenance

**Drift management (v1: manual + revisit cadence).** Source docs (CLAUDE.md, NORTHSTAR.md, decisions/) evolve. Invariants index lags. Cadence:

- `/pm-sprint-wrap` Pass C (drift sweep) checks: any new accepted decision tagged "lock principle"? Any rewritten Critical Rule? Any NS principle added or sharpened? If yes — propose new invariant entry OR update existing cite.
- Quarterly manual revisit: re-walk Candidates section, graduate or drop.
- On invariant violation by an accepted proposal (over-reject): downgrade entry to Candidates w/ note explaining the exception that proved it isn't absolute.

**Context-window degradation (known limit).** Gate applies on every turn in theory; at large context (>50k tokens) attention to invariants weakens. Accept as v1 cost. Mitigation: keep this file under 6 entries, one-screen scannable.

**Failure-mode tracking (v1: dogfood-only).** Over/under-rejection feedback lands in chat — user redirects. No structured log yet. Surface at `/pm-sprint-wrap` if pattern emerges.

---

## Format extensions (deferred)

- Structured escape-hatch grammar (e.g., `<override invariant:inv-NNN reason:X>`)
- Programmatic gate enforcement (pre-write hook on proposals)
- Per-invariant violation log (audit which rules fire most, which over-reject)
