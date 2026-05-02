// Item detail + Goal editor screens. Continues to use the same
// primitives from tiles-components.jsx — no new patterns, just deeper
// surfaces of the same system.

function ItemDetail({ T }) {
  const item = findItem('i2'); // Amoxicillin — overdue + multi-behavior, good showcase
  const hue = itemHue(item, T);

  return (
    <AppShell T={T} fab={false} tabs={false}>
      {/* top bar */}
      <div style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 12,
        borderBottom: `1px solid ${T.border}` }}>
        <Glyph T={T} color={T.fgSubtle} size={20}>‹</Glyph>
        <div style={{ flex: 1 }} />
        <Glyph T={T} color={T.fgSubtle} size={18}>◉</Glyph>
        <Glyph T={T} color={T.fgSubtle} size={18}>⋯</Glyph>
      </div>

      <div style={{ overflow: 'auto', height: 'calc(100% - 49px)' }}>
        {/* hero */}
        <div style={{ padding: '20px 20px 16px', background: T.surface,
          borderBottom: `1px solid ${T.border}`, position: 'relative' }}>
          <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: 4, background: hue }} />
          <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
            {item.behaviors.map(b => <BehaviorChip key={b} T={T} behavior={b} />)}
          </div>
          <div style={{ ...TYPE.title, fontFamily: FONT, color: T.fg, fontSize: 26 }}>{item.name}</div>
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginTop: 4 }}>
            500mg twice daily · for sinus infection
          </div>

          {/* primary status row */}
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 16, marginTop: 16 }}>
            <div style={{ flex: 1 }}>
              <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle }}>LAST ACTION</div>
              <div style={{ ...TYPE.monoBig, fontFamily: MONO, color: hue, fontSize: 32, marginTop: 2 }}>
                {fmtAgo(item.lastH)}
              </div>
              <div style={{ ...TYPE.micro, fontFamily: FONT, color: hue }}>OVERDUE · alert at {item.threshold}h</div>
            </div>
            <div style={{ flex: 1 }}>
              <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle }}>TODAY</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginTop: 2 }}>
                <span style={{ ...TYPE.monoBig, fontFamily: MONO, color: T.fg, fontSize: 32 }}>{item.count}</span>
                <span style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgSubtle }}>/ {item.goal.target}</span>
              </div>
              <div style={{ height: 4, background: T.divider, borderRadius: 2, marginTop: 6 }}>
                <div style={{ width: `${(item.count/item.goal.target)*100}%`, height: '100%',
                  background: hue, borderRadius: 2 }} />
              </div>
            </div>
          </div>

          {/* big tap-to-log */}
          <div style={{ marginTop: 16, padding: '14px 0', borderRadius: R.md,
            background: hue, color: '#fff', textAlign: 'center',
            ...TYPE.body, fontFamily: FONT, fontWeight: 600 }}>
            Tap to log dose · +1
          </div>
        </div>

        {/* meta facts */}
        <SectionHead T={T} label="Configuration" />
        <RowField T={T} label="Daily goal" value="3 doses" trailing="›" />
        <RowField T={T} label="Alert after" value="8 hours" accent={T.amber} trailing="›" />
        <RowField T={T} label="Lists" value="Medications · Everyday" trailing="›" accent={T.indigo} />
        <RowField T={T} label="Labels" value="Health · Critical" trailing="›" />
        <RowField T={T} label="Assigned to" value="Jamie" person={0} trailing="›" />
        <RowField T={T} label="NFC tag" value="◉ Linked · pillbox-lid" trailing="›" accent={T.teal} />

        {/* history */}
        <SectionHead T={T} label="History" count={12} />
        <div style={{ background: T.surface, borderTop: `1px solid ${T.border}`,
          borderBottom: `1px solid ${T.border}` }}>
          <HistoryRow T={T} time="9h ago" source="manual" relTime="07:12" note="morning dose" />
          <HistoryRow T={T} time="21h ago" source="nfc" relTime="Yesterday 19:30" />
          <HistoryRow T={T} time="1d ago" source="manual" relTime="Yesterday 08:01" />
          <HistoryRow T={T} time="1d ago" source="nfc" relTime="Yesterday 19:45" />
          <HistoryRow T={T} time="2d ago" source="widget" relTime="May 3 · 08:14" />
        </div>
      </div>
    </AppShell>
  );
}

function HistoryRow({ T, time, source, relTime, note }) {
  const sourceMeta = {
    manual: { label: 'Manual',  color: T.fgSubtle },
    nfc:    { label: 'NFC',     color: T.teal },
    widget: { label: 'Widget',  color: T.indigo },
  }[source];
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12,
      padding: '10px 16px', borderBottom: `1px solid ${T.divider}` }}>
      <div style={{
        width: 8, height: 8, borderRadius: 4, background: sourceMeta.color, flexShrink: 0,
      }} />
      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14 }}>{relTime}</span>
          <span style={{ ...TYPE.micro, fontFamily: FONT, color: sourceMeta.color }}>
            {sourceMeta.label.toUpperCase()}
          </span>
        </div>
        {note && <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle }}>{note}</div>}
      </div>
      <span style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgFaint, fontSize: 12 }}>{time}</span>
    </div>
  );
}

// ── Goal editor ─────────────────────────────────────────────────
function GoalEditor({ T }) {
  return (
    <AppShell T={T} fab={false} tabs={false}>
      <div style={{ padding: '12px 16px 8px', display: 'flex', alignItems: 'center', gap: 12,
        borderBottom: `1px solid ${T.border}` }}>
        <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fgSubtle }}>Cancel</span>
        <div style={{ ...TYPE.h2, fontFamily: FONT, color: T.fg, flex: 1, textAlign: 'center' }}>Goal</div>
        <div style={{ ...TYPE.body, fontFamily: FONT, color: T.teal, fontWeight: 600 }}>Save</div>
      </div>
      <div style={{ overflow: 'auto', height: 'calc(100% - 49px)', paddingBottom: 24 }}>
        {/* item context */}
        <div style={{ padding: '14px 16px', background: T.surface,
          borderBottom: `1px solid ${T.border}`, display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ width: 4, alignSelf: 'stretch', background: T.teal, borderRadius: 2 }} />
          <div style={{ flex: 1 }}>
            <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle }}>GOAL FOR</div>
            <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg }}>Water</div>
          </div>
        </div>

        {/* target */}
        <SectionHead T={T} label="Target" />
        <div style={{ background: T.surface, padding: '20px 16px', borderTop: `1px solid ${T.border}`,
          borderBottom: `1px solid ${T.border}` }}>
          <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 8 }}>
            <span style={{ ...TYPE.display, fontFamily: MONO, color: T.fg, fontSize: 56 }}>8</span>
            <span style={{ ...TYPE.title, fontFamily: FONT, color: T.fgSubtle }}>glasses</span>
          </div>
          <div style={{ display: 'flex', justifyContent: 'center', gap: 8, marginTop: 12 }}>
            {[1,2,4,6,8,10,12].map(n => (
              <div key={n} style={{
                width: 36, height: 36, borderRadius: R.sm,
                background: n === 8 ? T.teal : T.surface,
                border: `1px solid ${n === 8 ? T.teal : T.border}`,
                color: n === 8 ? '#fff' : T.fgSubtle,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                ...TYPE.mono, fontFamily: MONO,
              }}>{n}</div>
            ))}
          </div>
        </div>

        {/* period */}
        <SectionHead T={T} label="Period" />
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr 1fr', gap: 6,
          padding: '0 16px' }}>
          {['Day','Week','Month','Custom'].map((p, i) => {
            const on = p === 'Day';
            return (
              <div key={p} style={{
                padding: '12px 0', borderRadius: R.md,
                background: on ? T.surface : 'transparent',
                border: `1px solid ${on ? T.borderStrong : T.border}`,
                color: on ? T.fg : T.fgSubtle,
                ...TYPE.body, fontFamily: FONT, textAlign: 'center', fontSize: 14,
              }}>{p}</div>
            );
          })}
        </div>

        {/* direction */}
        <SectionHead T={T} label="Direction" />
        <div style={{ background: T.surface, borderTop: `1px solid ${T.border}`,
          borderBottom: `1px solid ${T.border}` }}>
          <DirectionRow T={T} on glyph="↑" label="Higher is better" hint="Water, exercise, doses taken" />
          <DirectionRow T={T} glyph="↓" label="Lower is better" hint="Coffees, screen time" />
        </div>

        {/* date bounds — the "Disney trip" override pattern */}
        <SectionHead T={T} label="Date bounds" />
        <RowField T={T} label="Starts" value="Today · May 5" trailing="›" />
        <RowField T={T} label="Ends" value="Never · default goal" trailing="›" accent={T.fgSubtle} />

        <div style={{ padding: '12px 16px 0' }}>
          <div style={{ padding: 12, background: T.tealSoft, borderRadius: R.md,
            ...TYPE.caption, fontFamily: FONT, color: T.teal, lineHeight: 1.4 }}>
            <strong style={{ display: 'block', marginBottom: 2 }}>Active-goal resolution</strong>
            For each (item, period), the goal whose direction favors it most wins among rows whose
            date window includes today. Set a temporary override (e.g. <span style={{ fontFamily: MONO }}>Disney = 12/day, ends May 14</span>) and it auto-deactivates when the trip ends.
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function DirectionRow({ T, on, glyph, label, hint }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12,
      padding: '14px 16px', borderBottom: `1px solid ${T.divider}` }}>
      <div style={{
        width: 32, height: 32, borderRadius: R.pill,
        background: on ? T.teal : T.surface,
        border: `1px solid ${on ? T.teal : T.border}`,
        color: on ? '#fff' : T.fgSubtle,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 18,
      }}>{glyph}</div>
      <div style={{ flex: 1 }}>
        <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14 }}>{label}</div>
        <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12 }}>{hint}</div>
      </div>
      {on && <div style={{ width: 18, height: 18, borderRadius: 9, background: T.teal,
        color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 11 }}>✓</div>}
    </div>
  );
}

// ── Density variants — show all 3 stacked so user can compare ───
function DensityVariants({ T }) {
  const items = ['i1','i2','i3','i4','i12'].map(findItem);
  return (
    <div style={{ background: T.bg, height: '100%', overflow: 'auto', padding: 16, fontFamily: FONT, color: T.fg, boxSizing: 'border-box' }}>
      <div style={{ ...TYPE.title, fontFamily: FONT, fontSize: 22 }}>Row density · 3 options</div>
      <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginBottom: 16 }}>
        Per-user preference. Group-by + density are the two main configurable axes.
      </div>

      <DensityHeader T={T}>Compact · 44px</DensityHeader>
      <div style={{ background: T.surface, borderRadius: R.md, border: `1px solid ${T.border}`, overflow: 'hidden' }}>
        {items.map(i => <CompactRow key={i.id} T={T} item={i} />)}
      </div>

      <DensityHeader T={T}>Standard · 56px</DensityHeader>
      <div style={{ background: T.surface, borderRadius: R.md, border: `1px solid ${T.border}`, overflow: 'hidden' }}>
        {items.map(i => <Row key={i.id} T={T} item={i} />)}
      </div>

      <DensityHeader T={T}>Comfortable · 68px</DensityHeader>
      <div style={{ background: T.surface, borderRadius: R.md, border: `1px solid ${T.border}`, overflow: 'hidden' }}>
        {items.map(i => <ComfortableRow key={i.id} T={T} item={i} />)}
      </div>
    </div>
  );
}

function DensityHeader({ T, children }) {
  return (
    <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle, margin: '20px 0 6px' }}>
      {String(children).toUpperCase()}
    </div>
  );
}

function CompactRow({ T, item }) {
  const hue = itemHue(item, T);
  const overdue = item.status === 'overdue';
  const showCount = item.goal && item.count != null;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, height: 44, padding: '0 12px',
      borderBottom: `1px solid ${T.divider}` }}>
      <div style={{ width: 3, alignSelf: 'stretch', margin: '8px 0', background: hue, borderRadius: 2 }} />
      <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, flex: 1, fontSize: 14 }}>{item.name}</span>
      <span style={{ ...TYPE.mono, fontFamily: MONO, color: overdue ? hue : T.fgSubtle, fontSize: 12 }}>
        {showCount ? `${item.count}/${item.goal.target}` : fmtAgo(item.lastH, item.lastDays)}
      </span>
    </div>
  );
}

function ComfortableRow({ T, item }) {
  const hue = itemHue(item, T);
  const overdue = item.status === 'overdue';
  const showCount = item.goal && item.count != null;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: '14px 16px',
      borderBottom: `1px solid ${T.divider}` }}>
      <div style={{ width: 4, alignSelf: 'stretch', background: hue, borderRadius: 2 }} />
      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 16 }}>{item.name}</span>
          {item.behaviors.slice(0,2).map(b => <BehaviorChip key={b} T={T} behavior={b} />)}
        </div>
        <div style={{ ...TYPE.mono, fontFamily: MONO, color: overdue ? hue : T.fgSubtle, marginTop: 4, fontSize: 13 }}>
          {showCount ? `${item.count} of ${item.goal.target} today` : `last ${fmtAgo(item.lastH, item.lastDays)}`}
          {item.threshold && !showCount ? ` · alert at ${fmtThresh(item.threshold)}` : ''}
        </div>
      </div>
      {showCount
        ? <CountStepper T={T} item={item} />
        : <TapButton T={T} hue={hue} done={item.status === 'done'} overdue={overdue} />}
    </div>
  );
}

// ── Group-by variants ──────────────────────────────────────────
function GroupByVariants({ T }) {
  return (
    <div style={{ background: T.bg, height: '100%', overflow: 'auto', padding: 16, fontFamily: FONT, color: T.fg, boxSizing: 'border-box' }}>
      <div style={{ ...TYPE.title, fontFamily: FONT, fontSize: 22 }}>Group-by</div>
      <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginBottom: 16 }}>
        Same items, different lenses. The grouping is just a render choice — items are graph nodes, not children.
      </div>

      <DensityHeader T={T}>By Behavior</DensityHeader>
      <Group T={T} title="Habit" hue={T.teal} count={3}>
        <CompactRow T={T} item={findItem('i1')} />
        <CompactRow T={T} item={findItem('i3')} />
        <CompactRow T={T} item={findItem('i4')} />
      </Group>
      <Group T={T} title="Alert" hue={T.amber} count={2}>
        <CompactRow T={T} item={findItem('i2')} />
        <CompactRow T={T} item={findItem('i7')} />
      </Group>

      <DensityHeader T={T}>By Person</DensityHeader>
      <Group T={T} title="Jamie" hue={PEOPLE.light[0]} count={4} avatar={0}>
        <CompactRow T={T} item={findItem('i1')} />
        <CompactRow T={T} item={findItem('i2')} />
      </Group>
      <Group T={T} title="Morgan" hue={PEOPLE.light[1]} count={2} avatar={1}>
        <CompactRow T={T} item={findItem('i7')} />
        <CompactRow T={T} item={findItem('i12')} />
      </Group>
    </div>
  );
}

function Group({ T, title, hue, count, avatar, children }) {
  return (
    <div style={{ marginBottom: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 4px' }}>
        {avatar != null
          ? <PersonDot T={T} idx={avatar} size={18} />
          : <div style={{ width: 8, height: 8, borderRadius: 4, background: hue }} />}
        <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fg, fontWeight: 600 }}>{title}</span>
        <span style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgFaint, fontSize: 12 }}>{count}</span>
        <div style={{ flex: 1 }} />
        <Glyph T={T} color={T.fgFaint} size={14}>⌃</Glyph>
      </div>
      <div style={{ background: T.surface, borderRadius: R.md, border: `1px solid ${T.border}`, overflow: 'hidden' }}>
        {children}
      </div>
    </div>
  );
}

// ── Widget surfaces ────────────────────────────────────────────
function WidgetShowcase({ T }) {
  return (
    <div style={{ background: T.bg, height: '100%', overflow: 'auto', padding: 16, fontFamily: FONT, color: T.fg, boxSizing: 'border-box' }}>
      <div style={{ ...TYPE.title, fontFamily: FONT, fontSize: 22 }}>Widget surfaces</div>
      <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginBottom: 16 }}>
        Same tile primitive, different containers. The Tile component renders identically in-app and in widgets.
      </div>

      <DensityHeader T={T}>Home-screen · 2×2</DensityHeader>
      <div style={{ width: 180 }}>
        <Tile T={T} item={findItem('i1')} />
      </div>

      <DensityHeader T={T}>Home-screen · 4×2 (featured)</DensityHeader>
      <div style={{ background: T.surface, borderRadius: R.md, border: `1px solid ${T.border}`, padding: 12 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ flex: 1 }}>
            <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.amber }}>OVERDUE</div>
            <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, marginTop: 2 }}>Amoxicillin</div>
            <div style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgSubtle, fontSize: 12, marginTop: 2 }}>9h ago · alert at 8h</div>
          </div>
          <div style={{ width: 44, height: 44, borderRadius: R.md, background: T.amber, color: '#fff',
            display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>+</div>
        </div>
      </div>

      <DensityHeader T={T}>Lock-screen · always-on</DensityHeader>
      <div style={{ background: '#000', color: '#fff', borderRadius: R.md, padding: 14,
        display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ width: 4, height: 30, background: T.amber, borderRadius: 2 }} />
        <div style={{ flex: 1 }}>
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: '#fff' }}>Amoxicillin</div>
          <div style={{ ...TYPE.mono, fontFamily: MONO, color: 'rgba(255,255,255,0.6)', fontSize: 11 }}>9h · OVERDUE</div>
        </div>
      </div>

      <DensityHeader T={T}>Quick-settings tile</DensityHeader>
      <div style={{ background: T.surface2, borderRadius: R.md, padding: '10px 12px',
        border: `1px solid ${T.border}`, display: 'inline-flex', alignItems: 'center', gap: 10, minWidth: 140 }}>
        <div style={{ width: 24, height: 24, borderRadius: R.sm, background: T.teal, color: '#fff',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13 }}>+</div>
        <div>
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fg, fontSize: 13 }}>Water</div>
          <div style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgSubtle, fontSize: 11 }}>5/8</div>
        </div>
      </div>

      <DensityHeader T={T}>Watch complication · circular</DensityHeader>
      <div style={{ width: 96, height: 96, borderRadius: 48, background: T.fg, color: '#fff',
        display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', position: 'relative' }}>
        <svg width="96" height="96" style={{ position: 'absolute', inset: 0 }}>
          <circle cx="48" cy="48" r="42" fill="none" stroke="rgba(255,255,255,0.15)" strokeWidth="6" />
          <circle cx="48" cy="48" r="42" fill="none" stroke={T.teal} strokeWidth="6"
            strokeDasharray={`${42 * 2 * Math.PI * 0.625} ${42 * 2 * Math.PI}`}
            transform="rotate(-90 48 48)" strokeLinecap="round" />
        </svg>
        <div style={{ ...TYPE.monoBig, fontFamily: MONO, color: '#fff', fontSize: 22, zIndex: 1 }}>5/8</div>
        <div style={{ ...TYPE.micro, fontFamily: FONT, color: 'rgba(255,255,255,0.6)', zIndex: 1 }}>WATER</div>
      </div>

      <DensityHeader T={T}>Notification</DensityHeader>
      <div style={{ background: T.surface, borderRadius: R.md, border: `1px solid ${T.border}`,
        padding: 12, display: 'flex', gap: 10 }}>
        <div style={{ width: 28, height: 28, borderRadius: R.sm, background: T.amberSoft,
          color: T.amber, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>!</div>
        <div style={{ flex: 1 }}>
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 11 }}>TILESAPP · NOW</div>
          <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14, marginTop: 2 }}>
            Amoxicillin overdue
          </div>
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12 }}>
            Last taken 9h ago · alert threshold is 8h
          </div>
          <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
            <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.teal, fontWeight: 600 }}>LOG NOW</div>
            <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontWeight: 600 }}>SNOOZE</div>
          </div>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { ItemDetail, GoalEditor, DensityVariants, GroupByVariants, WidgetShowcase });
