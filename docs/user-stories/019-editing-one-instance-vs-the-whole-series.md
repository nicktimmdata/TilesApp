---
id: US-019
title: Editing one instance vs the whole series
date: 2026-05-14
status: shaped
related_to:
  - US-017
---

# Editing one instance vs the whole series

A user wants the standard calendar pattern: when editing a recurring item, choose whether the change applies to just this one, this and future, or all. "Move next Friday's meeting to Saturday" → this only. "Time changed permanently from now on" → this and future. "Rename" → all.

## Child stories

- **Edit this instance only.** Single-occurrence override; rule untouched.
- **Edit this and future.** Splits the series; past instances keep old rule.
- **Edit all.** Rewrites the rule.
- **Skip / delete a single instance.** Cancel "next Tue" without breaking the series.

## Paths

### Path: Move a single occurrence
**Path Goal:** Move next Fri 4pm meeting to Sat 10am, others unaffected.

Item Detail → upcoming → tap Fri 4pm → Edit → new time + date → Save → "Apply to: this only" → next Fri shows new time/date; remaining instances unchanged.

---

### Path: Edit this and future
**Path Goal:** Change the recurring time from now on.

Item Detail → upcoming → tap next instance → Edit → new time → Save → "Apply to: this and future" → from this instance onward uses new time; past instances preserved.

---

### Path: Edit the whole series
**Path Goal:** Rename or change every instance.

Item Detail → ⋯ → Edit item → change name / recurrence → Save → "Apply to: all" → all past + future entries reflect change.

---

### Path: Skip a single instance
**Path Goal:** Cancel next Tue without breaking the series.

Item Detail → upcoming → tap Tue → "Skip this one" → confirm → instance hidden / marked skipped; rule continues.

---

**Gaps surfaced:**
1. Per-instance override storage — RFC 5545 RECURRENCE-ID equivalent; no future-instance override model today.
2. Series-split semantics for "this and future" — duplicate item w/ end-date on old rule? One item w/ versioned config?
3. Skip / cancel for a single instance — distinct from a missed log; the slot doesn't exist.
4. Apply-to picker UI — three-button confirmation common to calendar apps.
5. Overlap w/ "Customizing per-day times" — slot-level edits there share the single-instance-override primitive.
