// Notes landing — variants, states, scope/override surfaces.
//
// Notes is a first-class behavior now (`note`). Each note has explicit
// visibility (global | local), an optional parent list, and a labels[]
// array. A label may carry `forceGlobal: true` to bypass local scoping
// (the "tag override" — Critical is the canonical example).
//
// Reuses TilesApp chrome (AndroidDevice + HeaderIcon + LabelChip).

const { useState: useStateNT } = React;

// Register `note` as a 7th behavior in the canonical maps.
// Shares slate hue with checklist for now — both read as neutral/passive.
// (Open Q on the canvas: introduce a dedicated graphite hue?)
BEHAVIOR_HUE.note = 'slate';
BEHAVIOR_META.note = { label: 'Note', glyph: '✎' };

// ─── Shared header ───────────────────────────────────────────

function NotesHeader({ T, count, density }) {
  return (
    <div style={{ padding: '12px 8px 10px', display: 'flex', alignItems: 'center', gap: 4,
      borderBottom: `1px solid ${T.border}`, background: T.surface }}>
      <HeaderIcon T={T} glyph="☰" />
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8, paddingLeft: 4 }}>
        <div style={{ width: 8, height: 8, borderRadius: 4, background: T.slate }} />
        <div style={{ ...TYPE.h2, fontFamily: FONT, color: T.fg }}>Notes</div>
        <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgFaint, fontSize: 12 }}>
          {count}
        </span>
      </div>
      <HeaderIcon T={T} glyph={density === 'grid' ? '☷' : '▦'} />
      <HeaderIcon T={T} glyph="⌕" />
      <HeaderIcon T={T} glyph="⋯" />
    </div>
  );
}

// Filter strip — now includes the "Within:" scope chip at the start.
function NotesFilterStrip({ T, sort = 'Updated', scope = 'Global', scopeCount, active = [], showOverrideHint }) {
  return (
    <div style={{ padding: '10px 12px', background: T.bg,
      borderBottom: `1px solid ${T.divider}`,
      display: 'flex', alignItems: 'center', gap: 8, overflowX: 'auto' }}>
      <span style={{
        ...TYPE.caption, fontFamily: FONT, color: T.fg, fontSize: 12,
        padding: '4px 10px', borderRadius: R.pill,
        border: `1px solid ${T.borderStrong}`, background: T.surface,
        display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0,
      }}>
        <span style={{ color: T.fgSubtle, fontSize: 11 }}>Within</span>
        <strong style={{ fontWeight: 600 }}>{scope}</strong>
        {scopeCount != null && (
          <span style={{ ...TYPE.caption, fontFamily: MONO, color: T.fgFaint, fontSize: 11 }}>
            {scopeCount}
          </span>
        )}
        <span style={{ color: T.fgFaint, fontSize: 11 }}>⌄</span>
      </span>
      <span style={{
        ...TYPE.caption, fontFamily: FONT, color: T.fgMuted, fontSize: 12,
        padding: '4px 10px', borderRadius: R.pill,
        border: `1px solid ${T.border}`, background: T.surface,
        display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0,
      }}>
        <span style={{ color: T.fgFaint }}>⇅</span> {sort}
      </span>
      {['Health', 'Work', 'Family'].map(c => {
        const isActive = active.includes(c);
        const hex = c === 'Health' ? '#c14b56' :
                    c === 'Work'   ? '#4a8fc7' :
                    c === 'Family' ? '#c87090' : null;
        return (
          <span key={c} style={{
            ...TYPE.caption, fontFamily: FONT, fontSize: 12,
            padding: '4px 10px', borderRadius: R.pill,
            background: isActive ? (hex + '20') : 'transparent',
            color: isActive ? hex : T.fgSubtle,
            border: `1px solid ${isActive ? hex + '44' : T.border}`,
            flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: 5,
          }}>
            <span style={{ width: 6, height: 6, borderRadius: 3, background: hex }} />
            {c}
          </span>
        );
      })}
      {showOverrideHint && (
        <span style={{
          ...TYPE.caption, fontFamily: FONT, fontSize: 11,
          color: T.amber, padding: '4px 8px', flexShrink: 0,
          display: 'inline-flex', alignItems: 'center', gap: 4,
        }}>⚐ overrides on</span>
      )}
    </div>
  );
}

function NotesFab({ T }) {
  return (
    <div style={{ position: 'absolute', right: 16, bottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
      <div style={{
        background: T.slate, color: '#fff', borderRadius: R.pill,
        padding: '12px 18px', boxShadow: SHADOW.md,
        ...TYPE.body, fontFamily: FONT, fontSize: 14, fontWeight: 600,
        display: 'flex', alignItems: 'center', gap: 8,
      }}>
        <span style={{ fontSize: 18, lineHeight: 1 }}>＋</span>
        New note
      </div>
    </div>
  );
}

// ─── Note primitives ────────────────────────────────────────

function StickyCard({ T, note, mini, showScope = true }) {
  const label = primaryLabel(note);
  const hex   = label ? LABEL_BY_ID[label.color]?.hex : null;
  const bg    = hex ? hex + (mini ? '12' : '14') : T.surface;
  const br    = hex ? hex + '33' : T.border;
  const previewLines = mini ? 3 : 6;
  const overridden = note.visibility === 'local' && (note.labels || []).some(l => l.forceGlobal);
  const parent = note.parent ? NOTE_PARENTS.find(p => p.id === note.parent) : null;

  return (
    <div style={{
      background: bg, borderRadius: R.md,
      border: `1px solid ${br}`,
      padding: mini ? 10 : 12, marginBottom: 8,
      breakInside: 'avoid', position: 'relative',
    }}>
      {/* override flag (top-right) */}
      {overridden && (
        <span title="Shown via tag override" style={{
          position: 'absolute', top: 8, right: 10,
          ...TYPE.caption, fontFamily: MONO, fontSize: 10, color: T.amber,
        }}>⚐</span>
      )}

      {label && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 6 }}>
          <span style={{ width: 6, height: 6, borderRadius: 3, background: hex }} />
          <span style={{ ...TYPE.micro, fontFamily: FONT, color: hex,
            fontSize: 10.5, letterSpacing: 0.4 }}>{label.name.toUpperCase()}</span>
          {note.labels && note.labels.length > 1 && (
            <span style={{ ...TYPE.caption, fontFamily: MONO, color: T.fgFaint, fontSize: 10 }}>
              +{note.labels.length - 1}
            </span>
          )}
        </div>
      )}
      <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg,
        fontSize: mini ? 13.5 : 14, fontWeight: 600, lineHeight: 1.25 }}>
        {note.name}
      </div>
      {note.sub && (
        <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
          fontSize: 11.5, marginTop: 2 }}>{note.sub}</div>
      )}
      <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgMuted,
        fontSize: 12, marginTop: 7, lineHeight: 1.4,
        display: '-webkit-box', WebkitLineClamp: previewLines, WebkitBoxOrient: 'vertical',
        overflow: 'hidden', whiteSpace: 'pre-wrap' }}>
        {note.body}
      </div>

      <div style={{ marginTop: 8, display: 'flex', alignItems: 'center',
        gap: 6, ...TYPE.caption, fontFamily: MONO, fontSize: 10.5,
        color: T.fgFaint, flexWrap: 'wrap' }}>
        <span>{note.updated}</span>
        {note.attachments > 0 && <><span>·</span><span>◰ {note.attachments}</span></>}
        {note.people > 0 && <><span>·</span><span>◎ {note.people}</span></>}
        {note.pinned && <span style={{ marginLeft: 'auto', color: T.amber, fontSize: 12 }}>◆</span>}
      </div>

      {/* scope footer */}
      {showScope && parent && (
        <div style={{ marginTop: 6, paddingTop: 6, borderTop: `1px dashed ${br}`,
          ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 11,
          display: 'flex', alignItems: 'center', gap: 4 }}>
          <span style={{ color: T.fgFaint }}>in</span>
          <span style={{ color: T.indigo, fontWeight: 500 }}>{parent.name}</span>
          {note.visibility === 'local' && !overridden &&
            <span style={{ marginLeft: 'auto', color: T.fgFaint }}>· list-only</span>}
        </div>
      )}
    </div>
  );
}

function NoteRow({ T, note, last }) {
  const label = primaryLabel(note);
  const hex = label ? LABEL_BY_ID[label.color]?.hex : T.fgFaint;
  const overridden = note.visibility === 'local' && (note.labels || []).some(l => l.forceGlobal);
  const parent = note.parent ? NOTE_PARENTS.find(p => p.id === note.parent) : null;
  return (
    <div style={{ display: 'flex', gap: 12, padding: '12px 14px',
      borderBottom: last ? 'none' : `1px solid ${T.divider}`,
      alignItems: 'flex-start', position: 'relative' }}>
      <div style={{ width: 3, alignSelf: 'stretch', background: hex,
        borderRadius: 2, marginTop: 2 }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg,
            fontSize: 14, fontWeight: 600, flex: 1, minWidth: 0,
            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {note.name}
          </div>
          {overridden && (
            <span style={{ ...TYPE.caption, fontFamily: MONO, color: T.amber, fontSize: 11 }}>⚐</span>
          )}
          <span style={{ ...TYPE.caption, fontFamily: MONO, color: T.fgFaint, fontSize: 11 }}>
            {note.updated}
          </span>
        </div>
        <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
          fontSize: 12.5, marginTop: 2, lineHeight: 1.4,
          display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
          overflow: 'hidden', whiteSpace: 'pre-wrap' }}>
          {note.body}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
          {label && <LabelChip T={T} label={label} muted />}
          {parent && (
            <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
              fontSize: 11, display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              <span style={{ color: T.fgFaint }}>in</span>
              <span style={{ color: T.indigo, fontWeight: 500 }}>{parent.name}</span>
            </span>
          )}
          {note.attachments > 0 && (
            <span style={{ ...TYPE.caption, fontFamily: MONO, color: T.fgFaint, fontSize: 11 }}>
              ◰ {note.attachments}
            </span>
          )}
          {note.people > 0 && (
            <span style={{ ...TYPE.caption, fontFamily: MONO, color: T.fgFaint, fontSize: 11 }}>
              ◎ {note.people}
            </span>
          )}
          {note.pinned && (
            <span style={{ marginLeft: 'auto', color: T.amber, fontSize: 12 }}>◆</span>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Pinned carousel card (horizontal scroll variant) ──────────
// Fixed-width sibling to StickyCard, tuned for horizontal layout:
// ~200px wide, label-tinted background, 3-line body preview, ◆ in top-right.

function PinnedNoteCard({ T, note }) {
  const label = primaryLabel(note);
  const hex   = label ? LABEL_BY_ID[label.color]?.hex : null;
  const bg    = hex ? hex + '14' : T.surface;
  const br    = hex ? hex + '33' : T.border;
  const parent = note.parent ? NOTE_PARENTS.find(p => p.id === note.parent) : null;
  return (
    <div style={{
      flex: '0 0 200px', width: 200, minHeight: 152,
      background: bg, borderRadius: R.md,
      border: `1px solid ${br}`,
      padding: 11, position: 'relative',
      display: 'flex', flexDirection: 'column',
    }}>
      <span style={{ position: 'absolute', top: 8, right: 10,
        color: T.amber, fontSize: 13, lineHeight: 1 }}>◆</span>

      {label && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 5 }}>
          <span style={{ width: 6, height: 6, borderRadius: 3, background: hex }} />
          <span style={{ ...TYPE.micro, fontFamily: FONT, color: hex,
            fontSize: 10, letterSpacing: 0.4 }}>{label.name.toUpperCase()}</span>
        </div>
      )}
      <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg,
        fontSize: 13.5, fontWeight: 600, lineHeight: 1.25, paddingRight: 14 }}>
        {note.name}
      </div>
      <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgMuted,
        fontSize: 11.5, marginTop: 6, lineHeight: 1.4, flex: 1,
        display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical',
        overflow: 'hidden', whiteSpace: 'pre-wrap' }}>
        {note.body}
      </div>
      <div style={{ marginTop: 8, display: 'flex', alignItems: 'center',
        gap: 5, ...TYPE.caption, fontFamily: MONO, fontSize: 10,
        color: T.fgFaint }}>
        <span>{note.updated}</span>
        {note.attachments > 0 && <><span>·</span><span>◰ {note.attachments}</span></>}
        {parent && (
          <span style={{ marginLeft: 'auto', color: T.indigo,
            fontFamily: FONT, fontSize: 10.5, fontWeight: 500,
            overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
            maxWidth: 80 }}>
            in {parent.name}
          </span>
        )}
      </div>
    </div>
  );
}

// "+ Pin" terminal card — affordance to pin a new one from here.
function PinnedAddCard({ T }) {
  return (
    <div style={{
      flex: '0 0 92px', width: 92, minHeight: 152,
      border: `1.5px dashed ${T.borderStrong}`,
      borderRadius: R.md, background: 'transparent',
      display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
      gap: 6, color: T.fgFaint,
    }}>
      <span style={{ fontSize: 18, lineHeight: 1, color: T.amber }}>◆</span>
      <span style={{ ...TYPE.caption, fontFamily: FONT, fontSize: 10.5,
        textAlign: 'center', lineHeight: 1.3, padding: '0 6px' }}>
        Pin from<br/>any note
      </span>
    </div>
  );
}

// ─── Variant · Pinned carousel + recency list (the M1 pick) ─────

function NotesPinList({ T }) {
  const visible = GLOBAL_NOTES;
  const pinned  = visible.filter(n => n.pinned);
  const rest    = visible.filter(n => !n.pinned);

  return (
    <AppShell T={T} fab={false} tabs={false}>
      <NotesHeader T={T} count={visible.length} density="list" />
      <NotesFilterStrip T={T} sort="Updated" scope="Global" scopeCount={GLOBAL_COUNT} />

      <div style={{ overflow: 'auto', height: 'calc(100% - 97px)', padding: '0 0 80px' }}>

        {/* ── Pinned carousel ─────────────────────────────────── */}
        <div style={{ padding: '12px 0 4px' }}>
          <div style={{ display: 'flex', alignItems: 'baseline',
            padding: '0 14px', marginBottom: 8 }}>
            <span style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
              letterSpacing: 0.6, textTransform: 'uppercase', fontSize: 10.5 }}>
              <span style={{ color: T.amber, marginRight: 5 }}>◆</span>Pinned
            </span>
            <span style={{ ...TYPE.caption, fontFamily: MONO, color: T.fgFaint,
              fontSize: 11, marginLeft: 6 }}>{pinned.length}</span>
            <span style={{ flex: 1 }} />
            <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgFaint,
              fontSize: 11 }}>swipe →</span>
          </div>

          <div style={{ position: 'relative' }}>
            <div style={{
              display: 'flex', gap: 8, overflowX: 'auto',
              padding: '2px 14px 8px',
              scrollSnapType: 'x mandatory',
              WebkitOverflowScrolling: 'touch',
            }}>
              {pinned.map(n => (
                <div key={n.id} style={{ scrollSnapAlign: 'start', display: 'flex' }}>
                  <PinnedNoteCard T={T} note={n} />
                </div>
              ))}
              <div style={{ scrollSnapAlign: 'start', display: 'flex' }}>
                <PinnedAddCard T={T} />
              </div>
            </div>
            {/* right-edge fade — hints "more →" */}
            <div style={{ position: 'absolute', top: 0, right: 0, width: 24, height: '100%',
              background: `linear-gradient(to right, transparent, ${T.bg})`,
              pointerEvents: 'none' }} />
          </div>

          {pinned.length === 0 && (
            <div style={{ margin: '4px 14px 12px', padding: '14px 14px',
              border: `1px dashed ${T.border}`, borderRadius: R.md,
              ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12 }}>
              Long-press any note's <span style={{ color: T.amber }}>◆</span> to pin it here.
            </div>
          )}
        </div>

        {/* ── All notes, dense (NotesListLanding row vocab) ───── */}
        <SectionLabel T={T} indent top>All notes</SectionLabel>
        <div style={{ background: T.surface,
          borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}` }}>
          {rest.map((n, i) => <NoteRow key={n.id} T={T} note={n} last={i === rest.length - 1} />)}
        </div>
      </div>

      <NotesFab T={T} />
    </AppShell>
  );
}

// ─── Variant A · Keep-style masonry ─────────────────────────────

function NotesGridLanding({ T }) {
  const visible = GLOBAL_NOTES;
  const pinned = visible.filter(n => n.pinned);
  const recent = visible.filter(n => !n.pinned);
  return (
    <AppShell T={T} fab={false} tabs={false}>
      <NotesHeader T={T} count={visible.length} density="grid" />
      <NotesFilterStrip T={T} sort="Updated" scope="Global" scopeCount={GLOBAL_COUNT} />
      <div style={{ overflow: 'auto', height: 'calc(100% - 97px)', padding: '12px 12px 80px' }}>
        <SectionLabel T={T}>Pinned</SectionLabel>
        <div style={{ columnCount: 2, columnGap: 8 }}>
          {pinned.map(n => <StickyCard key={n.id} T={T} note={n} />)}
        </div>
        <SectionLabel T={T} top>Recent</SectionLabel>
        <div style={{ columnCount: 2, columnGap: 8 }}>
          {recent.map(n => <StickyCard key={n.id} T={T} note={n} />)}
        </div>
      </div>
      <NotesFab T={T} />
    </AppShell>
  );
}

// ─── Variant B · dense list ─────────────────────────────────────

function NotesListLanding({ T }) {
  const visible = GLOBAL_NOTES;
  const pinned = visible.filter(n => n.pinned);
  const recent = visible.filter(n => !n.pinned);
  return (
    <AppShell T={T} fab={false} tabs={false}>
      <NotesHeader T={T} count={visible.length} density="list" />
      <NotesFilterStrip T={T} sort="Updated" scope="Global" scopeCount={GLOBAL_COUNT} />
      <div style={{ overflow: 'auto', height: 'calc(100% - 97px)', padding: '4px 0 80px' }}>
        <SectionLabel T={T} indent>Pinned</SectionLabel>
        <div style={{ background: T.surface, marginBottom: 14,
          borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}` }}>
          {pinned.map((n, i) => <NoteRow key={n.id} T={T} note={n} last={i === pinned.length - 1} />)}
        </div>
        <SectionLabel T={T} indent>Recent</SectionLabel>
        <div style={{ background: T.surface,
          borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}` }}>
          {recent.map((n, i) => <NoteRow key={n.id} T={T} note={n} last={i === recent.length - 1} />)}
        </div>
      </div>
      <NotesFab T={T} />
    </AppShell>
  );
}

// ─── Variant C · Grouped by label ───────────────────────────────

function NotesGroupedLanding({ T }) {
  const visible = GLOBAL_NOTES;
  const groups = [
    { id: 'health',  name: 'Health',      color: 'crimson' },
    { id: 'work',    name: 'Work',        color: 'sky'     },
    { id: 'family',  name: 'Family',      color: 'rose'    },
    { id: 'maint',   name: 'Maintenance', color: 'stone'   },
    { id: 'none',    name: 'Unlabeled',   color: null      },
  ];

  return (
    <AppShell T={T} fab={false} tabs={false}>
      <NotesHeader T={T} count={visible.length} density="grid" />
      <div style={{ padding: '10px 12px', background: T.bg,
        borderBottom: `1px solid ${T.divider}`,
        display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{
          ...TYPE.caption, fontFamily: FONT, color: T.fgMuted, fontSize: 12,
          padding: '4px 10px', borderRadius: R.pill,
          border: `1px solid ${T.border}`, background: T.surface,
          display: 'inline-flex', alignItems: 'center', gap: 6,
        }}>
          <span style={{ color: T.fgFaint }}>⊞</span> Group by label
        </span>
        <span style={{
          ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12,
          padding: '4px 10px', borderRadius: R.pill,
          border: `1px solid ${T.border}`, background: 'transparent',
        }}>Within · Global</span>
      </div>
      <div style={{ overflow: 'auto', height: 'calc(100% - 97px)', padding: '12px 12px 80px' }}>
        {groups.map(g => {
          const matches = visible.filter(n => {
            const lbl = primaryLabel(n);
            if (g.color === null) return !lbl;
            return lbl && lbl.color === g.color && lbl.name === g.name;
          });
          if (matches.length === 0) return null;
          const hex = g.color ? LABEL_BY_ID[g.color]?.hex : T.fgFaint;
          return (
            <div key={g.id} style={{ marginBottom: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8,
                padding: '0 2px' }}>
                <span style={{ width: 8, height: 8, borderRadius: 4, background: hex }} />
                <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fg,
                  fontSize: 14, fontWeight: 600 }}>{g.name}</span>
                <span style={{ ...TYPE.caption, fontFamily: MONO, color: T.fgFaint,
                  fontSize: 11, marginLeft: 4 }}>{matches.length}</span>
                <span style={{ flex: 1 }} />
                <span style={{ color: T.fgFaint, fontSize: 11 }}>⌄</span>
              </div>
              <div style={{ columnCount: 2, columnGap: 8 }}>
                {matches.map(n => <StickyCard key={n.id} T={T} note={n} mini showScope={false} />)}
              </div>
            </div>
          );
        })}
      </div>
      <NotesFab T={T} />
    </AppShell>
  );
}

// ─── Notes-by-tag view (with override expanded) ─────────────────

function NotesByTagLanding({ T, showOverrides = false }) {
  // visible = global + (optionally) tag-overridden locals
  const visible = showOverrides
    ? MOCK_NOTES.filter(n =>
        n.visibility === 'global' || (n.labels || []).some(l => l.forceGlobal))
    : MOCK_NOTES.filter(n => n.visibility === 'global');

  // group by tag, including Critical at top when overrides on
  const tagGroups = [
    { name: 'Critical',    color: 'crimson', forceGlobal: true },
    { name: 'Health',      color: 'crimson' },
    { name: 'Work',        color: 'sky'     },
    { name: 'Family',      color: 'rose'    },
    { name: 'Maintenance', color: 'stone'   },
    { name: 'Travel',      color: 'sky'     },
  ];
  return (
    <AppShell T={T} fab={false} tabs={false}>
      <NotesHeader T={T} count={visible.length} density="grid" />
      <NotesFilterStrip T={T} sort="Tag · A-Z" scope="Global" scopeCount={visible.length}
        showOverrideHint={showOverrides} />
      {/* hidden affordance: small toggle row */}
      <div style={{ padding: '8px 12px', background: showOverrides ? '#b8731a10' : T.bg,
        borderBottom: `1px solid ${T.divider}`,
        display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 11.5, flex: 1 }}>
          {showOverrides
            ? <>Include notes forced global by their tag override · <strong style={{ color: T.amber }}>{OVERRIDE_COUNT} added</strong></>
            : <>Tag overrides hidden · long-press a tag header to override</>}
        </span>
        <span style={{
          ...TYPE.caption, fontFamily: FONT, fontSize: 11.5,
          padding: '2px 10px', borderRadius: R.pill,
          background: showOverrides ? T.amber : T.surface,
          color: showOverrides ? '#fff' : T.fgSubtle,
          border: `1px solid ${showOverrides ? T.amber : T.borderStrong}`,
        }}>{showOverrides ? 'ON' : 'OFF'}</span>
      </div>
      <div style={{ overflow: 'auto', height: 'calc(100% - 137px)', padding: '12px 12px 80px' }}>
        {tagGroups.map(g => {
          const matches = visible.filter(n =>
            (n.labels || []).some(l => l.name === g.name));
          if (matches.length === 0) return null;
          const hex = LABEL_BY_ID[g.color]?.hex || T.fgSubtle;
          return (
            <div key={g.name} style={{ marginBottom: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8,
                padding: '0 2px' }}>
                <span style={{ width: 8, height: 8, borderRadius: 4, background: hex }} />
                <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fg,
                  fontSize: 14, fontWeight: 600 }}>{g.name}</span>
                <span style={{ ...TYPE.caption, fontFamily: MONO, color: T.fgFaint,
                  fontSize: 11, marginLeft: 4 }}>{matches.length}</span>
                {g.forceGlobal && (
                  <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.amber,
                    fontSize: 10.5, padding: '1px 6px', borderRadius: R.pill,
                    background: T.amber + '18', border: `1px solid ${T.amber}44`,
                    marginLeft: 4, letterSpacing: 0.3 }}>⚐ FORCE GLOBAL</span>
                )}
                <span style={{ flex: 1 }} />
                <span style={{ color: T.fgFaint, fontSize: 11 }}>⌄</span>
              </div>
              <div style={{ columnCount: 2, columnGap: 8 }}>
                {matches.map(n => <StickyCard key={n.id + g.name} T={T} note={n} mini />)}
              </div>
            </div>
          );
        })}
      </div>
      <NotesFab T={T} />
    </AppShell>
  );
}

// ─── Empty + active-filter states ───────────────────────────────

function NotesEmptyLanding({ T }) {
  return (
    <AppShell T={T} fab={false} tabs={false}>
      <NotesHeader T={T} count={0} density="grid" />
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center',
        justifyContent: 'center', textAlign: 'center', height: 'calc(100% - 49px)',
        padding: '0 32px 80px' }}>
        <div style={{
          width: 64, height: 64, borderRadius: R.lg,
          background: T.surface, color: T.fgSubtle,
          border: `1px dashed ${T.borderStrong}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 26, marginBottom: 18,
        }}>✎</div>
        <div style={{ ...TYPE.title, fontFamily: FONT, color: T.fg, fontSize: 20 }}>
          No notes yet
        </div>
        <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
          marginTop: 8, maxWidth: 280, lineHeight: 1.5 }}>
          Notes are a behavior — items with body, attachments, and optional people. New notes default to <strong>global</strong> when standalone, and to a list's default when created inside one.
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 22, flexWrap: 'wrap',
          justifyContent: 'center' }}>
          <span style={{
            padding: '8px 16px', borderRadius: R.pill,
            background: T.slate, color: '#fff',
            ...TYPE.body, fontFamily: FONT, fontWeight: 600, fontSize: 14,
          }}>＋ New note</span>
          <span style={{
            padding: '8px 16px', borderRadius: R.pill,
            background: 'transparent', color: T.fgSubtle,
            border: `1px solid ${T.borderStrong}`,
            ...TYPE.body, fontFamily: FONT, fontSize: 14,
          }}>↑ Paste & save</span>
        </div>
      </div>
    </AppShell>
  );
}

function NotesFilteredLanding({ T }) {
  const filtered = GLOBAL_NOTES.filter(n => (n.labels || []).some(l => l.color === 'crimson'));
  return (
    <AppShell T={T} fab={false} tabs={false}>
      <NotesHeader T={T} count={filtered.length} density="grid" />
      <NotesFilterStrip T={T} sort="Updated" scope="Global" scopeCount={GLOBAL_COUNT}
        active={['Health']} />
      <div style={{ padding: '8px 12px', background: '#c14b5610',
        borderBottom: `1px solid ${T.divider}`,
        display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ ...TYPE.caption, fontFamily: FONT, color: '#c14b56',
          fontSize: 12 }}>
          Filter · Label = <strong>Health</strong>
        </span>
        <span style={{ flex: 1 }} />
        <span style={{ ...TYPE.caption, fontFamily: FONT, color: '#c14b56',
          fontSize: 12, fontWeight: 600 }}>✕ Clear</span>
      </div>
      <div style={{ overflow: 'auto', height: 'calc(100% - 137px)', padding: '12px 12px 80px' }}>
        <div style={{ columnCount: 2, columnGap: 8 }}>
          {filtered.map(n => <StickyCard key={n.id} T={T} note={n} />)}
        </div>
        <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgFaint,
          fontSize: 12, marginTop: 16, textAlign: 'center', padding: '0 32px',
          lineHeight: 1.5 }}>
          Showing {filtered.length} of {GLOBAL_NOTES.length} global notes.<br/>
          Save this filter as a view from ⋯
        </div>
      </div>
      <NotesFab T={T} />
    </AppShell>
  );
}

// ─── "Within:" scope picker bottom sheet ────────────────────────

function NotesScopePicker({ T }) {
  return (
    <AppShell T={T} fab={false} tabs={false}>
      <div style={{ position: 'relative', height: '100%', overflow: 'hidden' }}>
        <div style={{ opacity: 0.3, pointerEvents: 'none' }}>
          <NotesGridLanding T={T} />
        </div>
        <div style={{ position: 'absolute', inset: 0, background: T.overlay }} />
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0,
          background: T.surface, borderTopLeftRadius: R.lg, borderTopRightRadius: R.lg,
          padding: '12px 16px 20px', boxShadow: SHADOW.lg,
          maxHeight: '82%', overflow: 'auto' }}>
          <div style={{ width: 36, height: 4, background: T.borderStrong,
            borderRadius: 2, margin: '0 auto 14px' }} />
          <div style={{ display: 'flex', alignItems: 'baseline', marginBottom: 4 }}>
            <div style={{ ...TYPE.title, fontFamily: FONT, color: T.fg, fontSize: 18, flex: 1 }}>
              Show notes within
            </div>
          </div>
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
            fontSize: 12.5, marginBottom: 8, lineHeight: 1.45 }}>
            Scope what's visible in this view. Notes default to global when standalone, and to the list's default when created inside one.
          </div>

          <ScopeRow T={T} name="All scopes" sub={`Standalone + every parent · ${ALL_COUNT}`} count={ALL_COUNT} />
          <ScopeRow T={T} name="Global" sub={`visibility=global + tag overrides · ${GLOBAL_COUNT}`}
            count={GLOBAL_COUNT} active />
          <ScopeRow T={T} name="Standalone only" sub={`no parent list · ${STANDALONE_COUNT}`} count={STANDALONE_COUNT} />

          <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
            letterSpacing: 0.6, padding: '14px 0 6px' }}>WITHIN A LIST</div>
          {NOTE_PARENTS.map(p => {
            const c = PARENT_COUNTS[p.id] || 0;
            if (c === 0) return null;
            return <ScopeRow key={p.id} T={T} name={p.name} sub={`list-only · default ${p.defaultVisibility}`}
              count={c} indigo />;
          })}

          <div style={{ marginTop: 14, ...TYPE.caption, fontFamily: FONT,
            color: T.fgSubtle, fontSize: 11.5, lineHeight: 1.5,
            background: T.bg, padding: 10, borderRadius: R.sm,
            border: `1px solid ${T.divider}` }}>
            Tip · the <span style={{ color: T.amber }}>⚐ override</span> marker
            on a note means it's <code>local</code> but a tag forces it global.
            Toggle tag overrides per-view from ⋯.
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function ScopeRow({ T, name, sub, count, active, indigo }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10,
      padding: '11px 4px', borderBottom: `1px solid ${T.divider}`,
      position: 'relative' }}>
      <div style={{ width: 18, height: 18, borderRadius: 9,
        border: `2px solid ${active ? T.slate : T.borderStrong}`,
        background: active ? T.slate : 'transparent', flexShrink: 0,
        display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        {active && <div style={{ width: 6, height: 6, borderRadius: 3, background: '#fff' }} />}
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ ...TYPE.body, fontFamily: FONT, color: indigo ? T.indigo : T.fg,
          fontSize: 14, fontWeight: indigo ? 500 : 600 }}>{name}</div>
        <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
          fontSize: 11.5, marginTop: 1 }}>{sub}</div>
      </div>
      <span style={{ ...TYPE.caption, fontFamily: MONO, color: T.fgFaint, fontSize: 12 }}>
        {count}
      </span>
    </div>
  );
}

// ─── Per-note visibility toggle (inside an Item Detail) ────────

function NoteVisibilityDetail({ T, scope = 'local', tagOverride = false }) {
  // Compact mock of a NoteFlavor detail showing the visibility editor.
  return (
    <AppShell T={T} fab={false} tabs={false}>
      <div style={{ padding: '8px 8px', display: 'flex', alignItems: 'center', gap: 4,
        borderBottom: `1px solid ${T.border}`, background: T.surface }}>
        <HeaderIcon T={T} glyph="‹" />
        <div style={{ flex: 1 }} />
        <HeaderIcon T={T} glyph="◉" />
        <HeaderIcon T={T} glyph="⋯" />
      </div>

      <div style={{ overflow: 'auto', height: 'calc(100% - 49px)', paddingBottom: 16 }}>
        <div style={{ padding: '20px 20px 14px', background: T.surface,
          borderBottom: `1px solid ${T.border}`, position: 'relative' }}>
          <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: 4, background: T.slate }} />
          <div style={{ display: 'flex', gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
            <BehaviorChip T={T} behavior="note" />
            {tagOverride && (
              <span style={{
                ...TYPE.micro, fontFamily: FONT, color: T.amber,
                padding: '2px 8px', borderRadius: R.pill,
                background: T.amber + '18', border: `1px solid ${T.amber}44`,
                letterSpacing: 0.4,
              }}>⚐ TAG OVERRIDES SCOPE</span>
            )}
          </div>
          <div style={{ ...TYPE.title, fontFamily: FONT, color: T.fg, fontSize: 24, lineHeight: 1.15 }}>
            Therapist · prep
          </div>
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
            marginTop: 4 }}>Questions for Tue</div>

          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
            <LabelChip T={T} label={{ name: 'Health', color: 'crimson' }} />
            <LabelChip T={T} label={{ name: 'Critical', color: 'crimson' }} />
          </div>

          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
            marginTop: 12, display: 'flex', alignItems: 'center', gap: 4 }}>
            <span>in</span>
            <span style={{ color: T.indigo, fontWeight: 500 }}>Therapy</span>
          </div>
        </div>

        {/* Visibility editor tile */}
        <div style={{ margin: '12px 14px 0', padding: 14,
          background: T.surface, borderRadius: R.md,
          border: `1px solid ${T.border}` }}>
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
            letterSpacing: 0.6 }}>VISIBILITY</div>
          <div style={{ display: 'flex', gap: 6, marginTop: 10 }}>
            {[
              { id: 'local',  name: 'This list only',  sub: 'Therapy' },
              { id: 'global', name: 'Global',          sub: 'all of Notes' },
            ].map(opt => {
              const active = scope === opt.id;
              return (
                <div key={opt.id} style={{
                  flex: 1, padding: '10px 12px', borderRadius: R.md,
                  background: active ? T.surface2 : 'transparent',
                  border: `1px solid ${active ? T.slate : T.border}`,
                  cursor: 'pointer',
                }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                    <div style={{ width: 14, height: 14, borderRadius: 7,
                      border: `2px solid ${active ? T.slate : T.borderStrong}`,
                      background: active ? T.slate : 'transparent',
                      display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                      {active && <div style={{ width: 4, height: 4, borderRadius: 2, background: '#fff' }} />}
                    </div>
                    <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg,
                      fontSize: 13.5, fontWeight: 600 }}>{opt.name}</div>
                  </div>
                  <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
                    fontSize: 11.5, marginTop: 4, marginLeft: 20 }}>{opt.sub}</div>
                </div>
              );
            })}
          </div>
          {tagOverride && (
            <div style={{ marginTop: 10, padding: '8px 10px',
              background: T.amber + '12', border: `1px solid ${T.amber}33`,
              borderRadius: R.sm, ...TYPE.caption, fontFamily: FONT,
              color: T.amber, fontSize: 11.5, lineHeight: 1.45 }}>
              <strong>Critical</strong> tag is set to <strong>force global</strong>. This note appears in global Notes regardless of the setting above.
            </div>
          )}
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgFaint,
            fontSize: 11, marginTop: 10, lineHeight: 1.45 }}>
            Parent <span style={{ color: T.indigo }}>Therapy</span>'s default · local. New notes here start local unless changed in list settings.
          </div>
        </div>

        {/* Notes body preview tile */}
        <div style={{ margin: '10px 14px 0', padding: 14,
          background: T.surface, borderRadius: R.md,
          border: `1px solid ${T.border}` }}>
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
            letterSpacing: 0.6 }}>NOTES</div>
          <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fgMuted,
            fontSize: 13.5, marginTop: 8, lineHeight: 1.5, whiteSpace: 'pre-wrap' }}>
{`Sleep onset still bad on weeks I skip morning walks.
Bring up sertraline dose review.
Family visit anxiety — script?`}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

// ─── Tag override settings (Critical) ──────────────────────────

function TagOverrideSettings({ T }) {
  return (
    <AppShell T={T} fab={false} tabs={false}>
      <div style={{ padding: '8px 8px', display: 'flex', alignItems: 'center', gap: 4,
        borderBottom: `1px solid ${T.border}`, background: T.surface }}>
        <HeaderIcon T={T} glyph="‹" />
        <div style={{ flex: 1, ...TYPE.h2, fontFamily: FONT, color: T.fg, paddingLeft: 6 }}>
          Tag · Critical
        </div>
        <HeaderIcon T={T} glyph="⋯" />
      </div>
      <div style={{ overflow: 'auto', height: 'calc(100% - 49px)', padding: '14px 14px 80px' }}>
        <div style={{ padding: '14px', background: '#c14b5612',
          border: `1px solid #c14b5644`, borderRadius: R.md, marginBottom: 14,
          display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ width: 12, height: 12, borderRadius: 6, background: '#c14b56' }} />
          <div style={{ flex: 1 }}>
            <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg,
              fontSize: 15, fontWeight: 600 }}>Critical</div>
            <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
              fontSize: 12 }}>3 items · 2 notes use this tag</div>
          </div>
          <span style={{ ...TYPE.caption, fontFamily: FONT,
            color: T.fgSubtle, fontSize: 12,
            padding: '4px 10px', borderRadius: R.pill,
            border: `1px solid ${T.borderStrong}` }}>Rename</span>
        </div>

        <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
          letterSpacing: 0.6, padding: '0 0 6px' }}>BASICS</div>
        <SettingsRow T={T} title="Color" right={<span style={{ width: 16, height: 16, borderRadius: 4, background: '#c14b56' }} />} />
        <SettingsRow T={T} title="Apply to" right="Items, notes, logs" />

        <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
          letterSpacing: 0.6, padding: '20px 0 6px' }}>ADVANCED</div>

        <div style={{ padding: '14px', background: T.surface,
          border: `1px solid ${T.amber}44`, borderRadius: R.md }}>
          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ color: T.amber, fontSize: 13 }}>⚐</span>
                <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fg,
                  fontSize: 14, fontWeight: 600 }}>Force global visibility</span>
              </div>
              <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
                fontSize: 12, marginTop: 4, lineHeight: 1.5 }}>
                Notes tagged <strong>Critical</strong> always appear in the global Notes view, even if the note itself is scoped to a list.
                Use sparingly — it bypasses the per-note visibility setting.
              </div>
              <div style={{ ...TYPE.caption, fontFamily: MONO, color: T.amber,
                fontSize: 11, marginTop: 8 }}>
                · {OVERRIDE_COUNT} notes currently surfaced via this override
              </div>
            </div>
            <Toggle T={T} on />
          </div>
        </div>

        <SettingsRow T={T} title="Pin to sidebar" sub="Adds a 'Critical' view to the drawer" right={<Toggle T={T} on={false} />} />
        <SettingsRow T={T} title="Show on Today" sub="Surface tagged items at top of Today" right={<Toggle T={T} on />} />
      </div>
    </AppShell>
  );
}

function SettingsRow({ T, title, sub, right }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10,
      padding: '12px 0', borderBottom: `1px solid ${T.divider}` }}>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14 }}>{title}</div>
        {sub && <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
          fontSize: 11.5, marginTop: 2 }}>{sub}</div>}
      </div>
      {typeof right === 'string'
        ? <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12.5 }}>{right}</span>
        : right}
    </div>
  );
}

function Toggle({ T, on }) {
  return (
    <div style={{ width: 38, height: 22, borderRadius: 11,
      background: on ? T.slate : T.surface2,
      border: `1px solid ${on ? T.slate : T.borderStrong}`,
      position: 'relative', flexShrink: 0 }}>
      <div style={{ position: 'absolute', top: 2, left: on ? 18 : 2,
        width: 16, height: 16, borderRadius: 8, background: '#fff',
        boxShadow: SHADOW.sm }} />
    </div>
  );
}

// ─── Drawer w/ Notes pinned ────────────────────────────────────

function NotesDrawerScreen({ T }) {
  const localModules = [
    { id: 'core',   name: 'TilesApp',      hue: 'slate',  glyph: '◇',
      views: ['today','all','habits','notes','byTag','meds','overdue'] },
    { id: 'meals',  name: 'Meal planning', hue: 'olive',  glyph: '◇', isModule: true, views: ['meals'] },
    { id: 'chores', name: 'Chores',        hue: 'plum',   glyph: '◇', isModule: true, views: ['chores'] },
  ];
  const localViews = [
    { id: 'today',   name: 'Today',       hint: 'Overdue + due today', hue: 'amber',  glyph: '◐' },
    { id: 'all',     name: 'All items',   hint: '23 items',            hue: 'slate',  glyph: '☰' },
    { id: 'habits',  name: 'Habits',      hint: 'recurring',           hue: 'teal',   glyph: '↻' },
    { id: 'notes',   name: 'Notes',       hint: `${GLOBAL_COUNT} global`, hue: 'slate', glyph: '✎' },
    { id: 'byTag',   name: 'Notes by tag', hint: 'grouped',            hue: 'slate', glyph: '#', child: true },
    { id: 'meds',    name: 'Medications', hint: '4 items',             hue: 'indigo', glyph: '☰' },
    { id: 'overdue', name: 'Overdue',     hint: 'past due',            hue: 'amber',  glyph: '!' },
  ];

  return (
    <AppShell T={T} fab={false} tabs={false}>
      <div style={{ position: 'relative', height: '100%', overflow: 'hidden' }}>
        <div style={{ opacity: 0.3, pointerEvents: 'none' }}>
          <NotesGridLanding T={T} />
        </div>
        <div style={{ position: 'absolute', inset: 0, background: T.overlay }} />
        <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0,
          width: '78%', background: T.surface, boxShadow: SHADOW.lg,
          display: 'flex', flexDirection: 'column' }}>
          <div style={{ padding: '20px 16px 12px', borderBottom: `1px solid ${T.border}`,
            display: 'flex', alignItems: 'flex-start', gap: 8 }}>
            <div style={{ flex: 1 }}>
              <div style={{ ...TYPE.title, fontFamily: FONT, color: T.fg, fontSize: 20 }}>TilesApp</div>
              <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle }}>local · v0.1</div>
            </div>
            <div style={{ width: 36, height: 36, borderRadius: R.pill,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: T.fgSubtle, fontSize: 18 }}>⚙</div>
          </div>
          <div style={{ flex: 1, overflow: 'auto' }}>
            <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
              letterSpacing: 0.6, padding: '12px 16px 6px' }}>MODULES</div>
            {localModules.map(m => {
              const moduleHue = T[m.hue] || T.slate;
              const isOpen = m.id === 'core';
              return (
                <div key={m.id}>
                  <div style={{
                    display: 'flex', alignItems: 'center', gap: 12,
                    padding: '12px 16px', cursor: 'pointer',
                  }}>
                    <div style={{ width: 22, height: 22, borderRadius: R.sm,
                      background: moduleHue + '22', color: moduleHue,
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: 13, flexShrink: 0 }}>{m.glyph}</div>
                    <div style={{ flex: 1, ...TYPE.body, fontFamily: FONT, color: T.fg,
                      fontSize: 14, fontWeight: 600 }}>{m.name}</div>
                    <span style={{ color: T.fgFaint, fontSize: 12,
                      transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)' }}>›</span>
                  </div>
                  {isOpen && m.views.map(vid => {
                    const vw = localViews.find(x => x.id === vid);
                    if (!vw) return null;
                    const isActive = vid === 'notes';
                    const hue = T[vw.hue] || T.slate;
                    return (
                      <div key={vid} style={{
                        display: 'flex', alignItems: 'center', gap: 10,
                        padding: vw.child ? '7px 16px 7px 72px' : '9px 16px 9px 50px',
                        background: isActive ? T.surface2 : 'transparent',
                        position: 'relative',
                      }}>
                        {isActive && <div style={{ position: 'absolute', left: 0, top: 4, bottom: 4,
                          width: 3, background: T.slate, borderRadius: 2 }} />}
                        <div style={{ width: 14, color: hue, fontSize: 12, textAlign: 'center' }}>{vw.glyph}</div>
                        <div style={{ flex: 1, ...TYPE.body, fontFamily: FONT,
                          color: vw.child ? T.fgMuted : T.fg, fontSize: vw.child ? 13 : 13.5,
                          fontWeight: isActive ? 600 : (vw.child ? 400 : 500) }}>{vw.name}</div>
                        <span style={{ ...TYPE.caption, fontFamily: FONT,
                          color: T.fgFaint, fontSize: 11 }}>{vw.hint}</span>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
          <div style={{ borderTop: `1px solid ${T.border}`, padding: '8px 0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px' }}>
              <span style={{ color: T.fgSubtle, fontSize: 16, width: 22, textAlign: 'center' }}>＋</span>
              <span style={{ fontFamily: FONT, color: T.fg, fontSize: 14, flex: 1 }}>Browse modules</span>
              <span style={{ color: T.fgFaint, fontSize: 18 }}>›</span>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

// ─── Architecture artboard (updated) ───────────────────────────

function NotesArchMap({ T }) {
  return (
    <div style={{ background: T.bg, color: T.fg, height: '100%', overflow: 'auto',
      padding: 32, fontFamily: FONT, boxSizing: 'border-box' }}>
      <div style={{ ...TYPE.title, fontFamily: FONT, fontSize: 26 }}>Note · first-class behavior</div>
      <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
        marginTop: 4, maxWidth: 720, lineHeight: 1.5 }}>
        Promoted from a body-present heuristic to its 7th canonical behavior. Now the Notes view is a normal behavior filter, mirroring Habits / Lists. Slate hue (shared with checklist for now; possibly graphite later).
      </div>

      <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
        letterSpacing: 0.6, margin: '22px 0 10px' }}>VISIBILITY MODEL · THREE LAYERS</div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
        <ArchCard T={T} hue={T.slate} title="① Per-note"
          rows={[
            'note.visibility = global | local',
            'Standalone notes default global',
            'Child notes inherit parent list',
            'User flips on the note (see artboard)',
            'Visible UX: 2-button toggle in identity zone',
          ]} />
        <ArchCard T={T} hue={T.indigo} title="② Per-list (parent)"
          rows={[
            'list.defaultNoteVisibility = global | local',
            'Sets the default for new notes in this list',
            'Existing notes are NOT migrated',
            'Edited from list-detail ⋯ menu',
            'Lets a parent flip its children quickly',
          ]} />
        <ArchCard T={T} hue={T.amber} title="③ Per-tag (override) ⚐"
          rows={[
            'tag.forceGlobal = true | false',
            'Any note with this tag → shown globally',
            'Bypasses note + list scoping',
            'Hidden behind Advanced in tag settings',
            'Critical is the canonical example',
          ]} />
      </div>

      <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
        letterSpacing: 0.6, margin: '26px 0 10px' }}>VIEWS THIS ENABLES</div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <SplitCardN T={T} hue={T.slate} title="Notes (global)"
          desc="Default landing. Shows visibility=global plus tag-overridden locals. Filter strip lets you switch scope via the “Within:” chip."
          recipe={['Within: Global (default)', 'Within: All scopes', 'Within: [list] · list-only notes', 'Save as new view']} />
        <SplitCardN T={T} hue={T.amber} title="Notes by tag"
          desc="Same data, grouped by tag. Hidden toggle reveals tag-override notes inline with a ⚐ marker. Long-press tag header to flip its override."
          recipe={['Group by tag', 'Tag-override toggle (off by default)', 'Tap tag header → tag settings', 'Critical · ⚐ FORCE GLOBAL chip']} />
      </div>

      <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
        letterSpacing: 0.6, margin: '26px 0 10px' }}>RESOLUTION RULE</div>
      <div style={{ background: T.surface, padding: 14, borderRadius: R.md,
        border: `1px solid ${T.border}`, ...TYPE.caption, fontFamily: MONO,
        color: T.fgMuted, fontSize: 12.5, lineHeight: 1.7 }}>
        shownInGlobalNotes(note) =<br/>
        &nbsp;&nbsp;note.visibility === 'global'<br/>
        &nbsp;&nbsp;|| note.labels.some(l =&gt; l.forceGlobal)<br/>
        <br/>
        shownInList(note, listId) =<br/>
        &nbsp;&nbsp;note.parent === listId &amp;&amp; note.visibility !== 'archived'
      </div>
    </div>
  );
}

function ArchCard({ T, hue, title, rows }) {
  return (
    <div style={{ background: T.surface, borderRadius: R.md,
      border: `1px solid ${T.border}`, padding: 14, position: 'relative' }}>
      <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0,
        width: 3, background: hue, borderTopLeftRadius: R.md, borderBottomLeftRadius: R.md }} />
      <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg,
        fontSize: 14, marginLeft: 8, marginBottom: 8, fontWeight: 600 }}>{title}</div>
      <div style={{ marginLeft: 8, display: 'grid', gap: 5 }}>
        {rows.map(r => (
          <div key={r} style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgMuted,
            fontSize: 12.5, paddingTop: 5, borderTop: `1px solid ${T.divider}`,
            lineHeight: 1.4 }}>
            · {r}
          </div>
        ))}
      </div>
    </div>
  );
}

function SplitCardN({ T, hue, title, desc, recipe }) {
  return (
    <div style={{ background: T.surface, borderRadius: R.md,
      border: `1px solid ${T.border}`, padding: 14, position: 'relative' }}>
      <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0,
        width: 3, background: hue, borderTopLeftRadius: R.md, borderBottomLeftRadius: R.md }} />
      <div style={{ marginLeft: 8 }}>
        <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14, fontWeight: 600 }}>{title}</div>
        <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
          marginTop: 4, fontSize: 12, lineHeight: 1.5 }}>{desc}</div>
        <div style={{ display: 'grid', gap: 4, marginTop: 8 }}>
          {recipe.map(r => (
            <div key={r} style={{ ...TYPE.caption, fontFamily: MONO, color: T.fgMuted, fontSize: 11.5 }}>
              · {r}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── small utility ─────────────────────────────────────────────

function SectionLabel({ T, children, top, indent }) {
  return (
    <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
      letterSpacing: 0.6, padding: indent ? '14px 16px 6px' : '0 4px 8px',
      marginTop: top ? 14 : 0 }}>
      {String(children).toUpperCase()}
    </div>
  );
}

Object.assign(window, {
  NotesGridLanding, NotesListLanding, NotesGroupedLanding, NotesPinList,
  NotesByTagLanding, NotesEmptyLanding, NotesFilteredLanding,
  NotesScopePicker, NotesDrawerScreen, NotesArchMap,
  NoteVisibilityDetail, TagOverrideSettings,
  StickyCard, NoteRow, PinnedNoteCard, PinnedAddCard,
});
