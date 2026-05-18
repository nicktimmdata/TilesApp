// Drawer variants — locked Direction C + a proposed refinement.
//
// The locked drawer (from nav.jsx) ships with Modules section + footer.
// The refinement adds:
//   • Saved Views section (2 seeded examples · S10 placeholder per user)
//   • User identity slot in the header (placeholder for M2 multi-user)
//   • Settings gear moved to its own row at the bottom instead of header
//
// Drop-in replacement for the locked Drawer body — same outer chrome.

const SAVED_VIEWS = [
  { id: 'sv1', name: 'Today',     hint: 'Overdue + due today', glyph: '◐', hue: 'amber',  seeded: true },
  { id: 'sv2', name: 'All items', hint: '23 items',            glyph: '☰', hue: 'slate',  seeded: true },
];

function DrawerRefined({ T, active = 'today', onPick }) {
  return (
    <Drawer T={T}>
      {/* identity slot · M2 placeholder, but visible so the shape exists */}
      <div style={{ padding: '18px 16px 14px', borderBottom: `1px solid ${T.border}`,
        display: 'flex', alignItems: 'center', gap: 10 }}>
        <div style={{ width: 36, height: 36, borderRadius: R.pill,
          background: T.surface2, color: T.fgMuted, border: `1px solid ${T.border}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          ...TYPE.caption, fontFamily: FONT, fontWeight: 600, fontSize: 13 }}>J</div>
        <div style={{ flex: 1 }}>
          <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14 }}>Jamie</div>
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
            fontSize: 11, marginTop: 2 }}>local · v0.1</div>
        </div>
      </div>

      <div style={{ flex: 1, overflow: 'auto' }}>
        {/* Saved Views — seeded with 2 examples until S10 lets users save their own */}
        <DrawerSection T={T} label="Saved views">
          {SAVED_VIEWS.map(v => {
            const isActive = v.id === active;
            const hue = T[v.hue] || T.slate;
            return (
              <div key={v.id} style={{
                display: 'flex', alignItems: 'center', gap: 12,
                padding: '10px 16px',
                background: isActive ? T.surface2 : 'transparent',
              }}>
                <span style={{ width: 18, color: hue, fontSize: 13, textAlign: 'center' }}>{v.glyph}</span>
                <div style={{ flex: 1 }}>
                  <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg,
                    fontSize: 14, fontWeight: isActive ? 600 : 500 }}>{v.name}</div>
                  <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgFaint,
                    fontSize: 11, marginTop: 1 }}>{v.hint}</div>
                </div>
                <span style={{
                  ...TYPE.micro, fontFamily: FONT, color: T.fgFaint,
                  letterSpacing: 0.4,
                }}>SEED</span>
              </div>
            );
          })}
          <div style={{
            display: 'flex', alignItems: 'center', gap: 12,
            padding: '8px 16px 12px', color: T.fgFaint,
          }}>
            <span style={{ width: 18, fontSize: 13, textAlign: 'center' }}>+</span>
            <span style={{ ...TYPE.caption, fontFamily: FONT, fontSize: 12 }}>
              Save your first view in Filters →
            </span>
          </div>
        </DrawerSection>

        {/* Modules — same shape as locked direction */}
        <DrawerSection T={T} label="Modules">
          <ModuleNav T={T} active={active} onPick={onPick} />
        </DrawerSection>
      </div>

      {/* footer — settings gear lives here, not in the header */}
      <div style={{ borderTop: `1px solid ${T.border}`, padding: '4px 0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12,
          padding: '12px 16px' }}>
          <span style={{ color: T.fgMuted, fontSize: 16, width: 22, textAlign: 'center' }}>⚙</span>
          <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14, flex: 1 }}>
            Settings
          </span>
          <span style={{ color: T.fgFaint, fontSize: 18 }}>›</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12,
          padding: '10px 16px 12px' }}>
          <span style={{ color: T.fgSubtle, fontSize: 14, width: 22, textAlign: 'center' }}>＋</span>
          <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fgMuted, fontSize: 13.5, flex: 1 }}>
            Browse modules
          </span>
          <span style={{ color: T.fgFaint, fontSize: 16 }}>›</span>
        </div>
      </div>
    </Drawer>
  );
}

function DrawerSection({ T, label, children }) {
  return (
    <div style={{ paddingTop: 6 }}>
      <div style={{ padding: '12px 16px 6px', ...TYPE.micro, fontFamily: FONT,
        color: T.fgSubtle, letterSpacing: 0.6 }}>{label.toUpperCase()}</div>
      {children}
    </div>
  );
}

// ─── Drawer mid-animation — half-slid in (for the "opening" artboard) ─

function DrawerOpening({ T }) {
  return (
    <div style={{ position: 'relative', height: '100%', overflow: 'hidden' }}>
      {/* normal dashboard behind */}
      <div style={{ position: 'absolute', inset: 0 }}>
        <DirC T={T} initial="today" />
      </div>
      {/* dimmed overlay partial */}
      <div style={{ position: 'absolute', inset: 0, background: T.overlay,
        opacity: 0.4 }} />
      {/* half-slid drawer */}
      <div style={{
        position: 'absolute', left: 0, top: 0, bottom: 0,
        width: 280, transform: 'translateX(-60%)',
        background: T.surface,
        borderRight: `1px solid ${T.border}`,
        boxShadow: SHADOW.lg,
      }}>
        <div style={{ padding: '20px 16px 12px', borderBottom: `1px solid ${T.border}` }}>
          <div style={{ ...TYPE.title, fontFamily: FONT, color: T.fg, fontSize: 20 }}>TilesApp</div>
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle }}>local · v0.1</div>
        </div>
        <div style={{ padding: 16 }}>
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
            letterSpacing: 0.6 }}>MODULES</div>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, { SAVED_VIEWS, DrawerRefined, DrawerSection, DrawerOpening });
