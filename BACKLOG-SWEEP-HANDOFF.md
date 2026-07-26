# Handoff — 6 backlog items from the 2026-07-26 consolidation sweep

**For:** a fresh session in this repo (`TilesApp`), picking off one or two of these.
**Source:** `ee1fed3` (consolidation sweep). Entries live in `docs/backlog.md` — 4 in Needs-triage, 2 in Build-when.
**Start here:** pick from the table, read that item's section, do the work, commit.

Repo state: on `main`, clean tree, `main` = `dev` = `origin`. Only one conversation thread open
(`bottom-sheet-ux-pattern`, live in another chat — don't touch `src/components/BottomSheet.tsx`,
`src/components/forms/FormShell.tsx`, or `docs/decisions/0026-text-entry-pattern.md`).

---

## Pick one

| # | Item | Effort | Needs a decision from you? |
|---|---|---|---|
| 1 | Milestone-plan drift | ~15 min | No |
| 2 | `_incoming/` folder cleanup | ~30 min | Yes — delete vs archive 78 files |
| 3 | Derivations catalog + data-flow trace | 1-2 hr | No |
| 4 | `bt-list` catalog mismatch | ~30 min | Yes — restore row vs amend ADR |
| 5 | ADR for pm-render-companion | ~45 min | No (routes via `/pm-decision-explore`) |
| 6 | `pm-dogfood-triage` skill internals | 1-2 hr | No |

**Recommended for a short session:** #1 then #2. Both mechanical, both visibly reduce clutter.
**Recommended if you want substance:** #3 — it's the biggest real documentation gap in the repo.

---

## 1. Milestone-plan drift — ~15 min

**What it actually is:** `docs/milestone-plan.md:27` still says "Next: **M1-S6.13**" and has no ✓ entries for S6.13 or
S6.14, even though both shipped two months ago (`f9b2786` 2026-05-19, `1aa78be` 2026-05-20). Anyone reading the milestone
plan today gets a two-month-stale picture of where the project is.

Second half of the same fix: the **S6.15+ design-swap queue** — 7 surfaces (ItemDetail, Calendar, Notes, Settings,
Pin+Checklist, Views, Builder) — was itemized *only* inside `conversation-design-rework-plan/running.md`, which is now
permanently wrapped. None of the 7 has shipped. If it isn't copied into the milestone plan it's effectively lost.

**Do:** add ✓ entries for S6.13 + S6.14, update the "Next:" pointer to current reality (S8.1 per `CLAUDE.md`), and paste
the 7-surface queue in as a named section. Note while you're there: **Lists is missing from that queue** despite being one
of the 6 landing modules — worth adding or explicitly noting as deliberate.

**Route:** `milestone-plan.md`'s writer is `/pm-sprint-wrap`. Cleanest is to fold this into the next sprint wrap. If you
do it standalone, say so in the commit message.

**Done when:** milestone plan reflects S6.14 as the last shipped foundation sprint and the 7-surface queue has a home
outside a wrapped conversation doc.

---

## 2. `_incoming/` folder cleanup — ~30 min, needs one decision

**What it actually is:** `docs/design/_incoming/tilesapp/` holds **78 files, none tracked by git**. Among them are the
exact dead artboards that a whole conversation thread (`design-workflow`) was opened about:
`drawer-explorations.jsx`, `directions.jsx`, `nav-directions (archive).jsx`, `TilesApp Menus (archive).html`,
`Build-a-Tracker v1 (archive).html`. Those were stripped from `docs/design/project/` on 2026-05-18 (`e66a5af`,
`14135f0`) — but nobody deleted the copies sitting in `_incoming/`.

`docs/visuals-lifecycle.md:11-22` defines the folder map for `handoff-drafts/` → `project/` → `visuals/` →
`sessions/*/visuals/`. **`_incoming/` appears nowhere in it.** No owner, no triage step, no lapse-catcher.

**The decision is smaller than 78 files.** Inventory taken 2026-07-26:

- **55 of 78 are duplicates by filename** of files already in `docs/design/project/`. The promotion happened; the source
  copies were never cleaned. Safe deletes.
- **23 are unique**, and they sort into three piles:
  - **14 chat transcripts** — `chats/chat1.md` … `chat15.md`. Likely the only surviving record of the Claude Design
    conversations. **This is the actual call to make.**
  - **7 design artifacts, mostly self-labelled dead** — `Build-a-Tracker v1 (archive).html`,
    `nav-directions (archive).jsx`, `TilesApp Menus (archive).html`, `drawer-explorations.jsx`, plus three
    `TilesApp Theming` variants (v1 / standalone / standalone-src).
  - **2 loose files** — `tilesapp/README.md` (bundle preamble) and `project/builder-screens.jsx`.

**Check `builder-screens.jsx` before deciding anything.** It carries no "(archive)" marker and has no counterpart in
`design/project/` — so it may be unpromoted work rather than a reject. Everything else in the unique list either names
itself archive/v1 or is a transcript.

**So the real question is:** keep the 14 transcripts (and if so, where — `docs/design/chats/`? out of the repo?), or drop
them? The other 64 files sort themselves once that's answered.

Folder counts for reference: `_incoming/tilesapp/` 1 · `chats/` 15 · `project/` 52 · `project/uploads/` 10.
By type: 30 `.jsx` · 25 `.md` · 17 `.html` · 3 `.js` · 2 `.png` · 1 `.json`.

**Nothing here is tracked by git — deletions are unrecoverable.** Copy anything uncertain out first.

**Do:** whichever you pick, then add `_incoming/` to the `visuals-lifecycle.md` folder map with a one-line rule so the
next bundle drop has a defined destiny.

**Optional second half (~30 min more):** add a bundle-triage step to `/pm-sprint-wrap` Pass E that audits
`docs/design/project/CLAUDE.md`'s canonical list against what's actually on disk.

**Worth knowing:** `/pm-conversation-wrap` step 2d does visuals triage — but only on *permanent* wrap, and every wrap
defaults to temp. It has effectively never run; `docs/visuals/` has never even been created. `/pm-sprint-wrap` Pass E is
carrying the whole load. That's why enforcement belongs there.

**Done when:** `_incoming/` is either empty or explicitly governed, and the folder map covers it.

---

## 3. Derivations catalog + one data-flow trace — 1-2 hr

**What it actually is:** two related writing tasks, both filling the largest documentation gap in the repo.

(a) **`src/derivations/` has 14 modules, no README, and no canonical doc describing the registry shape.** The only
description anywhere is `docs/decisions/0013-derivations-registry.md`, which is a decision record, not a catalog. Someone
reading the codebase cannot find out what derivations exist or what each computes without opening all 14 files.

(b) **Nothing stitches the layers into one readable trace.** `CONTEXT.md` covers migrations and schema, `docs/ui-map.md`
covers surfaces, but the seam — what actually happens from a tap to a rendered row — exists nowhere. The path is roughly
`tap → tapDispatcher → writePath.recordAction → action_logs → derivation → render`.

**Do:** write a derivations catalog blurb into `docs/data-model.md` (one line per module: name, input, output, who reads
it), plus a single end-to-end trace doc following one real tap through every layer.

**Why now is a good time:** the data layer is frozen. `src/db` last moved 2026-05-31, `src/lib` 2026-05-25,
`src/derivations` 2026-05-23. The last ~8 weeks of commits have been UI-only. What you write won't go stale.

**Do NOT trust:** `conversation-app-dev-data-flow-tour/running.md:14-18` has a codebase map from 2026-05-17 that is
two months out of date (35 commits hit `src/db`/`src/lib` after it; migrations 015-019, `goalsDao`, 4 new derivations,
and the S7.8 hybrid prompt resolver all postdate it). Re-derive from the actual tree.

**Done when:** someone new can answer "what derivations exist?" and "what happens when I tap a tile?" from docs alone.

---

## 4. `bt-list` catalog mismatch — ~30 min, needs one decision

**What it actually is:** a three-way disagreement about whether `list` is a behavior.

- `migrations/sqlite/migration_006_behaviors_reshape.sql:17` runs
  `DELETE FROM behavior_types WHERE name IN ('recurring_habit', 'checklist', 'list')` and the post-reshape catalog
  never re-inserts `list`.
- `docs/decisions/0017-user-facing-creation-taxonomy.md:14` locks an **8-behavior catalog that includes `list`**.
- `src/lib/pickerPresets.ts:23` still writes `behaviors: ['list']` when creating a list.

So the app writes a behavior whose catalog row was deleted.

**What the row actually is.** `behavior_types` is described at `migration_001_init.sql:20` as "canonical metadata
(defaults, JSON Schema, UI hints) for each behavior," with per-item overrides in `items.behavior_config` merged at read
time. The deleted row was one line in `migration_002`:

```sql
('bt-list', 'list', 'Container for other items.', '{}', NULL, NULL, ...)
```

Empty schema, null hints, one description string. So this is a **metadata row, not a feature** — restoring it is cheap.

**It looks like collateral damage, not an intentional retirement.** `migration_006:17` deleted `list` alongside
`recurring_habit` and `checklist` — but those two were genuinely retired by dec-0017, whereas `list` **stayed in the
locked catalog**: `dec-0017:14` reads "Post-reshape catalog = 8 behaviors total: scheduled, completable, **list**,
alertable, countable, date-bounded, count-bounded, per-log-fields."

**Severity: low, unverified.** `behavior_types` has no non-test reader in `src/` today, so the read-time merge path isn't
wired to anything. The row would only start mattering when something actually reads behavior defaults. Confirm that
before spending time here.

**Your decision:**
- **(a) Restore** — new append-only migration re-inserting the one row in the same shape. Migrations are append-only per
  Critical Rule 5; **do NOT edit 006**. Straightforward, and matches the locked catalog.
- **(b) Amend dec-0017** to drop `list` from the 8-behavior catalog. Harder to defend: it means arguing lists aren't a
  behavior while `src/lib/pickerPresets.ts:23` still writes `behaviors: ['list']` on every list created.

Leaning (a) unless you have a reason lists shouldn't carry behavior metadata.

**Done when:** the three sources agree, and whichever way you go is recorded in dec-0017.

---

## 5. ADR for pm-render-companion — ~45 min

**What it actually is:** the render-companion architecture was deliberately left un-ADR'd with an explicit condition:
"defer until pattern proves out across 2-3 sprints"
(`docs/sessions/conversation-pm-sprint-start-mock-render-bake/handoff.md:76`). **It's now been used in 4** — M1-S6.11,
S7.5, S7.6, S7.8 all carry `## Design mapping` blocks. The deferral condition is met, so the ADR is owed.

**What the ADR should lock** (all already operating, this is documentation of live practice, not a new decision):
scale-based dispatch thresholds (<200 lines inline / 200-600 one subagent / 600+ N parallel), the consent gate firing once
per conversation, per-mock confirm with a batch escape, the `{YYYYMMDD_HHMM}_{convo_slug}_{doc_slug}.html` naming
convention, dual-write to repo staging + Drive Desktop, and the 5-state promotion lifecycle.

**Route:** `/pm-decision-explore`. Next free ADR number is **0028** (0027 is the template pack model, landed today).
Use the two-zone format — lean head above `<!-- HISTORY-BELOW :: current state ends above this line -->`, append-only
`## History` below, plus a mandatory `affected_files` block. Template: `docs/decisions/0000-template.md`.

**Done when:** ADR 0028 exists, status `accepted`, and `pm-render-companion/SKILL.md` links to it.

---

## 6. `pm-dogfood-triage` skill internals — 1-2 hr

**What it actually is:** the skill is a 65-line stub with a live `Status: barebones` marker at
`.claude/skills/pm-dogfood-triage/SKILL.md:10`. It has never fired. Its job is to take accumulated friction notes from
`docs/dogfooding-log.md` and route them somewhere useful.

**Trigger not yet met:** the skill's own heuristic wants ~5 log entries; there are currently 2 (both added 2026-07-26).
So this is *pre-emptive* work — fine to do, but it's the least urgent of the six.

**Do:** write the triage flow — read the log, cluster entries by surface, route each cluster (backlog / brainstorm /
sprint-prep / drop), then stamp `→ triaged` markers back onto the log entries so they aren't reprocessed.

**Model it on:** `.claude/skills/pm-dogfood-add/SKILL.md` — the complete sibling, which fired cleanly on 2026-07-26.

**Don't get confused by:** `PM-SKILL-UPDATE-PLAN.md:63` classifies this skill VOCAB-ONLY for the template merge. That
only touches wording — it will **not** fill these internals. The two efforts don't collide.

---

## Ground rules for whoever picks this up

- **Don't touch** `src/components/BottomSheet.tsx`, `src/components/forms/FormShell.tsx`, or
  `docs/decisions/0026-text-entry-pattern.md` — live in the `bottom-sheet-ux-pattern` session.
- **Canonical docs name their writer skill** in a `**Writers:**` block at the top. Route through it rather than
  hand-editing — `milestone-plan.md` → `/pm-sprint-wrap`, `docs/decisions/` → `/pm-decision-explore`,
  `docs/backlog.md` → `/pm-backlog-add`.
- **Migrations are append-only** (Critical Rule 5). Relevant to #4.
- **Mark the entry shipped in place — do NOT delete it.** The convention is a dated status line on the existing entry,
  e.g. `**Status (2026-05-24): graduated to dec-0026** (docs/decisions/0026-text-entry-pattern.md)` at `backlog.md:79`,
  or `**Status (2026-05-21): resolved — light decision, see M1-S7.5-prep.md**` at `:105` and `:124`. Deleting destroys the
  "why we decided this" trail; the dated status line is what stops the next sweep re-reporting it as open. Adding a status
  line to an existing entry is a direct edit — the `**Writers:**` block permits that; `/pm-backlog-add` is for *new*
  entries only.
