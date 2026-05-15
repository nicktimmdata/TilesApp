# Conversation handoff: drift-system-pillars

Wrapped: 2026-05-15 (permanent)
Running doc: `docs/sessions/conversation-drift-system-pillars/running.md`

---

## What's done

- **Diagnosis.** Identified canonical-doc drift as recurring failure pattern across long deepdive convos (`type-behavior-from-stories` audit found 5 hard misses + 3 partials AFTER drift-reconcile commit `8d953bb`). Root: trust-only mechanism between "lock said X" and "canonical doc reads X." No machine-verifiable bridge.
- **4-pillar system designed + applied.** All 4 pillars live, committed under `convo-lock:` prefix:
  - **Pillar 1** — `affected_files: []` mandatory ADR frontmatter. Declares every canonical doc / section each lock requires editing. Commit `f98f8d4`.
  - **Pillar 2** — `## Working artifact` 5th section in convo scaffold. Holds blocks verbatim in target canonical-doc shape (vs `## Drafts` = freeform exploration). Wrap = block-move, not re-derive. Commit `00fb3e2`.
  - **Pillar 3** — `/pm-conversation-wrap` step 2c verification gate. Reads ADR manifests, greps targets, reports landed/missed/partial. Permanent wrap BLOCKED if any miss. Commit `30d8756`.
  - **Pillar 4** — PostToolUse hook on Edit/Write of `docs/sessions/conversation-*/(running|handoff).md` injecting per-lock commit reminder. Script: `.claude/hooks/convo-lock-reminder.ps1`. Hook commit `57bdfa2`.
- **Self-test passed.** Pillar 4 hook fired on this convo's running.md write (2026-05-15); 3 `convo-lock:` commits landed in sequence per spec.
- **First live test of Pillar 3.** This very wrap. Audit = vacuous (no ADRs this thread). Skill behaved as designed; clean perm-wrap path.

## What's next

Thread complete. Next user actions touching this system (separate threads):

1. **`dec-0017` flip to `accepted-principles` or `accepted`.** Add `affected_files: []` manifest at flip-time (Pillar 1 forward-only convention applies). Drives first real Pillar 3 exercise.
2. **`type-behavior-from-stories` perm-wrap attempt.** Drift catch-up + dec-0017 flip + dec-0015 amendment + canonical-doc primitives rewrites are pre-reqs. Use the live Pillar 3 gate.
3. **Backfill watch.** Old ADRs (0001-0019) without `affected_files` surface as "manifest missing" in audits — informational, not blocking.

## Files touched

- `docs/sessions/conversation-drift-system-pillars/running.md` — NEW. Retro-open scaffold with 5-section shape (includes Working artifact per Pillar 2).
- `.claude/skills/pm-decision-explore/SKILL.md` — MOD. Add `affected_files` to ADR frontmatter template + author guidance subsection. Pillar 1.
- `docs/decisions/README.md` — MOD. Document `affected_files` field + grep recipes (manifest queries, ADRs-touching-doc queries). Pillar 1.
- `.claude/skills/pm-conversation-start/SKILL.md` — MOD. Add `## Working artifact` as 5th section in scaffold + section-semantics subsection distinguishing Drafts vs Working artifact. Pillar 2.
- `.claude/skills/pm-conversation-wrap/SKILL.md` — MOD. Step 2c (verification gate) + handoff doc template gains "Affected-files verification" section + What NOT to do gains miss-block rule. Pillar 3.
- `.claude/hooks/convo-lock-reminder.ps1` — NEW (shipped earlier this session). PowerShell script: stdin → file-path regex match → emit `additionalContext` reminder. Pillar 4.
- `.claude/settings.json` — MOD. PostToolUse hook block w/ matcher `Write|Edit|MultiEdit` pointing at the script. Pillar 4.

## Files to read first (next agent)

1. **This handoff doc.**
2. **`.claude/skills/pm-decision-explore/SKILL.md`** — for new `affected_files` convention when authoring ADRs.
3. **`.claude/skills/pm-conversation-wrap/SKILL.md`** — step 2c is the verification mechanism; understand the gate before running wraps.
4. **`.claude/skills/pm-conversation-start/SKILL.md`** — Working artifact vs Drafts section semantics.
5. **`docs/decisions/README.md`** — grep recipes for manifest queries.

## Key locked conventions / decisions

- **ADR `affected_files: []` mandatory.** Every key_lock implies canonical-doc edits — declare them. Empty array valid only for purely procedural ADRs (rare).
- **`## Working artifact` = 5th convo section.** Locked content in target-canonical-doc shape. Distinct from `## Drafts` (freeform exploration).
- **Permanent wrap gated on Pillar 3 audit.** Miss any `affected_files` target → demote to temp OR land missing edits first.
- **`convo-lock:` commit prefix.** Per-lock commits on conversation docs. Hook reminds; AI commits inline when lock lands.
- **Forward-only manifest convention.** Existing ADRs without `affected_files` flag as "manifest missing" but don't block. Backfill is busywork; amendment-on-edit catches live ones.

## Out of scope (queued separate)

- **Backfilling `affected_files` to ADRs 0001-0019.** Forward-only; addressed at amendment time. Not blocking.
- **Doc-as-code / generator scripts (ADR locks → canonical-doc skeleton).** Explicitly out of scope per Pillar 2 design discussion — discipline first, automation only after pattern proves.
- **Mid-convo audit checkpoint skill (`/pm-conversation-audit` every ~5 locks).** Discussed during pillar walk; deferred until 4 pillars prove insufficient.
- **Brainstorm-queue entry on data-model drift.** Drafted in chat but not written — superseded by direct apply of all 4 pillars.

## Affected-files verification (Pillar 3)

No ADRs locked / amended / drafted during this thread. Audit vacuous.

Totals: 0 landed / 0 missed / 0 partial. Permanent wrap unblocked.

## Drift flags surfaced

None. This thread edited skill files + meta-docs (`decisions/README.md`) + hooks/config. No canonical product-doc (`docs/data-model.md` / `CONTEXT.md` / `docs/ui-map.md` / `docs/NORTHSTAR.md` / `docs/backlog.md`) changes proposed.

## Suggested startup prompt for new chat

> Pillars 1-4 of drift-system-pillars are live as of 2026-05-15. First real exercise: flip `dec-0017` status (draft → accepted or accepted-principles) and add its `affected_files` manifest at flip-time. After that, attempt permanent wrap of `type-behavior-from-stories` to drive the Pillar 3 verification gate end-to-end. See `docs/sessions/conversation-drift-system-pillars/handoff.md` for full system locked conventions.
