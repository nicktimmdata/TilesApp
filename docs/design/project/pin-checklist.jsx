// Pin functionality + ChecklistTile add-on.
//
// PIN — items get a `pinned: boolean`. Affordance:
//   • ◆ button in the identity-zone header on every detail screen
//     (sits left of Edit). Filled amber when on, outline when off.
//   • Tiny ◆ glyph on Row trailing area (lists/Today) and Tile top-right.
//   • A "Pinned" strip at top of Today — horizontal scroll of mini cards,
//     caps at ~3 visible with "+N more" overflow.
//   • A "Pinned" pinned-view auto-promotes in the drawer once ≥3 items
//     are pinned (the pinned-views convention applied to its own data).
//
// CHECKLIST — single ChecklistTile per item, addable from the Add-tile
// sheet. N rows, each a checkbox + text. Header shows progress N/M. Drag
// handle in edit mode. "Use a list instead" when you need full items.

// ─── Mock pinned set ────────────────────────────────────────────
// Extend MOCK_ITEMS in place — non-destructive: only adds .pinned where
// it makes sense. Run idempotent so re-eval doesn't double-pin.
(function pinSome() {
  const pinIds = new Set(['i2', 'i7', 'i10']); // Amoxicillin (overdue), Fridge clean (overdue), Trash out (upcoming)
  MOCK_ITEMS.forEach(it => { it.pinned = pinIds.has(it.id); });
})();

const PINNED_ITEMS = () => MOCK_ITEMS.filter(it => it.pinned);

// ─── Atom: Pin button + tiny pin glyph ──────────────────────────

function PinButton({ T, on, size = 32, prominent }) {
  const hue = T.amber;
  return (
    <div style={{
      width: size, height: size, borderRadius: R.pill,
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      background: on ? (prominent ? hue : hue + '20') : 'transparent',
      border: `1px solid ${on ? hue : T.borderStrong}`,
      color: on ? (prominent ? '#fff' : hue) : T.fgSubtle,
      fontSize: size === 32 ? 14 : size * 0.42,
      flexShrink: 0,
    }}>◆</div>
  );
}

function PinGlyph({ T, size = 12 }) {
  return (
    <span style={{ color: T.amber, fontSize: size, lineHeight: 1 }}>◆</span>
  );
}

// ─── Pinned strip (used on Today and any list-detail w/ pins) ───

function PinnedStrip({ T, items, max = 3, label = 'Pinned', onItem }) {
  const visible = items.slice(0, max);
  const more = Math.max(0, items.length - max);
  if (items.length === 0) return null;
  return (
    <div style={{ padding: '10px 12px 14px', background: T.bg }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, padding: '0 2px 6px' }}>
        <span style={{ ...TYPE.micro, fontFamily: FONT,
          color: T.amber, letterSpacing: 0.6,
          display: 'inline-flex', alignItems: 'center', gap: 4 }}>
          <span style={{ fontSize: 11 }}>◆</span> {label.toUpperCase()}
        </span>
        <span style={{ ...TYPE.caption, fontFamily: MONO, color: T.fgFaint, fontSize: 11 }}>
          {items.length}
        </span>
        <div style={{ flex: 1 }} />
        <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
          fontSize: 12 }}>Manage</span>
      </div>
      <div style={{ display: 'flex', gap: 8, overflowX: 'auto', padding: '0 2px' }}>
        {visible.map(it => <PinnedMiniCard key={it.id} T={T} item={it} />)}
        {more > 0 && (
          <div style={{
            minWidth: 76, padding: 10, borderRadius: R.md,
            background: T.surface, border: `1px dashed ${T.borderStrong}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
          }}>+{more}<br/>more</div>
        )}
      </div>
    </div>
  );
}

function PinnedMiniCard({ T, item }) {
  const hue = itemHue(item, T);
  const overdue = item.status === 'overdue';
  return (
    <div style={{
      minWidth: 144, maxWidth: 168, flexShrink: 0,
      padding: '10px 12px', borderRadius: R.md,
      background: T.surface, border: `1px solid ${overdue ? hue : T.border}`,
      position: 'relative', display: 'flex', flexDirection: 'column', gap: 4,
    }}>
      <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0,
        width: 3, background: hue, borderTopLeftRadius: R.md, borderBottomLeftRadius: R.md }} />
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, paddingLeft: 6 }}>
        <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fg,
          fontSize: 13, fontWeight: 600, lineHeight: 1.2,
          whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', flex: 1 }}>
          {item.name}
        </span>
        <PinGlyph T={T} size={10} />
      </div>
      <div style={{ paddingLeft: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ ...TYPE.mono, fontFamily: MONO,
          color: overdue ? hue : T.fgSubtle, fontSize: 11 }}>
          {item.behaviors.includes('list')
            ? `${item.children} items`
            : fmtAgo(item.lastH, item.lastDays)}
          {item.threshold && !item.behaviors.includes('list')
            ? ` / ${fmtThresh(item.threshold)}` : ''}
        </span>
        {overdue && <span style={{ ...TYPE.micro, fontFamily: FONT, color: hue,
          fontSize: 9.5, letterSpacing: 0.4 }}>OVERDUE</span>}
      </div>
    </div>
  );
}

// ─── Row variant w/ pin glyph (for lists/Today) ────────────────

function PinnedAwareRow({ T, item }) {
  const hue = itemHue(item, T);
  const overdue = item.status === 'overdue';
  const isList = item.behaviors.includes('list');
  const showCount = item.goal && item.count != null;
  const done = item.status === 'done';

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 12,
      padding: '12px 16px', borderBottom: `1px solid ${T.divider}`,
      background: T.surface, position: 'relative',
    }}>
      <div style={{ width: 4, alignSelf: 'stretch', background: hue,
        borderRadius: 2, marginRight: 4 }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {item.pinned && <PinGlyph T={T} size={10} />}
          <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fg }}>{item.name}</span>
          {item.behaviors.slice(0,2).map(b => (
            <BehaviorChip key={b} T={T} behavior={b} />
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 2, alignItems: 'center' }}>
          <span style={{ ...TYPE.mono, fontFamily: MONO,
            color: overdue ? hue : T.fgSubtle }}>
            {isList ? `${item.children} items` : fmtAgo(item.lastH, item.lastDays)}
            {!isList && (item.threshold ? ` / ${fmtThresh(item.threshold)}` : '')}
          </span>
        </div>
      </div>
      {showCount ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <div style={{ textAlign: 'right' }}>
            <div style={{ ...TYPE.mono, fontFamily: MONO, color: T.fg, fontSize: 14 }}>
              {item.count}<span style={{ color: T.fgSubtle }}>/{item.goal.target}</span>
            </div>
          </div>
          <div style={{
            width: 36, height: 36, borderRadius: R.pill,
            background: hue, color: '#fff',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            fontSize: 18, fontWeight: 400,
          }}>+</div>
        </div>
      ) : isList ? (
        <span style={{ color: T.fgFaint, fontSize: 18 }}>›</span>
      ) : (
        <div style={{
          width: 36, height: 36, borderRadius: R.pill,
          background: done ? T.teal : overdue ? hue : 'transparent',
          border: `1.5px solid ${done ? T.teal : overdue ? hue : T.borderStrong}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: done ? '#fff' : T.fgSubtle, fontSize: 16,
        }}>{done ? '✓' : <span style={{ width: 8, height: 8, borderRadius: 4,
          background: T.fgFaint, display: 'block' }} />}</div>
      )}
    </div>
  );
}

// ─── Identity zone with pin button ─────────────────────────────

function PinAwareIdentityZone({ T, item, editing, pinned }) {
  const hue = item.hue ? T[item.hue] : T.teal;
  return (
    <div style={{ padding: '20px 20px 14px', background: T.surface,
      borderBottom: `1px solid ${T.border}`, position: 'relative' }}>
      <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0,
        width: 4, background: hue }} />

      {item.behaviors && (
        <div style={{ display: 'flex', gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
          {item.behaviors.map(b => <BehaviorChip key={b} T={T} behavior={b} />)}
          {item.detailedTrack && (
            <span style={{
              ...TYPE.micro, fontFamily: FONT, color: T.teal,
              padding: '2px 8px', borderRadius: R.pill,
              background: T.tealSoft, border: `1px solid ${T.teal + '44'}`,
              letterSpacing: 0.4,
            }}>◐ DETAILED TRACK</span>
          )}
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ ...TYPE.title, fontFamily: FONT, color: T.fg,
            fontSize: 24, lineHeight: 1.15,
            display: 'flex', alignItems: 'center', gap: 8 }}>
            <span>{item.name}</span>
            {pinned && <span style={{ color: T.amber, fontSize: 18 }}>◆</span>}
          </div>
          {item.sub && (
            <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
              marginTop: 4, lineHeight: 1.4 }}>{item.sub}</div>
          )}
        </div>
        <PinButton T={T} on={pinned} />
        <span style={{ ...TYPE.caption, fontFamily: FONT,
          color: editing ? T.teal : T.fgSubtle, fontSize: 13,
          padding: '4px 10px', borderRadius: R.pill,
          border: `1px solid ${editing ? T.teal : T.borderStrong}`,
          background: editing ? T.tealSoft : 'transparent',
        }}>{editing ? '✓ Done' : 'Edit'}</span>
      </div>

      {item.labels && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
          {item.labels.map(l => <LabelChip key={l.name} T={T} label={l} />)}
        </div>
      )}
      {item.lists && item.lists.length > 0 && (
        <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
          marginTop: 12, display: 'flex', alignItems: 'center', gap: 4 }}>
          <span>in</span>
          {item.lists.map((l, i) => (
            <React.Fragment key={l}>
              <span style={{ color: T.indigo, fontWeight: 500 }}>{l}</span>
              {i < item.lists.length - 1 && <span style={{ color: T.fgFaint }}>·</span>}
            </React.Fragment>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── ChecklistTile ─────────────────────────────────────────────

const SAMPLE_CHECKLIST = [
  { id: 'c1', text: 'BP cuff in bag',          done: true  },
  { id: 'c2', text: 'List of current meds',    done: true  },
  { id: 'c3', text: 'Insurance card',          done: true  },
  { id: 'c4', text: 'Print lab order if email failed', done: false },
  { id: 'c5', text: 'Note on joint pain since switch', done: false },
  { id: 'c6', text: 'Ask about derm referral wait',    done: false },
  { id: 'c7', text: 'Confirm fasting before bloodwork', done: false },
];

const SAMPLE_CHECKLIST_PACKING = [
  { id: 'p1', text: 'Passports',               done: true  },
  { id: 'p2', text: 'Adapters · EU + UK',      done: true  },
  { id: 'p3', text: 'Sunscreen',               done: false },
  { id: 'p4', text: 'Aiden\'s plush dragon',   done: false },
  { id: 'p5', text: 'Hiking shoes',            done: false },
];

function ChecklistTile({ T, items = SAMPLE_CHECKLIST, label = 'Checklist',
  editing, hue = 'slate', maxRows }) {
  const done = items.filter(i => i.done).length;
  const total = items.length;
  const accent = T[hue];
  const visible = maxRows ? items.slice(0, maxRows) : items;
  const truncated = maxRows && items.length > maxRows;

  return (
    <Tile T={T} label={label} accent={accent}
      hint={`${done}/${total}`} action={editing ? null : 'Add item'} editing={editing}>
      {/* progress bar */}
      <div style={{ height: 3, background: T.divider, borderRadius: 2,
        marginTop: 2, marginBottom: 10 }}>
        <div style={{ width: `${(done / Math.max(1, total)) * 100}%`,
          height: '100%', background: accent, borderRadius: 2 }} />
      </div>

      <div style={{ display: 'grid', gap: 2 }}>
        {visible.map(it => (
          <div key={it.id} style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '8px 0', borderTop: `1px solid ${T.divider}`,
            opacity: it.done ? 0.55 : 1,
          }}>
            {editing && (
              <span style={{ color: T.fgFaint, fontSize: 12,
                cursor: 'grab', lineHeight: 1 }}>⋮⋮</span>
            )}
            <div style={{
              width: 20, height: 20, borderRadius: 4, flexShrink: 0,
              background: it.done ? accent : 'transparent',
              border: `1.5px solid ${it.done ? accent : T.borderStrong}`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#fff', fontSize: 13, lineHeight: 1,
            }}>{it.done ? '✓' : ''}</div>
            <span style={{ ...TYPE.body, fontFamily: FONT,
              color: it.done ? T.fgSubtle : T.fg, fontSize: 14,
              textDecoration: it.done ? 'line-through' : 'none', flex: 1,
              textDecorationColor: T.fgFaint }}>
              {it.text}
            </span>
            {editing && (
              <span style={{ color: T.fgFaint, fontSize: 12 }}>✕</span>
            )}
          </div>
        ))}
        {truncated && (
          <div style={{ padding: '8px 0', borderTop: `1px solid ${T.divider}`,
            ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12 }}>
            +{items.length - maxRows} more
          </div>
        )}
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10,
          padding: '8px 0', borderTop: `1px solid ${T.divider}`,
        }}>
          <div style={{
            width: 20, height: 20, borderRadius: 4, flexShrink: 0,
            background: 'transparent', border: `1px dashed ${T.borderStrong}`,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: T.fgFaint, fontSize: 14,
          }}>+</div>
          <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
            fontSize: 13 }}>Add item</span>
        </div>
      </div>
    </Tile>
  );
}

// ─── Updated Add-tile sheet w/ Checklist promoted ──────────────

function AddTileSheetV2({ T }) {
  const groups = [
    { label: 'Available now', items: [
      { id: 'goal',      name: 'Goal progress',     hint: 'X / target' },
      { id: 'checklist', name: 'Checklist',         hint: 'Sub-tasks, single per item', highlight: true, recommended: true },
      { id: 'note',      name: 'Note',              hint: 'Free text' },
      { id: 'people',    name: 'People',            hint: 'Tagged attendees' },
      { id: 'attach',    name: 'Attachments',       hint: 'Photos / files' },
    ]},
    { label: 'Already on this item', items: [
      { id: 'log',     name: 'Past logs',         hint: 'Already showing', added: true },
      { id: 'history', name: 'History strip',     hint: 'Already showing', added: true },
    ]},
    { label: 'Requires more setup', items: [
      { id: 'course',  name: 'Course progress',    hint: 'Add date-bounded behavior', locked: true },
      { id: 'fsum',    name: 'Field summary',      hint: 'Needs per-log fields',      locked: true },
      { id: 'lifet',   name: 'Lifetime aggregate', hint: 'For list parents only',     locked: true },
    ]},
  ];

  return (
    <AppShell T={T} fab={false} tabs={false}>
      <div style={{ position: 'relative', height: '100%', overflow: 'hidden' }}>
        <div style={{ opacity: 0.4, pointerEvents: 'none' }}>
          <PinAwareIdentityZone T={T} pinned item={{
            name: 'Doctor visit · May 8', hue: 'slate',
            sub: 'Annual physical, Dr. Patel',
            behaviors: ['note'],
            labels: [{ name: 'Health', color: 'crimson' }],
          }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, background: T.overlay }} />

        <div style={{
          position: 'absolute', left: 0, right: 0, bottom: 0,
          background: T.surface,
          borderTopLeftRadius: R.lg, borderTopRightRadius: R.lg,
          boxShadow: SHADOW.lg, maxHeight: '82%', overflow: 'auto',
        }}>
          <div style={{ display: 'flex', justifyContent: 'center', padding: '8px 0 4px' }}>
            <div style={{ width: 36, height: 4, borderRadius: 2, background: T.borderStrong }} />
          </div>
          <div style={{ padding: '4px 20px 14px' }}>
            <div style={{ ...TYPE.h2, fontFamily: FONT, color: T.fg }}>Add a tile</div>
            <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginTop: 2 }}>
              Reusable modules. Locked ones need a behavior or item type.
            </div>
          </div>

          {groups.map(g => (
            <div key={g.label}>
              <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
                letterSpacing: 0.6, padding: '6px 20px 4px' }}>
                {g.label.toUpperCase()}
              </div>
              <div style={{ background: T.surface,
                borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}` }}>
                {g.items.map((it, i) => (
                  <div key={it.id} style={{
                    padding: '12px 20px',
                    borderBottom: i === g.items.length - 1 ? 'none' : `1px solid ${T.divider}`,
                    display: 'flex', alignItems: 'center', gap: 12,
                    opacity: it.locked ? 0.55 : 1,
                    background: it.highlight ? T.tealSoft + '55' : T.surface,
                  }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14,
                        display: 'flex', alignItems: 'center', gap: 6 }}>
                        {it.name}
                        {it.recommended && (
                          <span style={{ ...TYPE.micro, fontFamily: FONT, color: T.teal,
                            padding: '1px 6px', borderRadius: R.pill,
                            background: T.tealSoft, border: `1px solid ${T.teal}44`,
                            letterSpacing: 0.3, fontSize: 9.5 }}>NEW</span>
                        )}
                      </div>
                      <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12, marginTop: 2 }}>
                        {it.hint}
                      </div>
                    </div>
                    {it.added ? (
                      <span style={{ ...TYPE.micro, fontFamily: FONT, color: T.teal, letterSpacing: 0.4 }}>ADDED</span>
                    ) : it.locked ? (
                      <span style={{ color: T.fgFaint, fontSize: 14 }}>🔒︎</span>
                    ) : (
                      <span style={{ ...TYPE.body, fontFamily: FONT, color: T.teal, fontSize: 13, fontWeight: 600 }}>+ Add</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
          <div style={{ height: 16 }} />
        </div>
      </div>
    </AppShell>
  );
}

// ─── Sample flavor compositions w/ checklist ───────────────────

function NoteWithChecklistFlavor({ T, editing }) {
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
        <PinAwareIdentityZone T={T} editing={editing} pinned item={{
          name: 'Doctor visit · May 8',
          sub: 'Annual physical, Dr. Patel',
          hue: 'slate',
          behaviors: ['note'],
          labels: [{ name: 'Health', color: 'crimson' }],
        }} />
        <div style={{ paddingTop: 12 }}>
          <ChecklistTile T={T} editing={editing} hue="slate" label="Prep · before visit"
            items={SAMPLE_CHECKLIST} />
          <NotesTile T={T} editing={editing} body={
`BP 118/76. Lab work ordered — fasting CMP, lipid, A1C.

Switched from generic ibuprofen to brand version, see if joint pain settles.

Dermatology referral for forearm spot.

Next visit: 6 months.`
          } />
          <PeopleTile T={T} editing={editing} role="Tagged" people={[
            { idx: 0, name: 'Dr Patel' },
            { idx: 4, name: 'Self' },
          ]} />
        </div>
      </div>
    </AppShell>
  );
}

function RoutineWithChecklistFlavor({ T, editing }) {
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
        <PinAwareIdentityZone T={T} editing={editing} item={{
          name: 'Lisbon trip · packing',
          sub: 'Departs Sat May 24',
          hue: 'plum',
          behaviors: ['scheduled', 'checklist'],
          labels: [{ name: 'Travel', color: 'sky' }, { name: 'Family', color: 'rose' }],
        }} />
        <div style={{ paddingTop: 12 }}>
          <NextUpTile T={T} hue="plum"
            when="Saturday · 05:00"
            countdown="10 days"
            secondary="Auto-pin 24h before departure" />
          <ChecklistTile T={T} editing={editing} hue="plum" label="Packing"
            items={SAMPLE_CHECKLIST_PACKING} />
        </div>
      </div>
    </AppShell>
  );
}

// ─── Today w/ pinned strip ─────────────────────────────────────

function TodayWithPins({ T }) {
  const pinned = PINNED_ITEMS();
  const rest = MOCK_ITEMS.filter(it => !it.pinned)
    .filter(it => TODAY_IDS.includes(it.id));
  return (
    <AppShell T={T} fab={false} tabs={false}>
      <div style={{ padding: '12px 8px 10px', display: 'flex', alignItems: 'center', gap: 4,
        borderBottom: `1px solid ${T.border}`, background: T.surface }}>
        <HeaderIcon T={T} glyph="☰" />
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8, paddingLeft: 4 }}>
          <div style={{ width: 8, height: 8, borderRadius: 4, background: T.amber }} />
          <div style={{ ...TYPE.h2, fontFamily: FONT, color: T.fg }}>Today</div>
        </div>
        <HeaderIcon T={T} glyph="⌕" />
        <HeaderIcon T={T} glyph="⋯" />
      </div>
      <div style={{ overflow: 'auto', height: 'calc(100% - 49px)' }}>
        <PinnedStrip T={T} items={pinned} />
        <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
          letterSpacing: 0.6, padding: '6px 16px 6px' }}>OVERDUE + DUE TODAY</div>
        <div style={{ background: T.surface,
          borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}` }}>
          {rest.slice(0, 6).map(it => <PinnedAwareRow key={it.id} T={T} item={it} />)}
        </div>
      </div>
    </AppShell>
  );
}

// Same idea inside a list-detail — the Medications list w/ a pinned member.
function ListDetailWithPins({ T }) {
  const members = ['i2', 'i3', 'i1'].map(findItem);
  const pinnedMembers = members.filter(m => m.pinned);
  return (
    <AppShell T={T} fab={false} tabs={false}>
      <div style={{ padding: '8px 8px', display: 'flex', alignItems: 'center', gap: 4,
        borderBottom: `1px solid ${T.border}`, background: T.surface }}>
        <HeaderIcon T={T} glyph="‹" />
        <div style={{ flex: 1 }} />
        <HeaderIcon T={T} glyph="◉" />
        <HeaderIcon T={T} glyph="⋯" />
      </div>
      <div style={{ overflow: 'auto', height: 'calc(100% - 49px)' }}>
        <PinAwareIdentityZone T={T} item={{
          name: 'Medications', sub: 'Rx and supplements', hue: 'indigo',
          behaviors: ['list'],
          labels: [{ name: 'Health', color: 'crimson' }],
          lists: ['Everyday'],
        }} />
        <PinnedStrip T={T} items={pinnedMembers} label="Pinned in list" />
        <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
          letterSpacing: 0.6, padding: '6px 16px 6px' }}>MEMBERS · {members.length}</div>
        <div style={{ background: T.surface,
          borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}` }}>
          {members.map(it => <PinnedAwareRow key={it.id} T={T} item={it} />)}
        </div>
      </div>
    </AppShell>
  );
}

// ─── Drawer w/ Pinned auto-promoted view ───────────────────────

function DrawerWithPinnedView({ T }) {
  const pinnedCount = PINNED_ITEMS().length;
  const localModules = [
    { id: 'core',   name: 'TilesApp',      hue: 'slate',  glyph: '◇',
      views: ['pinned','today','all','habits','notes','meds','overdue'] },
    { id: 'meals',  name: 'Meal planning', hue: 'olive',  glyph: '◇', isModule: true, views: ['meals'] },
  ];
  const localViews = [
    { id: 'pinned',  name: 'Pinned',      hint: `${pinnedCount} items`, hue: 'amber', glyph: '◆', amber: true },
    { id: 'today',   name: 'Today',       hint: 'Overdue + due today',  hue: 'amber',  glyph: '◐' },
    { id: 'all',     name: 'All items',   hint: '23 items',             hue: 'slate',  glyph: '☰' },
    { id: 'habits',  name: 'Habits',      hint: 'recurring',            hue: 'teal',   glyph: '↻' },
    { id: 'notes',   name: 'Notes',       hint: 'global',               hue: 'slate',  glyph: '✎' },
    { id: 'meds',    name: 'Medications', hint: '4 items',              hue: 'indigo', glyph: '☰' },
    { id: 'overdue', name: 'Overdue',     hint: 'past due',             hue: 'amber',  glyph: '!' },
  ];

  return (
    <AppShell T={T} fab={false} tabs={false}>
      <div style={{ position: 'relative', height: '100%', overflow: 'hidden' }}>
        <div style={{ opacity: 0.3, pointerEvents: 'none' }}>
          <TodayWithPins T={T} />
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
                    padding: '12px 16px',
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
                    const hue = T[vw.hue] || T.slate;
                    return (
                      <div key={vid} style={{
                        display: 'flex', alignItems: 'center', gap: 10,
                        padding: '9px 16px 9px 50px',
                        background: vw.amber ? T.amber + '12' : 'transparent',
                        position: 'relative',
                      }}>
                        {vw.amber && <div style={{ position: 'absolute', left: 0, top: 4, bottom: 4,
                          width: 3, background: T.amber, borderRadius: 2 }} />}
                        <div style={{ width: 14, color: hue, fontSize: 12, textAlign: 'center' }}>{vw.glyph}</div>
                        <div style={{ flex: 1, ...TYPE.body, fontFamily: FONT,
                          color: T.fg, fontSize: 13.5,
                          fontWeight: vw.amber ? 600 : 500 }}>{vw.name}</div>
                        <span style={{ ...TYPE.caption, fontFamily: FONT,
                          color: T.fgFaint, fontSize: 11 }}>{vw.hint}</span>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

// ─── Architecture / reasoning artboard ─────────────────────────

function PinChecklistArchMap({ T }) {
  return (
    <div style={{ background: T.bg, color: T.fg, height: '100%', overflow: 'auto',
      padding: 32, fontFamily: FONT, boxSizing: 'border-box' }}>
      <div style={{ ...TYPE.title, fontFamily: FONT, fontSize: 26 }}>Pinning · Checklist · two add-ons</div>
      <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
        marginTop: 4, maxWidth: 720, lineHeight: 1.5 }}>
        Both are item-level capabilities. Pin is a property (boolean on item). Checklist is a tile (modular, opt-in via Add-tile sheet). Neither changes the catalog architecture — pin works everywhere items are rendered, Checklist composes into any flavor.
      </div>

      <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
        letterSpacing: 0.6, margin: '24px 0 10px' }}>PIN · WHERE IT APPEARS</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
        <ArchCardPC T={T} hue={T.amber} title="Affordance · the ◆ button"
          rows={[
            'Lives in identity zone, left of Edit',
            'Always visible (not buried in ⋯)',
            'Filled amber = on · outline = off',
            'Long-press a row also toggles',
            'Tap toggles instantly, no confirm',
          ]} />
        <ArchCardPC T={T} hue={T.amber} title="Surfaces · top of Today + lists"
          rows={[
            'Pinned strip · horizontal scroll',
            'Mini cards w/ name + status + ◆',
            'Caps at 3 visible · +N overflow chip',
            'Same strip on list-detail screens',
            'Quiet when empty (hidden entirely)',
          ]} />
        <ArchCardPC T={T} hue={T.amber} title="Auto-promoted view"
          rows={[
            'Drawer "Pinned" view appears at ≥3',
            'Top of TilesApp core, above Today',
            'Same filter, just a different surface',
            'Demotes itself if you drop below 3',
            'User can pin-pin (pin the view too)',
          ]} />
      </div>

      <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
        letterSpacing: 0.6, margin: '26px 0 10px' }}>CHECKLIST · ADD-ON TILE</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <ArchCardPC T={T} hue={T.teal} title="What it is"
          rows={[
            'One tile = one checklist (single per item)',
            'N rows, each checkbox + text',
            'Header shows progress N/M',
            'Tile-level accent inherits from item',
            'Use a list-flavored item if you want subitems-as-items',
          ]} />
        <ArchCardPC T={T} hue={T.teal} title="Add path"
          rows={[
            'Promoted to top of Add-tile sheet',
            'Tagged NEW for discoverability',
            'Available on any item type',
            'No behavior requirement to add',
            'Reorder rows in edit mode (⋮⋮ handle)',
          ]} />
      </div>

      <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
        letterSpacing: 0.6, margin: '26px 0 10px' }}>RULE OF THUMB · CHECKLIST VS LIST</div>
      <div style={{ background: T.surface, padding: 14, borderRadius: R.md,
        border: `1px solid ${T.border}`, ...TYPE.caption, fontFamily: FONT,
        color: T.fgMuted, fontSize: 13, lineHeight: 1.6 }}>
        <strong style={{ color: T.fg }}>Checklist tile</strong> · when sub-items are <em>just text</em> and exist only inside their parent (packing list, doctor-visit prep, errand sub-tasks).
        <br/>
        <strong style={{ color: T.fg }}>List flavor item</strong> · when sub-items are <em>real items</em> with their own behaviors, logs, or labels (Medications, Chores, Ear infections). Use a list and put a Notes tile on the parent if you want commentary.
      </div>
    </div>
  );
}

function ArchCardPC({ T, hue, title, rows }) {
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
            lineHeight: 1.4 }}>· {r}</div>
        ))}
      </div>
    </div>
  );
}

Object.assign(window, {
  PinButton, PinGlyph, PinnedStrip, PinnedMiniCard, PinnedAwareRow,
  PinAwareIdentityZone, ChecklistTile, SAMPLE_CHECKLIST, SAMPLE_CHECKLIST_PACKING,
  AddTileSheetV2, NoteWithChecklistFlavor, RoutineWithChecklistFlavor,
  TodayWithPins, ListDetailWithPins, DrawerWithPinnedView,
  PinChecklistArchMap, PINNED_ITEMS,
});
