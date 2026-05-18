// Module-rail landing — the M1 pick for ① Landing / Dashboard.
//
// Hybrid E + C: module previews (E) as the default frame, but every preview
// is a widget the user can reorder, hide, resize, or remove. A "dashboard"
// is just a saved arrangement of these widgets — users can have multiple
// (drawer "My dashboards" section).
//
// Each WidgetTile follows the same shape:
//   • header — module hue stripe + glyph + name + count + chevron link
//   • body   — live content peek (3-4 items max), tap row to deep-link
//   • edit-mode overlay — drag handle + ✕ + resize chevron
//
// Reuses TilesApp chrome (AppShell, HeaderIcon, Row vocab, hues from tokens).
// Notes carousel reuses PinnedNoteCard from notes-screens.jsx.
// Today/pinned reuses PINNED_ITEMS + MOCK_ITEMS from pin-checklist + mock-data.

const { useState: useStateMR } = React;

// ─── WidgetTile shell ─────────────────────────────────────────

function WidgetTile({ T, hue = 'slate', glyph, name, count, see, editing, onRemove, children, padBody = true }) {
  const hueHex = T[hue] || T.slate;
  return (
    <div style={{
      position: 'relative',
      background: T.surface,
      border: `1px solid ${T.border}`,
      borderRadius: R.md,
      marginBottom: 10,
      overflow: 'hidden',
    }}>
      {/* edit handle (drag) */}
      {editing && (
        <div style={{
          position: 'absolute', top: 0, left: 0, height: '100%', width: 22,
          background: T.surface2,
          borderRight: `1px solid ${T.border}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: T.fgFaint, fontSize: 14, zIndex: 2,
        }}>⋮⋮</div>
      )}
      {editing && (
        <div onClick={onRemove} style={{
          position: 'absolute', top: 8, right: 8, zIndex: 2,
          width: 22, height: 22, borderRadius: 11,
          background: T.surface, border: `1px solid ${T.borderStrong}`,
          color: T.fgSubtle, fontSize: 12, fontWeight: 600,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          cursor: 'pointer',
        }}>✕</div>
      )}

      <div style={{ paddingLeft: editing ? 26 : 0 }}>
        {/* tile header — hue stripe + glyph + name + chevron */}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '11px 14px 9px',
          borderBottom: `1px solid ${T.divider}`,
        }}>
          <span style={{
            width: 3, height: 14, background: hueHex, borderRadius: 2,
          }} />
          <span style={{ color: hueHex, fontSize: 14, lineHeight: 1 }}>{glyph}</span>
          <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontWeight: 600, fontSize: 13.5 }}>
            {name}
          </div>
          {count != null && (
            <span style={{ ...TYPE.caption, fontFamily: MONO, color: T.fgFaint, fontSize: 11 }}>
              {count}
            </span>
          )}
          <span style={{ flex: 1 }} />
          {see && (
            <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12,
              display: 'inline-flex', alignItems: 'center', gap: 3 }}>
              {see} <span style={{ color: T.fgFaint }}>›</span>
            </span>
          )}
          {editing && (
            <span style={{ marginLeft: 6, color: T.fgFaint, fontSize: 14, lineHeight: 1 }}>↕</span>
          )}
        </div>
        <div style={{ padding: padBody ? '4px 0' : 0 }}>{children}</div>
      </div>
    </div>
  );
}

// ─── Mini row vocab (denser than Row) ─────────────────────────

function MiniItemRow({ T, item }) {
  const hueKey = (item.behaviors && BEHAVIOR_HUE[item.behaviors[0]]) || 'slate';
  const hue = T[hueKey];
  const overdue = item.status === 'overdue';
  const showCount = item.goal && item.count != null;
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 10,
      padding: '8px 14px',
    }}>
      <div style={{ width: 3, alignSelf: 'stretch', background: hue, borderRadius: 2, margin: '2px 0' }} />
      <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 13.5, flex: 1,
        whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {item.name}
        {item.pinned && <span style={{ marginLeft: 5, color: T.amber, fontSize: 10 }}>◆</span>}
      </span>
      {overdue && (
        <span style={{ ...TYPE.micro, fontFamily: FONT, color: T.amber,
          fontSize: 9.5, letterSpacing: 0.4 }}>OVERDUE</span>
      )}
      <span style={{ ...TYPE.mono, fontFamily: MONO, color: overdue ? T.amber : T.fgSubtle, fontSize: 12 }}>
        {showCount ? `${item.count}/${item.goal.target}`
          : item.children != null ? `${item.done || 0}/${item.children}`
          : fmtAgo(item.lastH, item.lastDays)}
      </span>
    </div>
  );
}

function MoreRow({ T, label }) {
  return (
    <div style={{
      padding: '8px 14px 4px',
      ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 11.5,
      display: 'flex', alignItems: 'center', gap: 4,
    }}>
      {label}
      <span style={{ color: T.fgFaint }}>›</span>
    </div>
  );
}

// ─── Tile bodies ──────────────────────────────────────────────

function PinnedTileBody({ T }) {
  const pinned = (typeof PINNED_ITEMS === 'function') ? PINNED_ITEMS() : [];
  if (pinned.length === 0) {
    return (
      <div style={{ padding: '14px', ...TYPE.caption, fontFamily: FONT,
        color: T.fgSubtle, fontSize: 12 }}>
        Nothing pinned. Tap <span style={{ color: T.amber }}>◆</span> on any item to pin.
      </div>
    );
  }
  return (
    <div style={{ position: 'relative' }}>
      <div style={{
        display: 'flex', gap: 8, overflowX: 'auto',
        padding: '6px 14px 10px',
        scrollSnapType: 'x mandatory',
      }}>
        {pinned.map(it => <PinnedMiniWidgetCard key={it.id} T={T} item={it} />)}
      </div>
      <div style={{ position: 'absolute', top: 0, right: 0, width: 18, height: '100%',
        background: `linear-gradient(to right, transparent, ${T.surface})`,
        pointerEvents: 'none' }} />
    </div>
  );
}

function PinnedMiniWidgetCard({ T, item }) {
  const hueKey = (item.behaviors && BEHAVIOR_HUE[item.behaviors[0]]) || 'slate';
  const hue = T[hueKey];
  const overdue = item.status === 'overdue';
  const showCount = item.goal && item.count != null;
  return (
    <div style={{
      flex: '0 0 124px', width: 124, minHeight: 64,
      borderRadius: R.md,
      border: `1px solid ${overdue ? T.amber : T.border}`,
      background: T.surface, padding: '8px 10px',
      display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
      scrollSnapAlign: 'start', position: 'relative',
    }}>
      <span style={{ position: 'absolute', top: 6, right: 8, color: T.amber, fontSize: 9 }}>◆</span>
      <div style={{ ...TYPE.body, fontFamily: FONT, fontSize: 12.5, fontWeight: 600,
        color: T.fg, paddingRight: 10, lineHeight: 1.2,
        whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {item.name}
      </div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginTop: 4 }}>
        <span style={{ ...TYPE.mono, fontFamily: MONO, color: overdue ? T.amber : hue, fontSize: 13 }}>
          {showCount ? item.count : fmtAgo(item.lastH, item.lastDays)}
        </span>
        {showCount && (
          <span style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgFaint, fontSize: 10 }}>
            / {item.goal.target}
          </span>
        )}
      </div>
      {overdue && (
        <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.amber,
          fontSize: 9, letterSpacing: 0.4 }}>OVERDUE</div>
      )}
    </div>
  );
}

function TodayTileBody({ T }) {
  const todayItems = TODAY_IDS.slice(0, 3).map(id => MOCK_ITEMS.find(it => it.id === id));
  const more = Math.max(0, TODAY_IDS.length - 3);
  return (
    <>
      {todayItems.map(it => <MiniItemRow key={it.id} T={T} item={it} />)}
      {more > 0 && <MoreRow T={T} label={`+ ${more} more · open Today`} />}
    </>
  );
}

// Calendar preview — uses CAL_EVENTS for today + tomorrow agenda lines.
function CalendarTileBody({ T }) {
  const events = (typeof CAL_EVENTS !== 'undefined') ? CAL_EVENTS : {};
  // today = May 14 2026 per mock; tomorrow = May 15
  const todayKey = '2026-04-14';
  const tomorrowKey = '2026-04-15';
  const todayEvents  = (events[todayKey]    || []).filter(e => e.time);
  const tmrwEvents   = (events[tomorrowKey] || []).filter(e => e.time);
  const sampleNow = { time: '09:30', name: 'Standup',     hue: 'plum' };
  const sampleNext = { time: '14:00', name: 'Flute · Maya', hue: 'teal' };
  // synth fallback if we don't have timed events
  const rows = todayEvents.length > 0 ? todayEvents.slice(0, 2) : [sampleNow, sampleNext];

  return (
    <>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8,
        padding: '6px 14px 2px',
        ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle, fontSize: 10.5,
        letterSpacing: 0.4 }}>
        <span>THU MAY 14 · TODAY</span>
        <span style={{ flex: 1, height: 1, background: T.divider }} />
      </div>
      {rows.map((e, i) => <AgendaMiniRow key={i} T={T} e={e} />)}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8,
        padding: '8px 14px 2px',
        ...TYPE.micro, fontFamily: FONT, color: T.fgFaint, fontSize: 10.5,
        letterSpacing: 0.4 }}>
        <span>FRI MAY 15</span>
        <span style={{ flex: 1, height: 1, background: T.divider }} />
        <span style={{ ...TYPE.mono, fontFamily: MONO, fontSize: 10.5 }}>
          {tmrwEvents.length || 3} events
        </span>
      </div>
    </>
  );
}

function AgendaMiniRow({ T, e }) {
  const hue = T[e.hue] || T.slate;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 14px' }}>
      <span style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgSubtle, fontSize: 12,
        width: 44, flexShrink: 0 }}>{e.time}</span>
      <span style={{ width: 6, height: 6, borderRadius: 3, background: hue, flexShrink: 0 }} />
      <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 13.5, flex: 1,
        whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
        {e.name}
      </span>
    </div>
  );
}

// Notes preview — h-scroll pinned cards.
function NotesTileBody({ T }) {
  const pinned = (typeof GLOBAL_NOTES !== 'undefined')
    ? GLOBAL_NOTES.filter(n => n.pinned)
    : [];
  if (pinned.length === 0) {
    return (
      <div style={{ padding: '14px', ...TYPE.caption, fontFamily: FONT,
        color: T.fgSubtle, fontSize: 12 }}>
        No pinned notes yet.
      </div>
    );
  }
  return (
    <div style={{ position: 'relative' }}>
      <div style={{
        display: 'flex', gap: 8, overflowX: 'auto',
        padding: '6px 14px 10px',
        scrollSnapType: 'x mandatory',
      }}>
        {pinned.slice(0, 4).map(n => (
          <div key={n.id} style={{ flex: '0 0 168px', scrollSnapAlign: 'start', display: 'flex' }}>
            <NotePeekCard T={T} note={n} />
          </div>
        ))}
      </div>
      <div style={{ position: 'absolute', top: 0, right: 0, width: 18, height: '100%',
        background: `linear-gradient(to right, transparent, ${T.surface})`,
        pointerEvents: 'none' }} />
    </div>
  );
}

function NotePeekCard({ T, note }) {
  const label = (typeof primaryLabel === 'function') ? primaryLabel(note) : null;
  const hex = label && (typeof LABEL_BY_ID !== 'undefined') ? LABEL_BY_ID[label.color]?.hex : null;
  const bg  = hex ? hex + '12' : T.surface2;
  const br  = hex ? hex + '33' : T.border;
  return (
    <div style={{
      width: 168, padding: 10, borderRadius: R.md,
      background: bg, border: `1px solid ${br}`,
    }}>
      {label && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 5, marginBottom: 4 }}>
          <span style={{ width: 6, height: 6, borderRadius: 3, background: hex }} />
          <span style={{ ...TYPE.micro, fontFamily: FONT, color: hex,
            fontSize: 10, letterSpacing: 0.4 }}>{label.name.toUpperCase()}</span>
        </div>
      )}
      <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 12.5,
        fontWeight: 600, lineHeight: 1.2 }}>
        {note.name}
      </div>
      <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgMuted, fontSize: 11,
        marginTop: 4, lineHeight: 1.35,
        display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical',
        overflow: 'hidden', whiteSpace: 'pre-wrap' }}>
        {note.body}
      </div>
    </div>
  );
}

// Lists preview — top 2 lists with progress.
function ListsTileBody({ T }) {
  const lists = [
    { id: 'l1', name: 'Trip packing',  done: 3, total: 12, hue: 'slate' },
    { id: 'l2', name: 'Groceries',     done: 4, total: 8,  hue: 'olive' },
    { id: 'l3', name: 'Medications',   done: 2, total: 3,  hue: 'amber' },
  ];
  return (
    <>
      {lists.slice(0, 2).map(l => <ListPeekRow key={l.id} T={T} list={l} />)}
      <MoreRow T={T} label={`+ ${lists.length - 2} more · open Lists`} />
    </>
  );
}

function ListPeekRow({ T, list }) {
  const hue = T[list.hue] || T.indigo;
  const pct = (list.done / list.total) * 100;
  return (
    <div style={{ padding: '8px 14px' }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
        <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 13.5, flex: 1 }}>
          {list.name}
        </span>
        <span style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgSubtle, fontSize: 12 }}>
          {list.done}/{list.total}
        </span>
      </div>
      <div style={{ marginTop: 4, height: 3, background: T.divider, borderRadius: 2 }}>
        <div style={{ width: `${pct}%`, height: '100%', background: hue, borderRadius: 2 }} />
      </div>
    </div>
  );
}

// Inbox preview — count + 1 sample row, brain-dump prompt if empty.
function InboxTileBody({ T }) {
  const items = [
    { name: 'call dentist about cleaning', hint: 'captured 2h ago' },
    { name: 'maybe try new pour-over',     hint: 'captured 1d ago' },
  ];
  return (
    <>
      <div style={{ padding: '6px 14px 2px', display: 'flex', alignItems: 'baseline', gap: 8 }}>
        <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12 }}>
          Untriaged · awaiting a list, label, or schedule
        </span>
      </div>
      {items.map((it, i) => (
        <div key={i} style={{ padding: '6px 14px', display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <span style={{ color: T.fgFaint, fontSize: 12 }}>·</span>
          <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 13.5, flex: 1,
            whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {it.name}
          </span>
          <span style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgFaint, fontSize: 10.5 }}>{it.hint}</span>
        </div>
      ))}
    </>
  );
}

// ─── The landing screen itself ────────────────────────────────

function ModuleRailLanding({ T, editing = false, dashboardName = 'Home' }) {
  const [hidden, setHidden] = useStateMR(new Set());
  const isEditing = editing;

  const allTiles = [
    { id: 'pinned',   hue: 'amber',  glyph: '◆', name: 'Pinned',   count: 3,  see: 'See all',  body: <PinnedTileBody T={T} />,   padBody: false },
    { id: 'today',    hue: 'amber',  glyph: '◐', name: 'Today',    count: TODAY_IDS.length, see: 'See all', body: <TodayTileBody T={T} /> },
    { id: 'calendar', hue: 'plum',   glyph: '▦', name: 'Calendar', count: null, see: 'Open',     body: <CalendarTileBody T={T} /> },
    { id: 'inbox',    hue: 'slate',  glyph: '☐', name: 'Inbox',    count: 4,  see: 'Triage',    body: <InboxTileBody T={T} /> },
    { id: 'notes',    hue: 'slate',  glyph: '✎', name: 'Notes',    count: 9,  see: 'See all',   body: <NotesTileBody T={T} />,   padBody: false },
    { id: 'lists',    hue: 'indigo', glyph: '☷', name: 'Lists',    count: 6,  see: 'See all',   body: <ListsTileBody T={T} /> },
  ];
  const tiles = allTiles.filter(t => !hidden.has(t.id));

  return (
    <AppShell T={T} fab={!isEditing} tabs={false}>
      {/* page header */}
      <ModuleRailHeader T={T} editing={isEditing} dashboardName={dashboardName} />

      <div style={{ overflow: 'auto', height: 'calc(100% - 88px)', padding: '8px 12px 80px' }}>
        {isEditing && <EditingHint T={T} />}

        {tiles.map(t => (
          <WidgetTile key={t.id} T={T}
            hue={t.hue} glyph={t.glyph} name={t.name} count={t.count}
            see={isEditing ? null : t.see}
            editing={isEditing}
            padBody={t.padBody !== false}
            onRemove={() => setHidden(prev => new Set([...prev, t.id]))}>
            {t.body}
          </WidgetTile>
        ))}

        {isEditing && <AddTileSlot T={T} />}
      </div>

      {!isEditing && <ModuleRailFab T={T} />}
    </AppShell>
  );
}

function ModuleRailHeader({ T, editing, dashboardName }) {
  return (
    <div style={{ padding: '12px 8px 10px', display: 'flex', alignItems: 'center', gap: 4,
      borderBottom: `1px solid ${T.border}`, background: T.surface }}>
      <HeaderIcon T={T} glyph="☰" />
      <div style={{ flex: 1, paddingLeft: 4 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <div style={{ ...TYPE.h2, fontFamily: FONT, color: T.fg, fontSize: 20 }}>
            {dashboardName}
          </div>
          <span style={{ color: T.fgFaint, fontSize: 11 }}>▾</span>
          {editing && (
            <span style={{ ...TYPE.micro, fontFamily: FONT, color: T.teal,
              fontSize: 10.5, letterSpacing: 0.4, padding: '1px 6px',
              border: `1px solid ${T.teal}`, borderRadius: R.sm }}>EDITING</span>
          )}
        </div>
        <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 11.5, marginTop: 1 }}>
          Thu · May 14
        </div>
      </div>
      {editing ? (
        <>
          <HeaderIcon T={T} glyph="✓" />
        </>
      ) : (
        <>
          <HeaderIcon T={T} glyph="⌕" />
          <HeaderIcon T={T} glyph="⋯" />
        </>
      )}
    </div>
  );
}

function EditingHint({ T }) {
  return (
    <div style={{
      padding: '10px 12px', marginBottom: 10,
      background: T.tealSoft,
      border: `1px dashed ${T.teal}`,
      borderRadius: R.md,
      ...TYPE.caption, fontFamily: FONT, color: T.teal, fontSize: 12,
      display: 'flex', alignItems: 'center', gap: 8,
    }}>
      <span style={{ fontSize: 14 }}>↕</span>
      <span style={{ flex: 1 }}>Drag to reorder. ✕ removes the tile from this dashboard.</span>
      <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.teal,
        fontWeight: 600, fontSize: 12 }}>Save as…</span>
    </div>
  );
}

function AddTileSlot({ T }) {
  return (
    <div style={{
      border: `1.5px dashed ${T.borderStrong}`,
      borderRadius: R.md,
      padding: '14px',
      ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12.5,
      display: 'flex', alignItems: 'center', gap: 8,
    }}>
      <span style={{ fontSize: 16, color: T.fgFaint }}>＋</span>
      <span style={{ flex: 1 }}>Add a tile</span>
      <span style={{ ...TYPE.caption, fontFamily: MONO, color: T.fgFaint, fontSize: 11 }}>
        Trackers · Routines · Habits · Saved view…
      </span>
    </div>
  );
}

function ModuleRailFab({ T }) {
  return (
    <div style={{ position: 'absolute', right: 16, bottom: 16 }}>
      <div style={{
        background: T.slate, color: '#fff', borderRadius: R.pill,
        width: 56, height: 56,
        boxShadow: SHADOW.md,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 22, lineHeight: 1,
      }}>＋</div>
    </div>
  );
}

// ─── Drawer · My dashboards section ───────────────────────────

function MyDashboardsDrawer({ T, active = 'home' }) {
  const dashboards = [
    { id: 'home',     name: 'Home',         hint: '6 tiles · today + pinned',  glyph: '◇', hue: 'slate',  seeded: true },
    { id: 'morning',  name: 'Morning',      hint: 'Habits + meds + breakfast', glyph: '◐', hue: 'teal' },
    { id: 'work',     name: 'Work day',     hint: 'Calendar + inbox + lists',  glyph: '☷', hue: 'indigo' },
    { id: 'eve',      name: 'Wind down',    hint: 'Notes + tomorrow agenda',   glyph: '☾', hue: 'plum' },
  ];

  return (
    <div style={{ background: T.surface, height: '100%', display: 'flex', flexDirection: 'column' }}>
      {/* drawer header */}
      <div style={{ padding: '14px 16px 10px', borderBottom: `1px solid ${T.border}`,
        display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ width: 32, height: 32, borderRadius: 16, background: T.surface2,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: T.fgSubtle, fontSize: 14 }}>j</div>
        <div style={{ flex: 1 }}>
          <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontWeight: 600, fontSize: 14 }}>Jamie</div>
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 11 }}>local · M1 build</div>
        </div>
      </div>

      <div style={{ flex: 1, overflow: 'auto', padding: '6px 0' }}>
        {/* My dashboards section */}
        <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
          letterSpacing: 0.6, padding: '12px 16px 4px', fontSize: 10.5 }}>
          MY DASHBOARDS
        </div>
        {dashboards.map(d => {
          const isActive = d.id === active;
          const hue = T[d.hue] || T.slate;
          return (
            <div key={d.id} style={{
              padding: '8px 16px', display: 'flex', alignItems: 'center', gap: 10,
              background: isActive ? T.surface2 : 'transparent',
              borderLeft: isActive ? `3px solid ${hue}` : `3px solid transparent`,
            }}>
              <span style={{ color: hue, fontSize: 13, width: 14, textAlign: 'center' }}>{d.glyph}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 13.5,
                  fontWeight: isActive ? 600 : 500 }}>{d.name}</div>
                <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 11 }}>
                  {d.hint}
                </div>
              </div>
              {isActive && <span style={{ color: T.fgFaint, fontSize: 11 }}>·</span>}
            </div>
          );
        })}
        <div style={{ padding: '6px 16px 14px', display: 'flex', alignItems: 'center',
          gap: 8, ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12 }}>
          <span style={{ color: T.fgFaint, fontSize: 13 }}>＋</span>
          New dashboard
        </div>

        {/* Saved views section */}
        <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
          letterSpacing: 0.6, padding: '10px 16px 4px', fontSize: 10.5 }}>
          SAVED VIEWS
        </div>
        {[
          { name: 'Today',     hint: 'Overdue + due today',  glyph: '◐', hue: 'amber' },
          { name: 'All items', hint: '23 items',             glyph: '☰', hue: 'slate' },
        ].map(v => (
          <div key={v.name} style={{ padding: '6px 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ color: T[v.hue], fontSize: 12, width: 14, textAlign: 'center' }}>{v.glyph}</span>
            <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 13.5, flex: 1 }}>
              {v.name}
            </span>
            <span style={{ ...TYPE.caption, fontFamily: MONO, color: T.fgFaint, fontSize: 10.5 }}>{v.hint}</span>
          </div>
        ))}

        {/* Modules section */}
        <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
          letterSpacing: 0.6, padding: '14px 16px 4px', fontSize: 10.5 }}>
          MODULES
        </div>
        {[
          { name: 'Calendar', glyph: '▦', hue: 'plum'   },
          { name: 'Notes',    glyph: '✎', hue: 'slate'  },
          { name: 'Lists',    glyph: '☷', hue: 'indigo' },
          { name: 'Inbox',    glyph: '☐', hue: 'slate'  },
        ].map(m => (
          <div key={m.name} style={{ padding: '6px 16px', display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ color: T[m.hue], fontSize: 12, width: 14, textAlign: 'center' }}>{m.glyph}</span>
            <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 13.5, flex: 1 }}>{m.name}</span>
          </div>
        ))}
      </div>

      <div style={{ borderTop: `1px solid ${T.border}`, padding: '10px 16px',
        display: 'flex', alignItems: 'center', gap: 10 }}>
        <span style={{ color: T.fgSubtle, fontSize: 13 }}>⚙</span>
        <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 13.5 }}>Settings</span>
      </div>
    </div>
  );
}

// ─── Architecture artboard ────────────────────────────────────

function ModuleRailArchMap({ T }) {
  return (
    <div style={{ background: T.bg, color: T.fg, height: '100%', overflow: 'auto',
      padding: '24px 30px', fontFamily: FONT }}>
      <div style={{ ...TYPE.title, fontFamily: FONT, fontSize: 22, color: T.fg }}>
        ① Landing · Hybrid E + C
      </div>
      <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
        maxWidth: 700, marginTop: 6, lineHeight: 1.5 }}>
        Module previews (E) as the default frame. Every preview is a widget — reorder, hide, resize, remove from
        an Edit mode. The current arrangement IS a saved dashboard. Users can save multiple dashboards (Home,
        Morning, Work day, Wind down) and switch from the drawer.
      </div>

      <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
        letterSpacing: 0.6, margin: '24px 0 10px' }}>WIDGET TILE · ANATOMY</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
        <ArchCardMR T={T} hue={T.teal} title="Header"
          rows={['Module hue stripe (3×14)',
            'Glyph · name · count',
            'Trailing chevron link · "See all" / "Open" / "Triage"',
            'Drag handle + ✕ swap in edit mode']} />
        <ArchCardMR T={T} hue={T.amber} title="Body · live peek"
          rows={['3-4 items max',
            'Reuses module\'s native row vocab',
            'Carousels for image-shaped content (notes, pinned)',
            'Tap a row → deep-link into module']} />
        <ArchCardMR T={T} hue={T.plum} title="Edit · widget edges"
          rows={['Long-press toggles edit mode',
            'Drag handle reorders',
            '✕ removes from this dashboard',
            '"+ Add a tile" slot appears at end',
            '"Save as…" promotes to a named dashboard']} />
      </div>

      <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
        letterSpacing: 0.6, margin: '20px 0 10px' }}>DASHBOARD MODEL</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <ArchCardMR T={T} hue={T.slate} title="Default · Home"
          rows={['Pinned · Today · Calendar · Inbox · Notes · Lists',
            'Seeded for every new user',
            'Cannot be deleted, only edited']} />
        <ArchCardMR T={T} hue={T.indigo} title="User-built · multiple"
          rows={['Morning · Habits + meds + breakfast',
            'Work day · Calendar + inbox + lists',
            'Wind down · Notes + tomorrow agenda',
            'Listed under "My dashboards" in drawer',
            'Switching is just changing the active arrangement']} />
      </div>
    </div>
  );
}

function ArchCardMR({ T, hue, title, rows }) {
  return (
    <div style={{ background: T.surface, borderRadius: R.md,
      borderLeft: `3px solid ${hue}`, padding: '12px 14px' }}>
      <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontWeight: 600, fontSize: 14 }}>{title}</div>
      {rows.map((r, i) => (
        <div key={i} style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
          fontSize: 12, marginTop: 4, lineHeight: 1.4 }}>· {r}</div>
      ))}
    </div>
  );
}

Object.assign(window, {
  ModuleRailLanding, MyDashboardsDrawer, ModuleRailArchMap,
  WidgetTile,
});
