---
description: Render HTML decision aids, mocks, and diagrams to support PM workflows. Triggered by other PM skills (sprint-start, decision-explore, brainstorm-explore, user-story-explore) when a question would be easier to understand visually than in text. Handles scale-based dispatch, consent gate, file naming, and dual-write to repo + Drive Desktop sync path.
---

# /pm-render-companion

Service skill called by other PM skills to render HTML visuals when a question is easier to understand by seeing than by reading.

## Why this skill exists

PM workflows surface questions that text doesn't render well: side-by-side option comparisons, data-flow diagrams, scale-based dispatch trees, multi-screen mock comparisons, tradeoff matrices. Asking the user to absorb a wall of text for these is high-friction; a 60-second HTML render lets the user see the question and answer it faster.

Centralizing render protocol in one skill keeps decision-tree logic visible in one .md, enforces filename + folder conventions across callers, and means improvements to the render pattern propagate to every caller at once.

## When to fire

This skill is **called by** other skills. Direct user invocation (`/pm-render-companion`) is supported but rare; the typical entry is another skill deciding it needs a visual.

Callers include:
- `/pm-sprint-start` — Step 3 plan sketch surfaces a UI surface w/o existing design artifact, OR plan-spawned decision is between visual options.
- `/pm-decision-explore` — decision spans visual states (layout A vs B, data flow X vs Y).
- `/pm-brainstorm-explore` — concept being explored has visual surface area.
- `/pm-user-story-explore` — story describes a screen or UI flow that benefits from visual anchor.

Each caller decides WHEN to fire based on its own context. This skill only knows HOW.

## Hard constraints

- **Never render without consent.** The consent gate (Step 0) runs once per caller invocation. If the user declines, the caller proceeds text-only.
- **Never block the calling skill on render failure.** If render fails or user declines, the caller continues w/o the visual.
- **Never write outside `docs/design/handoff-drafts/`** for staging. Promotion to other folders happens at wrap skills, not here.
- **Never skip the per-mock confirm gate** for N-section parallel renders unless user explicitly says "render all, review at end."
- **Never modify migrations** (project Critical Rule #5 — orthogonal but worth restating).

## Inputs

- **Caller context** — what's being rendered, why, which conversation slug.
- **Doc topic** — short slug for filename.
- **Optional scale hint** — if caller knows doc will be large/small. If absent, skill estimates from briefing complexity.

## The flow

### Step 0 — Consent gate (own message)

First fire of the skill in this conversation, output exactly one message:

> "Some of what we're working through might be easier to understand visually. I can render HTML decision aids / diagrams / mockups as we go. Each render takes ~10s (small) to ~3min (large multi-section), persists to `docs/design/handoff-drafts/` + Drive Desktop sync for phone viewing, and is purgeable at wrap. Want me to use it when it would help? (Per-question — I'll still default to text when text fits.)"

No other content. Wait for response.

If user declines: record decline in active conversation doc's `## State`. Don't re-prompt this session. Caller proceeds text-only.

If user accepts: proceed to Step 1. Don't re-prompt on subsequent fires this session.

If skill is fired again after a previous decline: respect the decline silently. Don't re-prompt unless user explicitly invites visuals again.

### Step 1 — Per-Q decision test

Even after consent, decide per-fire whether THIS question is visual. Test:

> Would the user understand this better by SEEING than by READING?

**Visual:** layout comparisons, data flow diagrams, side-by-side option mockups, scale-based trees, multi-step process flows, visual hierarchy / spacing questions.

**Text:** conceptual definitions, A/B/C choices on values/priorities, tradeoff lists where prose conveys nuance better, anything where the answer is words not a visual preference.

If text fits: skip render, return control to caller w/ no visual.

If visual fits: continue.

### Step 2 — Scope + scale assessment

Estimate doc size from caller's content:
- **Small (<200 lines)** — 1-2 sections, 1 diagram or 1 table. Main thread renders inline.
- **Medium (200-600 lines)** — 3-5 sections, mix of cards + tables + 1-2 diagrams. Dispatch 1 sonnet subagent.
- **Large (600+ lines)** — 5+ sections, multiple diagrams, multi-state UI mocks. Main writes shared frame w/ slot markers; N parallel sonnet subagents fill slots.

### Step 3a — Inline render (small)

Main thread writes HTML directly to:
```
docs/design/handoff-drafts/{YYYYMMDD_HHMM}_{convo_slug}_{doc_slug}.html
G:\My Drive\Claude\TilesApp\handoff-drafts\{same-filename}.html
```

Use shared style tokens (see `docs/visuals-lifecycle.md`). Wall: ~10-20s.

### Step 3b — Single-subagent render (medium)

Dispatch one sonnet subagent w/ the briefing template (see below). Subagent uses `Write` tool to land file at staging path. If Drive Desktop path is reachable, subagent ALSO writes to `G:\My Drive\Claude\TilesApp\handoff-drafts\` (or main thread copies after). Wall: ~100-170s.

### Step 3c — Multi-section parallel render (large)

1. Main thread writes a shared frame to staging path: HTML skeleton w/ CSS tokens, header, `<!-- SECTION_1 -->` `<!-- SECTION_2 -->` ... slot markers in body.
2. **Anchor-first:** dispatch ONE sonnet subagent to fill SECTION_1 only. Main confirms style w/ user.
3. **Then parallel:** dispatch N-1 sonnet subagents in same message (parallel tool calls) for SECTION_2 through SECTION_N. Each subagent returns only its section content.
4. Main thread concats by slot replacement → finalized file at staging path.
5. Copy to Drive Desktop path.

Anchor-first kills style drift before parallel dispatch locks bad style into N-1 sections.

### Step 4 — Acceptance gate (per-mock confirm)

For Step 3c (multi-section), present each section to user as it lands:

> "Section N done — keep / tweak / re-render?"

If "tweak": ask what changes; updated brief propagates to still-running OR queued sections.

If "re-render": re-dispatch that section's subagent w/ refined brief.

If "keep": advance to next section.

Sections completing out of order queue for confirm in dispatch order (predictable user UX), not arrival order.

Escape hatch: user can say "render all, review at end" → switches to batch.

For Step 3a/3b (single-render): single confirm at end ("Render done — keep / tweak / re-render?").

### Step 5 — Return control

Skill returns to caller:
- Local file path
- Drive Desktop sync path (if synced — typically file is in cloud within 30s)
- User's accept/redirect verdict on the render

Caller decides what to do w/ the visual context.

## Render type: verification report

A named render type for "here's what I built / tested, and here's the proof." Distinct from decision aids and mocks: those answer a question *before* work, this reports *after* it. Skeleton lives at `templates/report-card.html` — copy it, fill the `{{SLOTS}}`, strip the blocks the tier doesn't use.

**Audience is a busy PM.** Write at the altitude of principles and outcomes, not implementation. "Chose the reusable component over a one-off because three other sheets need it" — not "swapped `nativeAndroidSetting` 123 to abc." If a sentence only makes sense to someone holding the code, cut it.

### Two tiers

| | Quick | Full |
|---|---|---|
| Cards | usually 1 | 1 per test / surface |
| The ask | 1 line | 1 line |
| Dials | 4, level only | 4, level + one-line why |
| Criteria block | omitted | required, **written before the run** |
| Result | 1-2 sentences | 1-2 sentences |
| Principles block | only if a real tension existed | required when a tradeoff was made |
| Evidence | 1 screenshot | before/after per card |
| Not-reached cards | omitted | required |
| Render path | inline, ~15s, no subagent | inline or 1 subagent |

Same skeleton both tiers — Full's extra blocks are additive. A Quick report upgrades to Full by filling blocks in, never by rewriting. Keep the tier label in the page-header eyebrow.

### Which tier (don't deliberate — match the first row that fits)

| Signal | Tier |
|---|---|
| Compiles-and-obvious, reversible, single file, nothing to see | **none** — one line in chat |
| Needed a device / emulator / browser to believe it; ≤1 surface; no tradeoff worth recording | **Quick** |
| Touches multiple surfaces, OR made a tradeoff someone could reverse later, OR closes a sprint / ADR item | **Full** |

Quick tier exists to keep the floor low. If firing a report ever feels expensive enough to skip, the tier was wrong — drop to Quick rather than skipping.

### The four dials

Scored `S` / `M` / `L`, each with a one-line justification in Full.

- **Effort** — what it cost to build. Proxy for "was this worth it."
- **Reach** — how many layers / surfaces it touches. A storage change is high reach and invisible; a copy tweak is the reverse. Never merge this with Impact.
- **Impact** — does the user actually feel it.
- **Risk** — what bites later. Reversibility, schema commitment, blast radius on failure.

### Rules that keep reports honest

- **Criteria before the run.** Draft checks at plan time, fill results after. Criteria fitted to what you happened to observe produce reports that always pass and prove nothing. If a report is retroactive, say so in the footer.
- **Not-reached gets a card.** `class="card skipped"` + `pill.skip`. Five green cards read as full coverage; silence about untested surfaces is a false claim.
- **Partial is a verdict.** Use `pill.partial` when it works but a caveat is outstanding. Don't round up to Pass.
- **Principles cite the North Star.** Tension notes carry an `NS-n` chip. Over time these become the trail of where values were actually traded off — worth more than the test results.

### Naming

`{YYYYMMDD_HHMM}_{convo_slug}_report-{topic}.html` — dual-write to repo staging + Drive per the standard paths. Screenshots embed as base64 data URIs so the file is self-contained and survives being moved or shared.

## Briefing template (for subagent dispatches)

Every subagent dispatch from this skill includes these 5-7 sections in the prompt:

1. **Goal in one sentence** — what the visual answers.
2. **Output path** — absolute file path + filename per naming convention.
3. **Required sections** — numbered list of sections the doc must include.
4. **Style reference** — point to a prior render in `docs/design/handoff-drafts/` to copy token palette + visual language. Recent example: `20260520_2230_pm-sprint-start-mock-render-bake_acceptance-gate.html`.
5. **Content to embed** — verbatim text / matrix data / option bullets that should appear in the render.
6. **Frame constraints** (for Step 3c only) — which slot marker the subagent fills; do NOT touch surrounding markup.
7. **Return shape** — "absolute file path + line count" for single-file renders; "section content only, no wrapper" for slot fills.

End brief w/ "Speed is being measured. Read source file once, write target once. Don't add features beyond required sections. Don't ask clarifying Qs."

## Failure fallback

- **Subagent returns junk** (missing sections, wrong style, broken HTML) — retry ONCE w/ refined brief explicitly calling out the defect. If second attempt also fails, main thread renders inline (Step 3a style) using the same brief content. Never silently skip.
- **Subagent times out** (>5min) — assume hung, main thread renders inline.
- **Drive Desktop path unreachable** (`G:\` not present) — write to repo staging only, surface "Drive Desktop offline; file in repo only" to user. Don't fall back to MCP upload (~60-90s token regen cost) without user opt-in.
- **Repo staging dir missing** — create on first write. Don't fail.

## Iteration loop

Renders are one-shot per dispatch. If user wants v2 after reviewing:
- User says "redo X" / "v2 w/ Y changed" → skill re-fires Step 3a-c w/ refined brief, writes to `{original-filename}-v2.html` (suffix preserves audit trail).
- Multiple iterations: `-v2`, `-v3`, etc.
- Original file stays; user can compare versions.
- At wrap, user decides which versions to keep / promote / delete.

## Naming convention

Per `docs/visuals-lifecycle.md`:

`{YYYYMMDD_HHMM}_{convo_slug}_{doc_slug}.html`

- `YYYYMMDD_HHMM` — sortable timestamp
- `convo_slug` — active conversation slug (or `adhoc` if no convo open)
- `doc_slug` — short topic name (kebab-case)

Examples:
- `20260520_2134_pm-sprint-start-mock-render-bake_decision-aid.html`
- `20260521_0915_m1-s7-goals_goals-breakdown-mock.html`
- `20260521_0917_m1-s7-goals_goals-breakdown-mock-v2.html`

## When this skill should NOT fire

- User explicitly declined consent earlier this session.
- Question is conceptual, not visual (per Step 1 test).
- Caller's context is text-saturated (long quote, technical spec, list of names) — rendering it as HTML adds no comprehension.
- The same visual was rendered moments ago and the question hasn't changed — re-show the existing file, don't re-render.
- Inside a security-sensitive prompt (warning text, destructive op confirmation) — render is a distraction.
- User is mid-implementation and the visual would interrupt flow without aiding the next code change.

## Related docs

- `docs/visuals-lifecycle.md` — folder map, promotion targets, GDrive sync, lifecycle.
- `~/.claude/.../memory/feedback_render_html_mocks_before_ui_impl.md` — parent rule on when to render.
- `~/.claude/.../memory/reference_gdrive_mobile_viewer.md` — short-form pointer for GDrive folder + Drive Desktop path.
