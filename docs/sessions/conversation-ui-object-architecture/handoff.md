# Conversation handoff: ui-object-architecture

Wrapped: 2026-05-15 (temp)
Running doc: `docs/sessions/conversation-ui-object-architecture/running.md`
Side-quest of: `conversation-brainstorm-status-drift-audit` (brainstorm #4 right-tap on list)

> **Concept established this session, NOT LOCKED.** Pick up in new thread to lock as ADR-0020 or amend after pressure-testing. Strongest case captured below; counter-arguments preserved for fair re-entry.

---

## What's done

- **Reframed** the original "UI Object table" proposal from *consolidation* ("scattered UI config is bad") to *ownership scope* ("each setting belongs to its natural owner; scatter is fine if owners are clean"). Memory captured: `feedback_ui_config_ownership_frame.md`.
- **Walked** existing schema's UI-shaped slots: `items.behavior_config`, `item_memberships.display_config`, `views.display_config`, `views.filter_config`, `label_types.display_context`, `templates.last_cloned_at`, `pd-ui-*` family convention (S6.5-prep:147). Each owns a distinct scope.
- **Found** 3 brainstorm-queue entries that point at a missing-owner shape `(surface × item)`: #15 quick views/dashboards, #18 per-person org + color resolution, "Smart tags" entry. User's 30-calendar example (`30 calendars × 30 color schemes × 30 items ≠ 900 combos`) lands exactly here.
- **Proposed shape** (parallel graph mirroring `property_defs` + `item_properties` from dec-0014): `object_types` + `object_setting_defs` + `objects` + `object_settings`. Single nullable `item_id` on `object_settings` carries the per-(surface × item) override layer.
- **Locked waterfall is not YAGNI** (user push): tap behavior, tile rendering, "what options to show where" all hit it. Resolver rule: setting_def declares `allowed_scopes`, resolver walks most-specific-first, first hit wins.
- **Locked: views + templates do NOT collapse into objects.** NS-3 (user mental model) > NS-1 (collapse-for-purity). Keep named-purpose tables.
- **NS-4 explicit scope-out:** objects graph is direct-mutation, NOT event-sourced through `action_logs`. UI prefs are low-stakes; wipe-and-rebuild from app defaults is acceptable. Requires invariant amendment (`invariants.md` inv-001 carve-out).

## What's next

- **Lock or amend the concept** in a fresh-context walk. Goal: graduate from "concept" to ADR-0020 (or kill it). Suggested fork tests in §"Pressure tests" below.
- **If lock:** route through `/pm-decision-explore` to open `docs/decisions/0020-ui-objects-primitive.md`. Affected files (Pillar 1 manifest): `docs/data-model.md` (4 tables added), `docs/invariants.md` (inv-001 scope-out OR new inv-004), CLAUDE.md Critical Rules (possibly new rule re: UI-config home), `docs/sessions/M*-prep.md` (sprint placement).
- **If amend:** narrow scope (e.g., skip `object_types` catalog table, fold into convention only) or re-fork on a specific pressure test that fails.
- **If kill:** capture reason; route `(surface × item)` problem to whichever specific brainstorm entry surfaced it; treat as failed exploration not wasted (the ownership-frame memory still holds).

## Strongest argument for the proposal

How to approach: 9 affirmative reasons, then 3 honest counter-arguments. Read affirmatives 1-3 first (pattern reuse + concrete missing owner + waterfall inevitability) — those are load-bearing. 4-9 are reinforcement. Counters at the bottom keep the case honest; don't skip them.

**1. Pattern is already proven in this codebase, not new design.** Mirror of dec-0014's `property_defs` + `item_properties` shape: catalog table (typed) + values table (per-entity). Same `value_text` / `value_num` / `value_json` columns. Same name-lookup resolution. Same NULL-as-unset semantics. The team has shipped this shape once and lived w/ it; applying it to a parallel domain is reuse, not invention (NS-1).

**2. Missing-owner test passes concretely.** Three brainstorm entries (not theoretical) name an owner shape current schema cannot express:
- #15 "Quick views / custom dashboards": per-(dashboard × item) tile position, size, render. Not item-wide. Not view-wide (dashboards aren't views — they're arrangements OF views + items).
- #18 "Per-person org + color resolution": color waterfall (master → tag override → smart-tag override) requires layered storage. No existing slot supports the layers.
- "Smart tags" entry: applied rule-output → color/tag override per (item × rule). No home.

These are the cases without a clean owner today. The proposal earns on missing owners, not on count of existing slots (per the reframed `feedback_ui_config_ownership_frame.md` rule).

**3. Waterfall is foundational, not speculative.** User push 2026-05-15: tap behavior + tile rendering + "options to show where" are almost guaranteed to surface. Without a unified primitive, every consumer (long-press menu, gesture dispatcher, color resolver, tile renderer) invents its own resolution chain. Costs compound — bug class = inconsistent precedence across surfaces. One built-in resolver + per-setting policy via `setting_def.allowed_scopes` collapses N implementations into 1.

**4. Lifecycle separation is genuinely different (NS-4 tension is real).** Items demand event-source audit — "did the user log this routine? when? from which surface?" is forensic-grade. UI prefs are not — "did the user pin this list?" doesn't need replayable history. Forcing UI churn through `action_logs` = log noise (~10x volume of domain events for active users) with zero rebuild value. Direct-mutation is the honest model for this domain. Invariants.md inv-001 already anticipates carve-outs ("cache must be re-derivable from logs alone" — UI prefs are explicitly NOT a cache of logs, they're independent state).

**5. Waterfall built-into-primitive has clean future-code rule.** Single resolver:
```ts
function resolve(setting_def, object_id, item_id) {
  for (const scope of setting_def.allowed_scopes) {
    const row = lookupByScope(scope, object_id, item_id);
    if (row) return row.value;
  }
  return setting_def.default;
}
```
Future engineer reads the setting_def to know precedence. No tribal knowledge. Per-setting policy is data, not code-path branches.

**6. NS-1 reusable — same primitive shape, different domain.** Maximum architectural symmetry. New engineer who knows `property_defs` already knows `object_setting_defs`. Mental model is one shape applied twice, not two shapes.

**7. NS-3 user mental model — surfaces are not "things in my life."** A dashboard, calendar, drawer, or "batch mode" is the app's *arrangement* of the user's items. The user wouldn't say "I track my dashboard." They'd say "I arrange my dashboard." Different category. Forcing surfaces into `items` (e.g., `behaviors=['dashboard']`) bleeds the categories — a row that's both "a thing in my life" and "an app arrangement" muddies what `items` means. Separate graph keeps the line clean.

**8. Thin landing — low up-front cost.** M1 scope: 4 thin tables + 1 invariant amendment + 1 resolver function. Zero seeded `object_types`. Zero seeded `object_setting_defs`. No catalog content until first concrete use earns a seed. ~50 LOC migration, ~30 LOC resolver. Complexity ledger: bounded.

**9. Future-proofs cloud + reset semantics.** When cloud sync arrives (Phase 2+), items must sync (multi-device truth) but UI prefs may stay device-local. Separate graph makes this a no-op design — sync `items` + `item_properties` + `action_logs`; skip `objects` + `object_settings`. "Wipe my UI customizations" becomes a clean `DELETE FROM object_settings WHERE user_id = ?` — no risk of nuking domain data.

---

**Counter-arguments (preserved for fair re-entry):**

**C1. NS-2 (earn complexity).** Four tables before the first concrete use. Cold-start cost is real. Mitigation in the proposal: zero seeded content, no catalog, no waterfall logic active until first setting_def lands. But the *tables themselves* are upfront. Honest tension.

**C2. Drift risk over time.** Second graph parallel to items may grow incoherent if discipline slips. Engineers may add "UI-ish" data to items, or "item-ish" data to objects, blurring the line. Mitigation: convention rule in CLAUDE.md Critical Rules (proposed). But conventions decay; tables persist.

**C3. inv-002 spirit-violation risk.** Inv-002 says "no separate table for an items-variant." Objects aren't a variant of items (different category), but they're *structurally* similar enough that future engineers may rationalize "items-variant" patterns into objects. Watch for: anyone trying to make a dashboard "complete-able" or "log-able" — that's items-territory leaking.

---

**Pressure tests for the next walk:**

- **Concrete walk:** pick `cascade-on-tap` (brainstorm #4) end-to-end. Define the setting_def. Define `dashboard` as an `object_types` row. Define a `list-item` carrying its own item-wide override. Run the resolver against 3 scenarios (default cascade, item override, mode override). Does the rule survive contact?
- **Item vs object boundary stress:** propose a "View" as an `objects` row (object_type='view'). Does the existing `views` table become redundant or complementary? Earlier session said "no collapse." Test that under a real ADR.
- **Migration impact:** does ANY existing data migrate into objects+settings, or is it 100% greenfield? If migration is needed (e.g., `items.behavior_config.list.cascade_on_tap` → `object_settings` row), what's the move-or-coexist call?
- **Per-user vs per-device:** if a user has the app on 2 devices, are object_settings per-(user) or per-(user × device)? Cloud-sync question that lands here.
- **Cardinality kill:** what's the worst-case row count for `object_settings`? E.g., 50 items × 5 surfaces × 10 settings = 2,500 rows per user. Trivial. But probe before lock.

## Files touched

- `docs/sessions/conversation-ui-object-architecture/running.md` — `Last resumed` line stamped (2026-05-15).
- `C:\Users\NickWork\.claude\projects\C--Users-NickWork-Code-TilesApp\memory\feedback_ui_config_ownership_frame.md` — NEW memory (ownership-scope reframe rule for future architecture walks).
- `C:\Users\NickWork\.claude\projects\C--Users-NickWork-Code-TilesApp\memory\MEMORY.md` — pointer added to new memory.
- `docs/sessions/conversation-ui-object-architecture/handoff.md` — this file.

## Files to read first (next agent)

1. `docs/sessions/conversation-ui-object-architecture/handoff.md` — this file.
2. `docs/sessions/conversation-ui-object-architecture/running.md` — original framing (pre-evolution); shows the 4 paths considered.
3. `docs/decisions/0014-item-property-storage-architecture.md` — the architecture this proposal mirrors. Read §B′ + Amendment 2026-05-14 carefully.
4. `docs/invariants.md` — inv-001 (event-source) + carve-out language for the proposed NS-4 scope-out.
5. `docs/data-model.md` — current `items.behavior_config`, `item_memberships.display_config`, `views.display_config`, `views.filter_config`, `label_types.display_context`, `templates` table. The schema the proposal layers onto.
6. `docs/brainstorm-queue.md` — entries #4 (cascade-on-tap), #15 (quick views/dashboards), #18 (per-person org + color). The concrete missing-owner cases.
7. `docs/NORTHSTAR.md` — NS-1, NS-2, NS-3, NS-4 are all in tension; load before re-litigating.

## Key locked conventions / decisions

- **Ownership-frame methodology (memory):** UI-config storage decisions test natural owner first, not consolidation. Apply this lens to ALL future architecture walks, not just this one.
- **Views + templates do NOT collapse into objects.** Lock survives next-thread amendment unless explicit pressure-test fails.
- **Waterfall is in-scope for the primitive, not YAGNI.** If the concept survives to lock, the resolver is part of M1 land, not deferred.

## Out of scope (queued separate)

- **Seeded `object_types` catalog at M1** — defer to first concrete use earning a type seed. Don't pre-populate.
- **Per-user vs per-device object_settings split** — cloud-sync territory; revisit when sync work lands.
- **Existing `items.behavior_config` keys migration to objects+settings** — only if specific keys ARE surface-side (e.g., `cascade_on_tap`); separate migration plan needed if pursued.
- **`pd-ui-*` family convention deprecation** — if objects graph lands, does `pd-ui-*` family become unnecessary? Or do they cover different scopes? Walk in lock thread.

## Affected-files verification (Pillar 3)

No ADR locked or drafted in this thread. Verification gate N/A. Section preserved for next thread if lock occurs.

## Drift flags surfaced

- `docs/data-model.md` — 4 new tables proposed (`object_types`, `object_setting_defs`, `objects`, `object_settings`). Would need Mermaid + DBML + entity blurb updates when locked.
- `docs/invariants.md` — inv-001 needs a carve-out for the objects graph (NS-4 scope-out: direct-mutation NOT event-sourced). Possibly new inv-004 instead of amending inv-001.
- `docs/NORTHSTAR.md` — NS-4 tension surfaces ("state from events" vs "UI graph is direct mutation"). Lock thread should add explicit "UI prefs out-of-scope" qualifier to NS-4 OR drop NS-4 strictness across the board (latter is heavier).
- `docs/decisions/` — ADR-0020 candidate. Naming: `0020-ui-objects-primitive.md` or `0020-ui-config-storage-architecture.md`.
- `CLAUDE.md` — Critical Rule candidate (new): "UI artifacts (surfaces, modes, arrangements) are objects, not items. Don't bleed across." Lands ONLY if lock survives.
- `docs/brainstorm-queue.md` — entries #4, #15, #18 status update: if lock survives, they become "promoted-to-decision" (or "promoted-to-backlog" w/ resolver dependency).

## Suggested startup prompt for new chat

> Resume `conversation-ui-object-architecture`. Concept established last session, NOT LOCKED: parallel `object_types` + `object_setting_defs` + `objects` + `object_settings` graph mirroring dec-0014's `property_defs` + `item_properties`. Waterfall resolver via `setting_def.allowed_scopes`. Read the handoff doc's strongest argument + counter-arguments + pressure tests. Run the cascade-on-tap end-to-end test first. Decide: lock as ADR-0020, amend scope, or kill.
