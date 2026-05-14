# Conversation handoff: occurrence-as-item-reframe

Wrapped: 2026-05-13 (temp)
Running doc: `docs/sessions/conversation-occurrence-as-item-reframe/running.md`
Side-quest of: `conversation-type-behavior-from-stories`

---

## What's done

- **Locked architecture model:** each occurrence = its own item, DAO-identical to single events. Parent = template + rule + lineage root. Lazy materialization is pure optimization. ALL per-occurrence data (incl. taps) lives on the child row — never split across parent/child. Resolved earlier-round Shape D hybrid objection (taps-on-parent / overrides-on-child).
- **H1 materialization trigger locked:** ANY user gesture targeting a specific occurrence triggers materialization. Tap-from-dashboard = "today's occurrence" = materialize today's child. Parent-level mutations (rule change, archive parent, etc.) do NOT trigger materialization.
- **Untouched past stays virtual:** derivation infers 5-state history strip (hit/miss/excused/non-day/paused) from rule + action_logs + materialized-child presence. No system-emitted "missed" event needed.
- **Rule history preservation confirmed:** `pd-recurrence` mutations = `field_set` events w/ `actioned_at`. dec-0014 R′ + dec-0013 timestamp-aware derivations cover. Default read mode = frozen-at-time (per NS-4); re-derived-now is rare explicit UX toggle.
- **H5 dashboard visibility resolved via schema collapse:** replace `items.is_template INTEGER` w/ `items.kind TEXT ∈ {regular, template, occurrence}`. Mutually exclusive at schema. Indexable. NET DROP one column vs current dec-0016 plan.
- **Materialized children identified by (origin_id, original_slot) frozen at mat time** — rule changes don't invalidate children. Off-rule children = orphans, render distinctly, don't drop user data.
- **dec-0014 nested-payload extension** — `action_logs.payload` opens to `field_set` rows (was lifecycle-only). Nested namespaced shape: `{source_details:{...}, history:{...}, <future_ns>:{...}}`. Empty = NULL. Use cases earn keys from dogfood.
- **W7 cross-item batch provenance:** new write-category. Identity via `payload.source_details.batch_op_id` on each affected row. No new tables.
- **W-B's 3 per_event pds DROP entirely:** `pd-occurrence_skip` (→ child `is_archived=1`), `pd-occurrence_note` (→ child `pd-notes`), `pd-occurrence_actioned_at` (→ child `pd-scheduled_at`). Migration 008 seed slimmer.
- **dec-0016 clone mode enum extends** — adds `materialize_occurrence` as 3rd value (alongside `use-template`, `duplicate`).

## What's next

1. **Promote locks to ADR.** New ADR (likely `0019` — Occurrence-as-item: lazy materialization for recurrence). Amends dec-0014 (payload to field_set + nested namespace) + dec-0016 (kind enum + new clone mode + materialization trigger rule).
2. **Confirm Path B on template kind value** (drop `kind='template'` for M1; defer to dogfood) — or commit to Path A.
3. **Walk H6** — "this and future" series-split + materialized occurrence interplay (story 19 scope-3).
4. **Update downstream docs** — data-model.md (items.kind, drop pd-occurrence_* per_event trio, add pd-scheduled_at), M1-S6.5-prep.md (migration 005 + 008 seed deltas), dec-0013 (`effectiveOccurrences` child-overlay extension).
5. **Smoke-test perf assumption** for child-overlay calendar query (H3) — verify acceptable at M1 scale.

## Files touched

- `docs/sessions/conversation-occurrence-as-item-reframe/running.md` — new conversation doc, full state + inventory in Drafts
- `docs/sessions/conversation-occurrence-as-item-reframe/handoff.md` — this file
- `docs/brainstorm-queue.md` — entry status `untouched → exploring`, pointer to conversation doc

## Files to read first (next agent)

1. `docs/sessions/conversation-occurrence-as-item-reframe/handoff.md` (this file) — outcome summary
2. `docs/sessions/conversation-occurrence-as-item-reframe/running.md` §State — current locked direction
3. `docs/brainstorm-queue.md` — entry "Occurrence-level scheduling exceptions — unified primitive" (context for original 3 shapes A/B/C considered + rejected)
4. `docs/decisions/0014-item-property-storage-architecture.md` — write-path invariant + R′ + payload rule (amendments needed)
5. `docs/decisions/0016-item-lineage-architecture.md` — lazy materialization lock for `list+scheduled` + clone modes (amendments needed: extend trigger, kind enum, new mode)
6. `docs/decisions/0013-derivations-registry.md` — `effectiveOccurrences` derivation + timestamp-aware reads (needs child-overlay extension)
7. `docs/sessions/conversation-occurrence-as-item-reframe/running.md` §Drafts §Read/write inventory — W1-W6 + R1-R16 + 7 hard reads (background context only — superseded by State locks above)

## Key locked conventions / decisions

- **Each occurrence is its own item** (DAO-identical to single events). Parent = template/rule/lineage. Lazy materialization = optimization only.
- **All per-occurrence data on child row** — no parent/child split. Includes taps.
- **Materialize on ANY user gesture targeting a specific occurrence** (incl. tap-from-dashboard).
- **Untouched-past = virtual.** Derivation infers state from rule + log. No "missed" event.
- **Materialized children identified by (origin_id, original_slot)** frozen at mat time. Off-rule children stay as orphans.
- **`items.kind TEXT ∈ {regular, template, occurrence}`** replaces `items.is_template INTEGER`.
- **`action_logs.payload` allowed on field_set rows.** Nested namespaced JSON. Empty = NULL.
- **dec-0016 `lifecycle:cloned.mode` adds `materialize_occurrence`** as 3rd value.

## Out of scope (queued separate)

- **H4 streak semantics w/ skip** — punt to S7 streak spec per dec-0013.
- **H6 "this and future" series-split interplay** — defer to next round of this conversation.
- **Template kind value (Path A vs B)** — Park decision until dogfood signal; default lean B (drop value).
- **Smart tags / auto-assigned overrides on materialized children** — separate brainstorm entry, not this thread.

## Drift flags surfaced

- `docs/decisions/0014-item-property-storage-architecture.md` — needs amendment: `action_logs.payload` opens to `field_set` rows w/ nested-namespace shape (currently locked as lifecycle-only).
- `docs/decisions/0016-item-lineage-architecture.md` — needs amendment: (a) rename `is_template INTEGER` → `kind TEXT` enum, (b) add `materialize_occurrence` as 3rd `lifecycle:cloned.mode` value, (c) extend lazy-materialization trigger from "list+scheduled.recurrence only" to "all scheduled.recurrence on user gesture toward specific occurrence."
- `docs/data-model.md` — schema deltas: items.kind replaces is_template; drop per_event `pd-occurrence_skip/note/actioned_at`; add per_item `pd-scheduled_at`.
- `docs/sessions/M1-S6.5-prep.md` — migration 005 (lineage cols) gains `kind` instead of `is_template`; migration 008 (property seed) slimmer (drop 3 pds, add 1).
- `docs/decisions/0013-derivations-registry.md` — `effectiveOccurrences` derivation needs child-overlay extension (rule output + materialized-child overlay for the parent's `origin_id`).
- `docs/brainstorm-queue.md` — entry "Occurrence-level scheduling exceptions — unified primitive" status update on next resume (current = `exploring`; will go `promoted-to-decision` when ADR opens).

## Suggested startup prompt for new chat

> Resuming `occurrence-as-item-reframe`. Read handoff at `docs/sessions/conversation-occurrence-as-item-reframe/handoff.md`. The architecture model is locked (each occurrence = its own item, lazy materialized, DAO-identical to single events, all per-occurrence data on child). Next moves: (1) open ADR 0019 promoting these locks + amending dec-0014 + dec-0016, (2) walk H6 (this-and-future + materialized occurrence interplay), (3) confirm Path B on template kind value. Don't re-litigate the model — it's locked. Start by reading the handoff §"Key locked conventions / decisions" + §"What's next" and ask which next-move to take first.
