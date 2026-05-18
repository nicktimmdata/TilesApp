// Canonical dashboard direction: Direction 2 · Dense Rows.
// list view, info-rich, label/timer/avatar inline. "Row per item."
//
// D1 Quiet Grid + D3 Mixed Board were exploration variants;
// locked out 2026-05-18 via conversation-design-rework-plan
// (D2 already canonical in TilesApp Theming.html v3 + M1
// Reconciliation.html). Only D2 remains.

function D2Dashboard({ T }) {
  const items = TODAY_IDS.map(findItem);
  const overdue = items.filter(i => i.status === 'overdue');
  const today = items.filter(i => i.status !== 'overdue');
  return (
    <AppShell T={T} title="Today" subtitle="12 active · 1 overdue">
      <div style={{ overflow: 'auto', height: '100%', paddingBottom: 80 }}>
        {overdue.length > 0 && <>
          <SectionHead T={T} label="Overdue" count={overdue.length} accent={T.amber} />
          <div style={{ background: T.surface, borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}` }}>
            {overdue.map(i => <Row key={i.id} T={T} item={i} />)}
          </div>
        </>}
        <SectionHead T={T} label="Up Now" count={today.length} />
        <div style={{ background: T.surface, borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}` }}>
          {today.map(i => <Row key={i.id} T={T} item={i} />)}
        </div>
      </div>
    </AppShell>
  );
}

function D2ListView({ T }) {
  const list = findItem('i11'); // Trip packing (checklist)
  return (
    <AppShell T={T} fab={false}>
      <div style={{ padding: '8px 16px 12px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
          <Glyph T={T} color={T.fgSubtle} size={18}>‹</Glyph>
          <BehaviorChip T={T} behavior="checklist" />
          <BehaviorChip T={T} behavior="list" />
        </div>
        <div style={{ ...TYPE.title, fontFamily: FONT, color: T.fg }}>{list.name}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 6 }}>
          <div style={{ flex: 1, height: 4, background: T.divider, borderRadius: 2 }}>
            <div style={{ width: `${(list.done/list.children)*100}%`, height: '100%', background: T.slate, borderRadius: 2 }} />
          </div>
          <span style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgSubtle }}>{list.done}/{list.children}</span>
        </div>
      </div>
      <div style={{ overflow: 'auto', height: 'calc(100% - 100px)' }}>
        <div style={{ background: T.surface, borderTop: `1px solid ${T.border}` }}>
          {[
            { name: 'Passport',     done: true },
            { name: 'Toothbrush',   done: true },
            { name: 'Charger',      done: true },
            { name: 'Sunscreen',    done: false, sub: 'banana peppers · 3d ago' },
            { name: 'Headphones',   done: false },
            { name: 'Water bottle', done: false },
            { name: 'Snacks',       done: false },
          ].map((it, i) => <ChecklistRow key={i} T={T} item={it} />)}
        </div>
      </div>
    </AppShell>
  );
}

function ChecklistRow({ T, item }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12,
      padding: '14px 16px', borderBottom: `1px solid ${T.divider}` }}>
      <div style={{
        width: 22, height: 22, borderRadius: R.sm,
        background: item.done ? T.teal : 'transparent',
        border: `1.5px solid ${item.done ? T.teal : T.borderStrong}`,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        color: '#fff', fontSize: 13,
      }}>{item.done ? '✓' : ''}</div>
      <div style={{ flex: 1 }}>
        <div style={{ ...TYPE.body, fontFamily: FONT,
          color: item.done ? T.fgFaint : T.fg,
          textDecoration: item.done ? 'line-through' : 'none' }}>{item.name}</div>
        {item.sub && <div style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgSubtle, marginTop: 2 }}>{item.sub}</div>}
      </div>
      <Glyph T={T} color={T.fgFaint} size={16}>⋯</Glyph>
    </div>
  );
}

function D2Create({ T }) {
  return (
    <AppShell T={T} fab={false} tabs={false}>
      <div style={{ padding: '12px 16px 8px', display: 'flex', alignItems: 'center', gap: 12,
        borderBottom: `1px solid ${T.border}` }}>
        <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fgSubtle }}>Cancel</span>
        <div style={{ ...TYPE.h2, fontFamily: FONT, color: T.fg, flex: 1, textAlign: 'center' }}>New item</div>
        <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fgFaint, fontWeight: 600 }}>Save</div>
      </div>
      <div style={{ padding: '0', overflow: 'auto', height: 'calc(100% - 49px)' }}>
        <div style={{ background: T.surface, padding: '16px 20px', borderBottom: `1px solid ${T.border}` }}>
          <input style={{
            width: '100%', border: 'none', outline: 'none', background: 'transparent',
            ...TYPE.title, fontSize: 22, fontFamily: FONT, color: T.fg, padding: 0,
          }} defaultValue="" placeholder="Item name" />
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgFaint, marginTop: 4 }}>
            Tap to log resets the timer. Long-press to flip for stats.
          </div>
        </div>

        <RowField T={T} label="Behaviors" value="Habit · Alert" trailing="›" accent={T.teal} />
        <RowField T={T} label="Daily goal" value="3 doses" trailing="›" />
        <RowField T={T} label="Alert after" value="8 hours" trailing="›" accent={T.amber} />
        <RowField T={T} label="Lists" value="Medications, Everyday" trailing="›" accent={T.indigo} />
        <RowField T={T} label="Labels" trailing="+" />
        <RowField T={T} label="Assigned to" value="Jamie" trailing="›" person={0} />
        <RowField T={T} label="NFC tag" value="Not linked" trailing="◉ Scan" accent={T.fgSubtle} />

        <div style={{ padding: '20px 16px', ...TYPE.caption, fontFamily: FONT, color: T.fgFaint }}>
          Items are universal — a list is just an item with the “List” behavior. Combine behaviors freely.
        </div>
      </div>
    </AppShell>
  );
}

function RowField({ T, label, value, trailing, accent, person }) {
  return (
    <div style={{ background: T.surface, display: 'flex', alignItems: 'center',
      padding: '14px 20px', borderBottom: `1px solid ${T.divider}`, gap: 12 }}>
      <div style={{ flex: 1 }}>
        <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg }}>{label}</div>
        {value && <div style={{ ...TYPE.caption, fontFamily: FONT,
          color: accent || T.fgSubtle, marginTop: 2 }}>{value}</div>}
      </div>
      {person != null && <PersonDot T={T} idx={person} size={20} />}
      <Glyph T={T} color={T.fgFaint} size={16}>{trailing}</Glyph>
    </div>
  );
}

Object.assign(window, {
  D2Dashboard, D2ListView, D2Create,
});
