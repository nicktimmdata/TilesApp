// Shared TilesApp components — the actual reusable design system.
// Every artboard imports from here so the three directions are remixes
// of the same primitives, not parallel reinventions.

const findItem = (id) => MOCK_ITEMS.find(x => x.id === id);

// primary hue for an item — first behavior wins, except 'alertable' takes
// over when status is overdue (the warning is the most important signal)
const itemHue = (item, T) => {
  if (item.status === 'overdue') return T.amber;
  const primary = item.behaviors.find(b => b !== 'countable') || item.behaviors[0];
  return T[BEHAVIOR_HUE[primary]] || T.slate;
};
const itemSoftHue = (item, T) => {
  if (item.status === 'overdue') return T.amberSoft;
  const primary = item.behaviors.find(b => b !== 'countable') || item.behaviors[0];
  return T[BEHAVIOR_HUE[primary] + 'Soft'] || T.slateSoft;
};

// ── App chrome ─────────────────────────────────────────────────
function AppShell({ T, children, title, subtitle, fab=true, tabs=true }) {
  return (
    <div style={{ height: '100%', background: T.bg, color: T.fg, fontFamily: FONT,
      display: 'flex', flexDirection: 'column' }}>
      {title && (
        <div style={{ padding: '20px 20px 12px' }}>
          <div style={{ ...TYPE.title, fontSize: 26, fontFamily: FONT, color: T.fg, letterSpacing: -0.4 }}>{title}</div>
          {subtitle && <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginTop: 2 }}>{subtitle}</div>}
        </div>
      )}
      <div style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>{children}</div>
      {fab && <Fab T={T} />}
      {tabs && <BottomTabs T={T} />}
    </div>
  );
}

function BottomTabs({ T, active='today' }) {
  const items = [
    { id: 'today',  label: 'Today',  glyph: '◐' },
    { id: 'lists',  label: 'Lists',  glyph: '☰' },
    { id: 'scan',   label: 'Scan',   glyph: '◉' },
    { id: 'history',label: 'History',glyph: '◷' },
    { id: 'me',     label: 'Me',     glyph: '◎' },
  ];
  return (
    <div style={{ borderTop: `1px solid ${T.border}`, background: T.surface,
      display: 'grid', gridTemplateColumns: 'repeat(5,1fr)',
      paddingBottom: 4 }}>
      {items.map(t => {
        const on = t.id === active;
        return (
          <div key={t.id} style={{ padding: '10px 0 8px', textAlign: 'center',
            color: on ? T.teal : T.fgSubtle }}>
            <div style={{ fontSize: 18, lineHeight: 1, marginBottom: 4, fontWeight: 500 }}>{t.glyph}</div>
            <div style={{ ...TYPE.micro, fontFamily: FONT, color: on ? T.teal : T.fgFaint }}>{t.label.toUpperCase()}</div>
          </div>
        );
      })}
    </div>
  );
}

function Fab({ T }) {
  return (
    <div style={{ position: 'absolute', right: 16, bottom: 16,
      width: 52, height: 52, borderRadius: R.lg,
      background: T.teal, color: '#fff',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 28, fontWeight: 300, lineHeight: 1, boxShadow: SHADOW.md }}>+</div>
  );
}

// ── Tile (square, 2-column) ────────────────────────────────────
function Tile({ T, item, flipped=false }) {
  const hue = itemHue(item, T);
  const soft = itemSoftHue(item, T);
  const overdue = item.status === 'overdue';
  const done = item.status === 'done';
  const isList = item.behaviors.includes('list');
  const showCount = item.goal && item.count != null;

  if (flipped) return <TileBack T={T} item={item} />;

  return (
    <div style={{
      aspectRatio: '1 / 1', background: T.surface,
      border: `1px solid ${overdue ? hue : T.border}`,
      borderRadius: R.md, padding: 12,
      display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
      position: 'relative', overflow: 'hidden',
    }}>
      {/* color bar — left edge, behavior identity */}
      <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: 3, background: hue }} />

      {/* corner glyph — secondary behavior signal */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
        <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, paddingLeft: 4 }}>
          {item.name}
        </div>
        {overdue && <Dot T={T} color={hue} pulse />}
        {done && <Check T={T} color={T.teal} />}
        {isList && !overdue && !done && <Glyph T={T} color={T.fgSubtle}>☰</Glyph>}
      </div>

      {/* main metric */}
      <div style={{ paddingLeft: 4 }}>
        {showCount ? (
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
            <span style={{ ...TYPE.monoBig, fontFamily: MONO, color: hue }}>{item.count}</span>
            <span style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgSubtle }}>/ {item.goal.target}</span>
          </div>
        ) : isList ? (
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
            <span style={{ ...TYPE.monoBig, fontFamily: MONO, color: hue }}>{item.children}</span>
            <span style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgSubtle }}>items</span>
          </div>
        ) : (
          <div>
            <div style={{ ...TYPE.monoBig, fontFamily: MONO, color: overdue ? hue : T.fg }}>
              {fmtAgo(item.lastH, item.lastDays)}
            </div>
            <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgFaint, marginTop: 2 }}>
              {overdue ? 'OVERDUE' : 'AGO'}
            </div>
          </div>
        )}
      </div>

      {/* progress sliver for goal items */}
      {showCount && (
        <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, background: T.divider }}>
          <div style={{ height: '100%', width: `${Math.min(100, (item.count / item.goal.target) * 100)}%`,
            background: hue }} />
        </div>
      )}
    </div>
  );
}

function TileBack({ T, item }) {
  const hue = itemHue(item, T);
  return (
    <div style={{
      aspectRatio: '1 / 1', background: T.fg, color: T.surface,
      borderRadius: R.md, padding: 12,
      display: 'flex', flexDirection: 'column', justifyContent: 'space-between',
      position: 'relative', overflow: 'hidden',
    }}>
      <div>
        <div style={{ ...TYPE.micro, fontFamily: FONT, color: 'rgba(255,255,255,0.5)' }}>STATS · 7D</div>
        <div style={{ ...TYPE.body, fontFamily: FONT, color: '#fff', marginTop: 4 }}>{item.name}</div>
      </div>
      {/* sparkline */}
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 28 }}>
        {[0.4,0.7,0.5,0.9,1,0.6,0.8].map((v,i) => (
          <div key={i} style={{ flex: 1, height: `${v*100}%`, background: hue, borderRadius: 1, opacity: 0.6 + v*0.4 }} />
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <div style={{ ...TYPE.monoBig, fontFamily: MONO, fontSize: 22, color: hue }}>4.3</div>
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: 'rgba(255,255,255,0.5)' }}>AVG / DAY</div>
        </div>
        <div style={{ textAlign: 'right' }}>
          <div style={{ ...TYPE.mono, fontFamily: MONO, color: '#fff' }}>5/7</div>
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: 'rgba(255,255,255,0.5)' }}>DAYS HIT</div>
        </div>
      </div>
    </div>
  );
}

// ── Row variant ────────────────────────────────────────────────
function Row({ T, item, showLabels=true }) {
  const hue = itemHue(item, T);
  const overdue = item.status === 'overdue';
  const done = item.status === 'done';
  const isList = item.behaviors.includes('list');
  const showCount = item.goal && item.count != null;

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 12,
      padding: '12px 16px', borderBottom: `1px solid ${T.divider}`,
      background: T.surface, position: 'relative',
    }}>
      <div style={{ width: 4, alignSelf: 'stretch', background: hue, borderRadius: 2, marginRight: 4 }} />

      {/* primary */}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fg }}>{item.name}</span>
          {showLabels && item.behaviors.slice(0,2).map(b => (
            <BehaviorChip key={b} T={T} behavior={b} />
          ))}
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 2, alignItems: 'center' }}>
          <span style={{ ...TYPE.mono, fontFamily: MONO, color: overdue ? hue : T.fgSubtle }}>
            {isList ? `${item.children} items` : fmtAgo(item.lastH, item.lastDays)}
            {!isList && (item.threshold ? ` / ${fmtThresh(item.threshold)}` : '')}
          </span>
          {item.person != null && <PersonDot T={T} idx={item.person} />}
        </div>
      </div>

      {/* trailing */}
      {showCount ? (
        <CountStepper T={T} item={item} />
      ) : isList ? (
        <Glyph T={T} color={T.fgFaint} size={18}>›</Glyph>
      ) : (
        <TapButton T={T} hue={hue} done={done} overdue={overdue} />
      )}
    </div>
  );
}

function TapButton({ T, hue, done, overdue }) {
  const fill = done ? T.teal : overdue ? hue : 'transparent';
  const border = done ? T.teal : overdue ? hue : T.borderStrong;
  const glyph = done ? '✓' : '';
  return (
    <div style={{
      width: 36, height: 36, borderRadius: R.pill, background: fill,
      border: `1.5px solid ${border}`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      color: done ? '#fff' : T.fgSubtle, fontSize: 16,
    }}>{glyph || <span style={{ width: 8, height: 8, borderRadius: 4, background: T.fgFaint, display: 'block' }} />}</div>
  );
}

function CountStepper({ T, item }) {
  const hue = itemHue(item, T);
  const pct = Math.min(100, (item.count / item.goal.target) * 100);
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div style={{ textAlign: 'right' }}>
        <div style={{ ...TYPE.mono, fontFamily: MONO, color: T.fg, fontSize: 14 }}>
          {item.count}<span style={{ color: T.fgSubtle }}>/{item.goal.target}</span>
        </div>
        <div style={{ width: 56, height: 3, background: T.divider, borderRadius: 2, marginTop: 4 }}>
          <div style={{ width: `${pct}%`, height: '100%', background: hue, borderRadius: 2 }} />
        </div>
      </div>
      <div style={{
        width: 36, height: 36, borderRadius: R.pill,
        background: hue, color: '#fff',
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 18, fontWeight: 400,
      }}>+</div>
    </div>
  );
}

// ── Atoms ──────────────────────────────────────────────────────
function BehaviorChip({ T, behavior }) {
  const hueKey = BEHAVIOR_HUE[behavior];
  const meta = BEHAVIOR_META[behavior];
  if (!meta) return null;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 3,
      padding: '1px 6px', borderRadius: R.sm,
      background: T[hueKey + 'Soft'], color: T[hueKey],
      ...TYPE.micro, fontFamily: FONT,
    }}>{meta.label}</span>
  );
}

function PersonDot({ T, idx, size=14 }) {
  const isDark = T === TOKENS.dark;
  const palette = isDark ? PEOPLE.dark : PEOPLE.light;
  const initials = ['J','M','K','S','A'];
  return (
    <div style={{
      width: size, height: size, borderRadius: size/2,
      background: palette[idx], color: '#fff',
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      fontSize: size * 0.55, fontFamily: FONT, fontWeight: 600,
      letterSpacing: 0,
    }}>{initials[idx]}</div>
  );
}

function Dot({ T, color, pulse }) {
  return (
    <div style={{
      width: 8, height: 8, borderRadius: 4, background: color,
      boxShadow: pulse ? `0 0 0 3px ${color}33` : 'none',
    }} />
  );
}

function Check({ T, color }) {
  return (
    <div style={{
      width: 16, height: 16, borderRadius: 8, background: color,
      color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 10, lineHeight: 1,
    }}>✓</div>
  );
}

function Glyph({ T, color, size=14, children }) {
  return <span style={{ color, fontSize: size, lineHeight: 1, fontWeight: 500 }}>{children}</span>;
}

// ── Section header (used in lists/dashboard) ──────────────────
function SectionHead({ T, label, count, accent }) {
  return (
    <div style={{ padding: '16px 20px 8px', display: 'flex', alignItems: 'baseline', gap: 8 }}>
      <span style={{ ...TYPE.micro, fontFamily: FONT, color: accent || T.fgSubtle }}>
        {label.toUpperCase()}
      </span>
      {count != null && <span style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgFaint, fontSize: 11 }}>{count}</span>}
      <div style={{ flex: 1, height: 1, background: T.divider }} />
    </div>
  );
}

Object.assign(window, {
  AppShell, BottomTabs, Fab,
  Tile, TileBack, Row, TapButton, CountStepper,
  BehaviorChip, PersonDot, Dot, Check, Glyph, SectionHead,
  findItem, itemHue, itemSoftHue,
});
