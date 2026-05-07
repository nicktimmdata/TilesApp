# Milestone Plan

Source of truth for sprint ordering and status. Per-sprint detail (files, decisions, code plan) lives in `docs/sessions/M{X}-S{Y}-prep.md` — accumulates pre-sprint via `/pm-sprint-plan-add`, read-locked by `/pm-sprint-start` when sprint opens.

When a sprint completes, `/pm-sprint-wrap` flips its marker from in-progress to ✓ here.

## M1 — local-first Phase 1

Each session ships one working feature on the phone. NFC moved earlier than originally planned so a second input source ships before list/label/goal layers depend on it.

- ✓ **M1-S1** — Project skeleton + SQLite migration runner.
- ✓ **M1-S2** — Items DAO + create-item form.
- ✓ **M1-S3** — Tap-to-log.
- ✓ **M1-S4** — NFC stub.
- ✓ **M1-S4.5** — Navigation shell + Manage NFC tags.
- ✓ **M1-S4.6** — Live NFC (drops Expo Go).
- ✓ **M1-S5** — Lists.
- ✓ **M1-S6** — Labels (Tags / Priority / Status + EditItem + QuickActionSheet).
- **M1-S6.5** — Type/behavior cleanup (rename `recurring_habit` → `loggable`, kill `checklist`, add `completable`, scaffold derivations registry, update behavior_types schemas, ui-map item-types section, data-model.md updates). Prep: [M1-S6.5-prep.md](sessions/M1-S6.5-prep.md). Gates S7.
- **M1-S7** — Goals. Plan: TBD (depends on S6.5 cleanup landing first; goals build on revised behaviors + derivations scaffold).
- **M1-S8.1** — Notification infrastructure (`expo-notifications` wired to `alertable`).
- **M1-S8.2** — Reminder UX (attach reminders to items; depends on deep-dive for modeling).
- **M1-S9** — JSON export.
- **M1-S10** — Views & filtering. Slotted after S7-S9 because goals + notifications generate the predicates worth filtering on (unmet goals, unreviewed notifications, upcoming reminders). Designing views before they exist would be guessing at the surface area.

After M1-S10: stop, dogfood for a week. M2 priorities come from real pain, not planning. M2 / M3+ narrative lives in `CONTEXT.md` §8.

## Deferred / on-demand

Off the critical path; pulled when a trigger fires. Detail and trigger conditions live in [backlog.md](backlog.md).

- **M1-S4.7** — NFC polish (cold-start dispatch verification + multi-binding redesign + scan-conflict re-prompt).

---

*Update when sprints complete (✓), when scope shifts, or when a new sprint is added. Per-sprint detail belongs in `docs/sessions/M{X}-S{Y}-prep.md`, not here.*
