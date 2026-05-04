# Milestone Plan

Source of truth for sprint ordering and status. Per-sprint detail (files, decisions, code plan) lives in `docs/sessions/M{X}-S{Y}-prep.md` — created lazily by `/start-sprint` when a sprint is opened, or by forward-plan notes (CLAUDE.md Critical Rule #12).

When a sprint completes, `/wrap-sprint` flips its marker from in-progress to ✓ here.

## M1 — local-first Phase 1

Each session ships one working feature on the phone. NFC moved earlier than originally planned so a second input source ships before list/label/goal layers depend on it.

- ✓ **M1-S1** — Project skeleton + SQLite migration runner.
- ✓ **M1-S2** — Items DAO + create-item form.
- ✓ **M1-S3** — Tap-to-log.
- ✓ **M1-S4** — NFC stub.
- ✓ **M1-S4.5** — Navigation shell + Manage NFC tags.
- ✓ **M1-S4.6** — Live NFC (drops Expo Go).
- ✓ **M1-S5** — Lists.
- **M1-S6** — Labels (developer name; user sees Tags / Priority / Status per [decision 0001](decisions/0001-labels-are-developer-concept.md)). Plan: [M1-S6-prep](sessions/M1-S6-prep.md).
- **M1-S7** — Goals. Plan: TBD.
- **M1-S8** — Local notifications.
- **M1-S9** — JSON export.

After M1-S9: stop, dogfood for a week. M2 priorities come from real pain, not planning. M2 / M3+ narrative lives in `CONTEXT.md` §8.

## Deferred / on-demand

Off the critical path; pulled when a trigger fires. Detail and trigger conditions live in [backlog.md](backlog.md).

- **M1-S4.7** — NFC polish (cold-start dispatch verification + multi-binding redesign + scan-conflict re-prompt).

---

*Update when sprints complete (✓), when scope shifts, or when a new sprint is added. Per-sprint detail belongs in `docs/sessions/M{X}-S{Y}-prep.md`, not here.*
