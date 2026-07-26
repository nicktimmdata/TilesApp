# Conversation: pm-sprint-start-mock-render-bake

Started: 2026-05-20
Last resumed: 2026-05-20

> **Writers:** `/pm-conversation-start` (scaffold) · `/pm-conversation-resume` (Last resumed line) · `/pm-conversation-wrap` (writes companion `handoff.md`) · `/pm-hold-this` (`## Held` buffer). The five sections below mutate naturally during a thread — direct edits to `## State` / `## Parked` / `## Drafts` / `## Working artifact` are expected as the conversation evolves.

---

## State

Side-quest to rework `/pm-sprint-start` skill to bake in HTML-mock rendering at Step 3 / Step 3.5 — for any planned UI surface lacking an existing design artifact, dispatch a sonnet subagent to render a mock at `docs/design/handoff-drafts/<slug>.html` BEFORE plan locks. User confirmed this pattern after the landing-current.html test render on 2026-05-20 ("literally perfect" quality bar).

**Status:** SHIPPED 2026-05-21 in `5565e55` (605 insertions / 9 files) — corrected 2026-07-26 at permanent wrap; this line read "not started" for 66 days after the work landed. See `handoff.md` audit block.

**Original status at open:** not started. Conversation doc opened reactively during M1-S7 sprint-start so user can pick up the rework in a fresh chat. Main thread continues w/ S7 implementation using ad-hoc subagent dispatch until this rework lands.

**Trigger:** 2026-05-20 M1-S7 sprint-start. User asked to bake the pattern into the skill rather than re-explain it every sprint.

**Inputs available for pickup:**

- `~/.claude/projects/.../memory/feedback_render_html_mocks_before_ui_impl.md` — pattern + when-to-use rules (rule body, why, how-to-apply); first canonical statement of the rule.
- `docs/design/handoff-drafts/landing-current.html` — reference quality bar; the render that prompted this rule. User confirmed "literally perfect" on 2026-05-20.
- `.claude/skills/pm-sprint-start/SKILL.md` — current skill source. Step 3.5 "design map" is the natural insertion point; existing logic maps planned UI files to design artifacts, but doesn't currently produce mocks when an artifact is absent.
- 4 S7 mock files being produced in parallel via sonnet subagents on 2026-05-20 — they serve as additional reference examples once landed:
  - `docs/design/handoff-drafts/s7-itemdetail-goals.html` (Item Detail w/ Goals)
  - `docs/design/handoff-drafts/s7-goals-breakdown.html` (Goals Breakdown screen)
  - `docs/design/handoff-drafts/s7-goals-calendar.html` (Calendar look-back)
  - `docs/design/handoff-drafts/s7-goal-editor-sheet.html` (Goal Editor sheet)

**Open work for user pickup:**

1. **Insertion shape** — extend existing Step 3.5 "design map" sub-step, or insert a NEW Step 3.6 "Render missing mocks"? Tradeoff: extension keeps the design-map → render pipeline coherent; new sub-step is more explicit but adds a step boundary.
2. **Subagent dispatch pattern** — for N surfaces in scope, fire N sonnet subagents in parallel at once, or anchor-first (1 mock → user review → fire remaining 3 with refined spec)? Parallel is faster + matches user's "for now yes" intent; anchor-first saves rework cost on style/layout drift.
3. **Acceptance gate** — does user need to approve EACH mock before plan locks (per-mock confirm), or batch-approve at end of Step 3.5? Per-mock = slower but lets early redirects propagate to later mocks; batch = faster but loses early-redirect benefit.
4. **Failure fallback** — when an ad-hoc subagent fails or produces unusable output, retry w/ refined brief, fall back to main-thread render, or skip + proceed w/ plan-only? Affects skill protocol robustness.
5. **Briefing template** — what shape of subagent prompt produces consistent output? The 4 S7 mocks from this session can inform: identify recurring brief sections (files to read, phone frame spec, style rules, return format) and codify as a template the skill builds programmatically from plan inputs.
6. **Iteration loop** — after first-round mocks return, does the skill support a refinement pass (user marks up file, requests changes, second subagent dispatch), or is mock production one-shot? Affects whether the bake-in keeps mocks in dialog or treats them as fire-and-forget design artifacts.

**Not in scope (queued separately):**

- Generalizing the pattern beyond sprint-start (e.g., mid-impl mock requests during a sprint) — handled by the user-pref memory rule alone, no skill change needed.
- Changing the `docs/design/handoff-drafts/` directory or naming convention.
- Auto-screenshot / browser-render of the HTML mocks for visual diff — explicitly not part of this rework (memory rule says "don't render in browser or screenshot").

---

## Parked

_(none)_

---

## Drafts

_(none)_

---

## Working artifact

_(none)_

---

## Held

_(none)_
