// Three direction artboards. Each direction is a remix of the same
// primitives in tiles-components.jsx — tokens unchanged, behavior unchanged.

// ─── DIRECTION 1: Quiet Grid ──────────────────────────────────────
// 2-col tiles, color-as-status, glanceable, calm.

function D1Dashboard({ T }) {
  const items = TODAY_IDS.map(findItem);
  const overdue = items.filter(i => i.status === 'overdue');
  const today   = items.filter(i => i.status !== 'overdue' && (i.goal || i.behaviors.includes('countable')));
  const longCycle = items.filter(i => i.status !== 'overdue' && !i.goal && !i.behaviors.includes('countable'));

  return (
    <AppShell T={T} title="Today" subtitle="Tuesday · May 5">
      <div style={{ overflow: 'auto', height: '100%', paddingBottom: 80 }}>
        {overdue.length > 0 && <>
          <SectionHead T={T} label="Overdue" count={overdue.length} accent={T.amber} />
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, padding: '0 16px' }}>
            {overdue.map(i => <Tile key={i.id} T={T} item={i} />)}
          </div>
        </>}
        <SectionHead T={T} label="Today" count={today.length} />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, padding: '0 16px' }}>
          {today.map(i => <Tile key={i.id} T={T} item={i} />)}
        </div>
        <SectionHead T={T} label="Long Cycle" count={longCycle.length} />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, padding: '0 16px' }}>
          {longCycle.map(i => <Tile key={i.id} T={T} item={i} />)}
        </div>
      </div>
    </AppShell>
  );
}

function D1ListView({ T }) {
  const list = findItem('i9'); // Everyday
  const members = ['i1','i2','i3','i4','i12','i10'].map(findItem);
  return (
    <AppShell T={T} fab={false}>
      <div style={{ padding: '8px 16px 16px', display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ width: 28, height: 28, borderRadius: R.sm, background: T.indigoSoft,
          color: T.indigo, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>☰</div>
        <div style={{ flex: 1 }}>
          <div style={{ ...TYPE.title, fontSize: 22, fontFamily: FONT, color: T.fg }}>{list.name}</div>
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle }}>{list.children} items · 5 active goals</div>
        </div>
        <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle, padding: '4px 8px',
          border: `1px solid ${T.border}`, borderRadius: R.sm }}>GRID</div>
      </div>
      <div style={{ overflow: 'auto', height: 'calc(100% - 70px)', paddingBottom: 16 }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, padding: '0 16px' }}>
          {members.map(i => <Tile key={i.id} T={T} item={i} />)}
        </div>
      </div>
    </AppShell>
  );
}

function D1Create({ T }) {
  return (
    <AppShell T={T} fab={false} tabs={false}>
      <div style={{ padding: '12px 16px 8px', display: 'flex', alignItems: 'center', gap: 12 }}>
        <Glyph T={T} color={T.fgSubtle} size={20}>‹</Glyph>
        <div style={{ ...TYPE.title, fontSize: 20, fontFamily: FONT, color: T.fg, flex: 1 }}>New item</div>
        <div style={{ ...TYPE.body, fontFamily: FONT, color: T.teal, fontWeight: 600 }}>Save</div>
      </div>
      <div style={{ padding: '8px 16px 16px', overflow: 'auto', height: 'calc(100% - 50px)' }}>
        <Field T={T} label="NAME">
          <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg }}>Amoxicillin<span style={{ color: T.teal, marginLeft: 1 }}>|</span></div>
        </Field>
        <Field T={T} label="BEHAVIORS" hint="Tap to toggle. Combine freely.">
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 6 }}>
            {['recurring_habit','alertable','scheduled','countable','checklist','list'].map(b => {
              const on = ['recurring_habit','alertable'].includes(b);
              const hue = T[BEHAVIOR_HUE[b]];
              return (
                <div key={b} style={{
                  padding: '6px 10px', borderRadius: R.sm,
                  background: on ? T[BEHAVIOR_HUE[b] + 'Soft'] : T.surface,
                  border: `1px solid ${on ? hue : T.border}`,
                  color: on ? hue : T.fgSubtle,
                  ...TYPE.caption, fontFamily: FONT,
                }}>{BEHAVIOR_META[b].label}</div>
              );
            })}
          </div>
        </Field>
        <Field T={T} label="GOAL · DAILY">
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
            <span style={{ ...TYPE.monoBig, fontFamily: MONO, color: T.fg, fontSize: 22 }}>3</span>
            <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle }}>doses / day</span>
          </div>
        </Field>
        <Field T={T} label="ALERT AFTER">
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
            <span style={{ ...TYPE.monoBig, fontFamily: MONO, color: T.amber, fontSize: 22 }}>8h</span>
            <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle }}>since last action</span>
          </div>
        </Field>
        <Field T={T} label="LISTS">
          <div style={{ display: 'flex', gap: 6, marginTop: 6 }}>
            <Pill T={T} on>Medications</Pill>
            <Pill T={T} on>Everyday</Pill>
            <Pill T={T}>+ Add</Pill>
          </div>
        </Field>
        <Field T={T} label="ASSIGNED TO">
          <div style={{ display: 'flex', gap: 8, marginTop: 6, alignItems: 'center' }}>
            <PersonDot T={T} idx={0} size={28} />
            <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fg }}>Jamie</span>
          </div>
        </Field>
      </div>
    </AppShell>
  );
}

function Field({ T, label, hint, children }) {
  return (
    <div style={{ padding: '14px 0', borderBottom: `1px solid ${T.divider}` }}>
      <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle, marginBottom: 4 }}>{label}</div>
      {children}
      {hint && <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgFaint, marginTop: 6 }}>{hint}</div>}
    </div>
  );
}

function Pill({ T, on, children }) {
  return (
    <div style={{
      padding: '5px 10px', borderRadius: R.pill,
      background: on ? T.indigoSoft : 'transparent',
      border: `1px solid ${on ? T.indigo : T.border}`,
      color: on ? T.indigo : T.fgSubtle,
      ...TYPE.caption, fontFamily: FONT,
    }}>{children}</div>
  );
}

// ─── DIRECTION 2: Dense Rows ──────────────────────────────────────
// list view, info-rich, label/timer/avatar inline. The "row per item"
// configuration the user mentioned.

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

// ─── DIRECTION 3: Mixed Board ─────────────────────────────────────
// featured tile + smaller tiles, day-planner feel. Most expressive of
// the three — leans into "tiles" as a metaphor.

function D3Dashboard({ T }) {
  const featured = findItem('i2'); // overdue antibiotic
  const water = findItem('i1');
  const small = ['i3','i4','i12','i10','i5','i7'].map(findItem);
  return (
    <AppShell T={T} title="Today">
      <div style={{ overflow: 'auto', height: '100%', paddingBottom: 80, padding: '0 16px' }}>
        {/* people row — single user but room for family */}
        <div style={{ display: 'flex', gap: 8, padding: '4px 0 16px' }}>
          <PersonChip T={T} idx={0} name="Jamie" active />
          <PersonChip T={T} idx={1} name="Morgan" />
          <PersonChip T={T} idx={2} name="Kai" />
          <PersonChip T={T} idx={null} name="All" />
        </div>

        {/* featured: overdue */}
        <FeaturedTile T={T} item={featured} />

        {/* primary metric: water */}
        <div style={{ marginTop: 10 }}>
          <BigCounter T={T} item={water} />
        </div>

        {/* mixed grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 10 }}>
          {small.map(i => <Tile key={i.id} T={T} item={i} />)}
        </div>
      </div>
    </AppShell>
  );
}

function PersonChip({ T, idx, name, active }) {
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 6,
      padding: '4px 10px 4px 4px', borderRadius: R.pill,
      background: active ? T.surface : 'transparent',
      border: `1px solid ${active ? T.borderStrong : 'transparent'}`,
    }}>
      {idx != null
        ? <PersonDot T={T} idx={idx} size={22} />
        : <div style={{ width: 22, height: 22, borderRadius: 11, border: `1px dashed ${T.fgFaint}` }} />}
      <span style={{ ...TYPE.caption, fontFamily: FONT, color: active ? T.fg : T.fgSubtle }}>{name}</span>
    </div>
  );
}

function FeaturedTile({ T, item }) {
  const hue = itemHue(item, T);
  return (
    <div style={{
      background: T.surface, borderRadius: R.md, padding: 16,
      border: `1px solid ${hue}`,
      position: 'relative', overflow: 'hidden',
    }}>
      <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: 4, background: hue }} />
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
            <BehaviorChip T={T} behavior="alertable" />
            <span style={{ ...TYPE.micro, fontFamily: FONT, color: hue }}>OVERDUE</span>
          </div>
          <div style={{ ...TYPE.title, fontSize: 20, fontFamily: FONT, color: T.fg }}>{item.name}</div>
          <div style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgSubtle, marginTop: 4 }}>
            last <span style={{ color: hue }}>{fmtAgo(item.lastH)}</span> ago · alert at {item.threshold}h
          </div>
        </div>
        <div style={{
          width: 56, height: 56, borderRadius: R.md, background: hue, color: '#fff',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
        }}>
          <div style={{ ...TYPE.mono, fontFamily: MONO, fontSize: 18, fontWeight: 600 }}>+1</div>
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: 'rgba(255,255,255,0.85)' }}>LOG</div>
        </div>
      </div>
    </div>
  );
}

function BigCounter({ T, item }) {
  const hue = itemHue(item, T);
  const pct = Math.min(100, (item.count / item.goal.target) * 100);
  return (
    <div style={{
      background: T.surface, borderRadius: R.md, padding: 16,
      border: `1px solid ${T.border}`, position: 'relative',
    }}>
      <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: 4, background: hue }} />
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
        <div>
          <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg }}>{item.name}</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginTop: 4 }}>
            <span style={{ ...TYPE.display, fontFamily: MONO, color: hue }}>{item.count}</span>
            <span style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgSubtle, fontSize: 16 }}>/ {item.goal.target}</span>
          </div>
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgFaint, marginTop: 4 }}>{fmtAgo(item.lastH)} AGO</div>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <StepperBtn T={T} hue={hue}>−</StepperBtn>
          <StepperBtn T={T} hue={hue} solid>+</StepperBtn>
        </div>
      </div>
      <div style={{ marginTop: 12, height: 6, background: T.divider, borderRadius: 3 }}>
        <div style={{ width: `${pct}%`, height: '100%', background: hue, borderRadius: 3 }} />
      </div>
    </div>
  );
}

function StepperBtn({ T, hue, solid, children }) {
  return (
    <div style={{
      width: 44, height: 44, borderRadius: R.md,
      background: solid ? hue : 'transparent',
      border: `1.5px solid ${hue}`,
      color: solid ? '#fff' : hue,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 22, fontWeight: 400,
    }}>{children}</div>
  );
}

function D3ListView({ T }) {
  const list = findItem('i8'); // Medications
  const members = ['i2','i3'].map(findItem);
  return (
    <AppShell T={T} fab={false}>
      <div style={{ padding: '8px 16px 16px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
          <Glyph T={T} color={T.fgSubtle} size={18}>‹</Glyph>
          <BehaviorChip T={T} behavior="list" />
          <span style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgFaint }}>2 BEHAVIORS</span>
        </div>
        <div style={{ ...TYPE.title, fontFamily: FONT, color: T.fg }}>Medications</div>
        <div style={{ display: 'flex', gap: 6, marginTop: 8 }}>
          <Pill T={T} on>Health</Pill>
          <Pill T={T}>Critical</Pill>
        </div>
      </div>
      <div style={{ overflow: 'auto', height: 'calc(100% - 130px)', padding: '0 16px 16px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          {members.map(i => <Tile key={i.id} T={T} item={i} />)}
        </div>
        <div style={{ marginTop: 16, padding: 14, background: T.surface, border: `1px dashed ${T.border}`,
          borderRadius: R.md, ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, textAlign: 'center' }}>
          + Add item to this list
        </div>
        <div style={{ marginTop: 24 }}>
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle, marginBottom: 8 }}>
            ROLLED UP · LAST 7 DAYS
          </div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 48,
            padding: 12, background: T.surface, borderRadius: R.md, border: `1px solid ${T.border}` }}>
            {[3,4,3,4,2,4,3].map((v,i) => (
              <div key={i} style={{ flex: 1, height: `${v*22}%`, background: T.teal, borderRadius: 2, opacity: 0.4 + v/10 }} />
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function D3Create({ T }) {
  return (
    <AppShell T={T} fab={false} tabs={false}>
      <div style={{ padding: '12px 16px 8px', display: 'flex', alignItems: 'center', gap: 12 }}>
        <Glyph T={T} color={T.fgSubtle} size={20}>×</Glyph>
        <div style={{ flex: 1 }} />
        <div style={{ ...TYPE.body, fontFamily: FONT, color: T.teal, fontWeight: 600 }}>Save</div>
      </div>
      <div style={{ padding: '8px 16px 16px', overflow: 'auto', height: 'calc(100% - 50px)' }}>
        <div style={{ ...TYPE.title, fontSize: 26, fontFamily: FONT, color: T.fg, padding: '8px 0' }}>
          Amoxicillin
          <span style={{ color: T.teal, fontWeight: 300, marginLeft: 2 }}>|</span>
        </div>
        <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgFaint, marginBottom: 16 }}>
          Optional notes…
        </div>

        {/* preview tile — live preview as you configure */}
        <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle, marginBottom: 6 }}>PREVIEW</div>
        <div style={{ width: 160 }}>
          <Tile T={T} item={{
            id: 'preview', name: 'Amoxicillin',
            behaviors: ['recurring_habit','alertable'],
            goal: { target: 3, period: 'day' }, count: 0, lastH: 0,
            status: 'idle',
          }} />
        </div>

        <div style={{ marginTop: 20 }}>
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle, marginBottom: 8 }}>BEHAVIORS</div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
            {[
              ['recurring_habit', true],
              ['alertable', true],
              ['scheduled', false],
              ['countable', false],
              ['checklist', false],
              ['list', false],
            ].map(([b, on]) => {
              const hue = T[BEHAVIOR_HUE[b]];
              const meta = BEHAVIOR_META[b];
              return (
                <div key={b} style={{
                  padding: 10, borderRadius: R.md,
                  background: on ? T[BEHAVIOR_HUE[b] + 'Soft'] : T.surface,
                  border: `1px solid ${on ? hue : T.border}`,
                  display: 'flex', alignItems: 'center', gap: 8,
                }}>
                  <div style={{ width: 24, height: 24, borderRadius: R.sm, background: hue,
                    color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 13 }}>{meta.glyph}</div>
                  <span style={{ ...TYPE.body, fontFamily: FONT, color: on ? hue : T.fg, fontSize: 14 }}>
                    {meta.label}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        <div style={{ marginTop: 20, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
          <Field T={T} label="GOAL">
            <div style={{ ...TYPE.monoBig, fontFamily: MONO, color: T.fg, fontSize: 22 }}>3<span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginLeft: 4 }}>/day</span></div>
          </Field>
          <Field T={T} label="ALERT">
            <div style={{ ...TYPE.monoBig, fontFamily: MONO, color: T.amber, fontSize: 22 }}>8h</div>
          </Field>
        </div>
      </div>
    </AppShell>
  );
}

Object.assign(window, {
  D1Dashboard, D1ListView, D1Create,
  D2Dashboard, D2ListView, D2Create,
  D3Dashboard, D3ListView, D3Create,
});
