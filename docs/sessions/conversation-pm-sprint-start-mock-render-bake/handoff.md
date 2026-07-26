# Conversation handoff: pm-sprint-start-mock-render-bake

Wrapped: 2026-07-26 (permanent — supersedes 2026-05-21 temp wrap)
Running doc: `docs/sessions/conversation-pm-sprint-start-mock-render-bake/running.md`

---

## ⭐ Permanent-wrap audit (2026-07-26)

**Closed because the goal shipped — in the same commit that temp-wrapped the thread.** `5565e55` (2026-05-21) both wrapped this thread and landed the entire feature: 605 insertions across 9 files.

`running.md:14` said "**Status:** not started" for 66 days and was simply never updated after the work landed. That stale line caused this thread to be reported as unstarted process work in a 2026-07-26 restart brief. Line corrected at this wrap.

**Verified shipped:**
- `.claude/skills/pm-sprint-start/SKILL.md:165` — `### Step 3.5 — Map plan to design files` exists; `:204` routes `NO DESIGN` surfaces to `/pm-render-companion` before plan lock. That is verbatim the thread's goal.
- Exercised in 4 real sprints — `## Design mapping` blocks in `M1-S6.11-prep.md:130`, `M1-S7.5-prep.md:119`, `M1-S7.6-prep.md:114`, `M1-S7.8-prep.md:71`. `M1-S7.8-prep.md:88` records the gate firing *and being declined*, so the protocol works in both directions.
- All 6 "open work" questions (`running.md:31-36`) are answered inside `pm-render-companion/SKILL.md` — scope/scale `:71`, acceptance gate `:102`, briefing template `:227`, failure fallback `:241`, iteration loop `:248`.

**Routed to backlog at this wrap:**
- ADR for render-companion architecture — the "defer until 2-3 sprints" condition is met at 4. → Needs-triage.
- `visuals-lifecycle.md` cross-links from `CLAUDE.md` / `workflow.md` / `design/README.md` — grep returns zero hits in all three. Folded into the design-bundle-hygiene Build-when entry.

**Standing risk (not this thread's to fix):** `PM-SKILL-UPDATE-PLAN.md:56,72` marks Step 3.5 and `pm-render-companion` as **PRESERVE** — a blind template re-render would delete both.

---

## What's done

- **Visuals lifecycle locked + documented.** Canonical doc at `docs/visuals-lifecycle.md` defines staging (`docs/design/handoff-drafts/`) → 5-state promotion at wrap (UI / ADR / story / convo keeper / delete) → permanent archive (`docs/visuals/...`). Folder map, naming convention, GDrive sync, scale-based render dispatch all in one place.
- **NEW skill `/pm-render-companion`.** Foundational render service. Scale-based dispatch (inline / 1 sonnet subagent / N parallel w/ shared frame slots), consent gate, per-mock confirm w/ batch escape, briefing template, failure fallback, iteration loop. Called by other PM skills when seeing beats reading.
- **5 PM skills updated to integrate render-companion + visuals lifecycle:**
  - `/pm-sprint-start` — Step 3.5 calls render-companion when plan has UI surface w/o design artifact; Step 4 visual-fork note; "callable any step" clarification.
  - `/pm-conversation-wrap` — new Pass 2d visuals triage (permanent wrap only); handoff template gains `## Visuals` section.
  - `/pm-decision-explore` — Step 2 visual-aid note (call render-companion for visual options); Step 5 backing-visual capture on ADR accept.
  - `/pm-user-story-explore` — new refinement option; Step 4 backing-visual capture on status flip.
  - `/pm-sprint-wrap` — new Pass E UI mock graduation.
- **Memory layer updated.** `reference_gdrive_mobile_viewer.md` slimmed to pointer; `feedback_render_html_mocks_before_ui_impl.md` patched (`SendUserFile` → `Invoke-Item`); MEMORY.md re-indexed.
- **GDrive Option B locked.** Drive Desktop sync at `G:\My Drive\Claude\TilesApp\handoff-drafts\` confirmed working. Direct `Write` to that path = zero-token cloud delivery via background sync. MCP path retained as fallback when Drive Desktop offline.
- **Pattern validated in practice.** 4 test renders this session: skill-vs-agent decision aid, acceptance-gate decision aid, upload-options w/ Option A flow diagram, 567-line session summary built via 6 parallel sonnet subagents + PowerShell assembly.

## What's next

- **Exercise the rebuilt skills at next sprint start.** Per `git log`, M1-S7 already shipped and M1-S7.5 (half-sprint slot) is queued — /pm-sprint-start there should now invoke render-companion when planned UI lacks design artifact.
- **Smoke-test the visuals triage step** at next permanent wrap (this convo's eventual close, or a fresh convo that accumulates renders).
- **Optional: drift-flag follow-ups** — link `visuals-lifecycle.md` from `CLAUDE.md` Design section + `docs/workflow.md` doc catalog. Small, defer until next workflow.md edit.
- **Optional: ADR for render-companion architecture** — defer until pattern proves out across 2-3 sprints; right now it's operational, not architectural.

## Files touched

- `docs/visuals-lifecycle.md` (NEW canonical doc)
- `.claude/skills/pm-render-companion/SKILL.md` (NEW skill)
- `.claude/skills/pm-sprint-start/SKILL.md` (UPDATED — Step 3.5, Step 4)
- `.claude/skills/pm-conversation-wrap/SKILL.md` (UPDATED — Pass 2d, handoff template)
- `.claude/skills/pm-decision-explore/SKILL.md` (UPDATED — Step 2, Step 5)
- `.claude/skills/pm-user-story-explore/SKILL.md` (UPDATED — Step 2, Step 4)
- `.claude/skills/pm-sprint-wrap/SKILL.md` (UPDATED — Pass E)
- `~/.claude/.../memory/reference_gdrive_mobile_viewer.md` (SLIMMED to pointer)
- `~/.claude/.../memory/feedback_render_html_mocks_before_ui_impl.md` (PATCHED — `Invoke-Item` sub)
- `~/.claude/.../memory/MEMORY.md` (RE-INDEXED)
- `docs/design/handoff-drafts/landing-current.html` (already existed; was the original quality-bar reference)
- `docs/design/handoff-drafts/sprint-start-mock-companion-design-aid.html` (this session's first decision aid)
- `docs/design/handoff-drafts/_test.html` (GDrive speed test)
- `docs/design/handoff-drafts/_sync_test.html` (Drive Desktop sync test)
- `docs/design/handoff-drafts/20260520_2150_pm-sprint-start-mock-render-bake_skill-vs-agent.html`
- `docs/design/handoff-drafts/20260520_2230_pm-sprint-start-mock-render-bake_acceptance-gate.html`
- `docs/design/handoff-drafts/20260520_2245_pm-sprint-start-mock-render-bake_upload-options.html`
- `docs/design/handoff-drafts/20260521_0001_pm-sprint-start-mock-render-bake_session-summary.html`
- Same staging files mirrored to `G:\My Drive\Claude\TilesApp\handoff-drafts\` (the four `20260520_*` + `20260521_*` + `_test.html` + `_sync_test.html` + `sprint-start-mock-companion-design-aid.html`)

## Files to read first (next agent)

1. This handoff
2. `docs/sessions/conversation-pm-sprint-start-mock-render-bake/running.md` (original State + Open work that drove this session)
3. `docs/visuals-lifecycle.md` (the canonical pattern doc — read this if working in PM skill context or rendering anything)
4. `.claude/skills/pm-render-companion/SKILL.md` (the new skill — read to know what callers can invoke)

## Key locked conventions / decisions

- **Visuals lifecycle**: staging at `docs/design/handoff-drafts/`; 5-state promotion at wrap; permanent archive at `docs/visuals/` (decisions/ + user-stories/) OR convo keeper at `docs/sessions/conversation-{slug}/visuals/`.
- **Render-companion = skill, not delegating agent.** Decision tree in one editable .md. Subagent dispatch happens FROM the skill at runtime when scale earns it.
- **Scale-based dispatch thresholds**: <200 lines = inline · 200-600 = 1 sonnet · 600+ = N parallel w/ shared frame slots.
- **Per-mock confirm gate** for N-section parallel renders; "render all, review at end" is the explicit batch escape.
- **Filename convention**: `{YYYYMMDD_HHMM}_{convo_slug}_{doc_slug}.html` everywhere (staging + GDrive mirror).
- **GDrive Option B (Drive Desktop sync)**: direct `Write` to `G:\My Drive\Claude\TilesApp\handoff-drafts\{filename}.html` = zero-token cloud delivery. MCP fallback only when Drive Desktop offline.
- **GDrive folder ID** (staging mirror): `1dTDJV5LsT3bWBzWCz4okQsVp_VkLy04g`.
- **Backing-visual promotion pattern**: ADR + story skills both prompt on status flip to accepted/shaped — optional, user can decline.
- **Consent gate fires once per conversation**; freely usable after acceptance per per-Q decision test.

## Out of scope (queued separate)

- **gdrive CLI Option A** — install attempted, winget package not present; pivoted to Option B which works w/ existing Drive Desktop. Option A remains a documented fallback if Drive Desktop ever uninstalled.
- **PostToolUse hook for auto-upload** — Option B path eliminates need for this hook. Hook idea preserved in `20260520_2245_pm-sprint-start-mock-render-bake_upload-options.html` for future reference if MCP cost becomes a bottleneck for non-Drive-Desktop scenarios.
- **gdrive CLI + hook combo** — same as above; not implemented, design captured.
- **CLAUDE.md / workflow.md cross-references** — small adds to link `visuals-lifecycle.md` from those docs; defer until next workflow.md edit.
- **ADR for render-companion architecture** — defer until pattern proves out across 2-3 sprints.

## Drift flags surfaced

- `docs/workflow.md` — should reference `visuals-lifecycle.md` in doc catalog. Small add. Defer.
- `CLAUDE.md` (Design section) — should link `visuals-lifecycle.md`. Small add. Defer.
- `docs/decisions/` — render-companion architecture not yet ADR-ified. Defer until pattern proves out.

## Suggested startup prompt for new chat

> Resume conversation pm-sprint-start-mock-render-bake via `/pm-conversation-resume pm-sprint-start-mock-render-bake`. Read `docs/visuals-lifecycle.md` and `.claude/skills/pm-render-companion/SKILL.md` for canonical context. The visuals lifecycle pattern + render-companion skill are now load-bearing for any PM skill workflow. Next likely action: exercise the pattern at next `/pm-sprint-start` (M1-S7 Goals) and validate end-to-end on a real sprint.
