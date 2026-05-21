# Visuals Lifecycle — Rendering, Staging, Promotion, Sync

How HTML visuals (decision aids, mocks, diagrams, supporting renders) flow from generation → staging → permanent archive → mobile-viewable cloud copy.

**Writers:** `/pm-render-companion` (skill TBD — renders + writes to staging); `/pm-conversation-wrap`, `/pm-sprint-wrap`, `/pm-decision-explore`, `/pm-user-story-explore` (promotion targets at their respective lifecycle moments). Direct edits to this doc are fine — it's a workflow reference, not a per-entry log.

---

## Folder map

```
docs/
├── design/
│   ├── handoff-drafts/          ← STAGING. All renders land here. Flat. Sortable by datetime prefix.
│   └── project/                  ← Promoted UI mocks (canonical for sprint impl).
├── visuals/                      ← Promoted permanent archive.
│   ├── decisions/                ← ADR-backing visuals.
│   └── user-stories/             ← Story-backing visuals.
└── sessions/
    └── conversation-{slug}/
        └── visuals/              ← Convo-scoped keepers (no UI / ADR / story home).
```

GDrive mirror (mobile/web viewer): `Claude/TilesApp/handoff-drafts/` (folder ID `1dTDJV5LsT3bWBzWCz4okQsVp_VkLy04g`). Mirrors only the staging folder, not the permanent archive.

---

## File naming convention

All renders: `{YYYYMMDD_HHMM}_{convo_slug}_{doc_slug}.html`

- `YYYYMMDD_HHMM` — sortable, supports temporal lookup in flat folder.
- `convo_slug` — matches active conversation slug (e.g. `pm-sprint-start-mock-render-bake`).
- `doc_slug` — short topic name (e.g. `decision-aid`, `skill-vs-agent`, `goals-breakdown-mock`).

Example: `20260520_2134_pm-sprint-start-mock-render-bake_decision-aid.html`.

Promotion preserves the slug; may add a category prefix:
- UI canonical → `{slug}.html` (datetime dropped)
- ADR-backing → `{adr-num}-{slug}.html`
- Story-backing → `{story-id}-{slug}.html`
- Convo keeper → original filename retained

---

## Promotion lifecycle (5-state)

A render starts in `docs/design/handoff-drafts/`. At a promotion event (conversation wrap, sprint wrap, ADR acceptance, story acceptance), each staging file gets one of:

| State | Target | Triggered by |
|---|---|---|
| Promote to UI | `docs/design/project/{slug}.html` | `/pm-sprint-wrap` when impl lands |
| Promote to ADR | `docs/visuals/decisions/{adr-num}-{slug}.html` | `/pm-decision-explore` on accept; `/pm-conversation-wrap` triage |
| Promote to story | `docs/visuals/user-stories/{story-id}-{slug}.html` | `/pm-user-story-explore` on accept; `/pm-conversation-wrap` triage |
| Save as convo keeper | `docs/sessions/conversation-{slug}/visuals/` | `/pm-conversation-wrap` triage |
| Delete | (gone) | `/pm-conversation-wrap` default for orphans |

Wrap skills present staging files matching the closing scope and prompt user per-file. Default at wrap = delete unless user marks keep.

GDrive copies in `Claude/TilesApp/handoff-drafts/` are independent — wrap can prompt for parallel cleanup, or leave for periodic manual purge.

---

## Render protocol (scale-based dispatch)

Per locked architecture (see `docs/sessions/conversation-pm-sprint-start-mock-render-bake/`), the render skill branches at runtime by doc size:

| Doc size | Approach | Wall (observed) |
|---|---|---|
| <200 lines | Main thread inline | ~10-20s |
| 200-600 lines | 1 sonnet subagent dispatched by skill | ~100-170s |
| 600+ lines / multi-section | Main writes shared frame w/ `<!-- SECTION_N -->` markers; N parallel sonnet subagents; concat by slot replacement | ≈ slowest section + concat |

**Acceptance gate (locked):** per-mock confirm for N-section renders — early redirects propagate forward, saving rework on later sections.

**Hidden cost:** uploading via MCP burns ~60-90s of model output-token regen (main thread retypes full HTML in `create_file` args). Drive Desktop sync (Option B from upload-options decision) skips this entirely — write straight to `G:\My Drive\Claude\TilesApp\handoff-drafts\` (or hook-copy from repo dir), and the file appears in cloud in ~30s w/ zero model tokens.

---

## GDrive mobile viewer

OAuth: `claude.ai Google Drive` MCP connector via `/mcp`. Does not carry from Claude desktop app.

Upload (when using MCP — high-cost path):

```
mcp__claude_ai_Google_Drive__create_file({
  title: "{datetime}_{convo_slug}_{doc_slug}.html",
  contentMimeType: "text/html",
  parentId: "1dTDJV5LsT3bWBzWCz4okQsVp_VkLy04g",
  disableConversionToGoogleType: true,
  textContent: "<!DOCTYPE html>..."
})
```

Returns `{id, ...}`. View URL: `https://drive.google.com/file/d/{id}/view`.

Direct write path (when Drive Desktop installed — preferred): `G:\My Drive\Claude\TilesApp\handoff-drafts\{filename}.html` via the standard `Write` tool. Drive Desktop handles sync.

Caveats:
- HTML renders inline when opened via direct link on mobile/web (confirmed 2026-05-20).
- User selects Google account on first phone-side open per session — known UX wart.
- Owner-only perms; no link-share set.

---

## Why this exists

- Lifecycle clarity: staging vs permanent prevents `handoff-drafts/` from becoming a forever junk drawer.
- Promotion is intentional: visuals that survive wrap have a documented owner (UI / ADR / story / convo).
- GDrive mirror is for in-flight phone/desktop viewing; repo is canonical archive.
- Scale-based render dispatch keeps small docs cheap and large docs parallelized.

Related:
- `~/.claude/.../memory/feedback_render_html_mocks_before_ui_impl.md` — when to render (parent rule).
- `~/.claude/.../memory/reference_gdrive_mobile_viewer.md` — short-form GDrive pointer.
- Conversation `pm-sprint-start-mock-render-bake` — full backstory and decision archive.
