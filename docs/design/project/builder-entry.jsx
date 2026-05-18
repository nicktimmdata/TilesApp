// Build-a-Tracker · entry points
//
// (1) Create-tracker flow — what the user sees when adding a new item
//     with Tracker preset. The "Build log template" CTA is the surface
//     that opens the builder.
// (2) Item Detail ⋯ menu — the "Add custom field" entry on an existing
//     item, dropdown popover from the ⋯ in the header.

// ────────────────────────────────────────────────────────────
// Create-tracker flow — extends the existing D2Create with a
// Tracker preset selected and a "Build log template" CTA visible.

function CreateTrackerFlow({ T }) {
  return (
    <AppShell T={T} fab={false} tabs={false}>
      <div style={{ padding: '12px 16px 8px', display: 'flex', alignItems: 'center', gap: 12,
        borderBottom: `1px solid ${T.border}`, background: T.surface }}>
        <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fgSubtle }}>Cancel</span>
        <div style={{ ...TYPE.h2, fontFamily: FONT, color: T.fg, flex: 1, textAlign: 'center' }}>
          New item
        </div>
        <span style={{ ...TYPE.body, fontFamily: FONT, color: T.teal, fontWeight: 600 }}>Save</span>
      </div>

      <div style={{ overflow: 'auto', height: 'calc(100% - 49px)' }}>
        <div style={{ background: T.surface, padding: '16px 20px',
          borderBottom: `1px solid ${T.border}` }}>
          <div style={{ ...TYPE.title, fontSize: 22, fontFamily: FONT, color: T.fg }}>Migraine</div>
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginTop: 4 }}>
            Capture richer detail every time you log this.
          </div>
        </div>

        {/* preset chips — Tracker selected */}
        <SectionHead T={T} label="Preset" />
        <div style={{ padding: '0 14px',
          display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
          <PresetChip T={T} label="Routine" hint="Daily / weekly" hue={T.fgSubtle} />
          <PresetChip T={T} label="Tracker" hint="Captures detail" hue={T.teal} on />
          <PresetChip T={T} label="Alert" hint="Stale after X" hue={T.fgSubtle} />
        </div>

        <SectionHead T={T} label="Behaviors · auto" />
        <div style={{ background: T.surface, padding: '12px 20px',
          borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}`,
          display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <BehaviorChip T={T} behavior="recurring_habit" />
          <BehaviorChip T={T} behavior="countable" />
          <span style={{
            display: 'inline-flex', alignItems: 'center', gap: 3,
            padding: '1px 6px', borderRadius: R.sm,
            background: T.tealSoft, color: T.teal,
            ...TYPE.micro, fontFamily: FONT, letterSpacing: 0.4,
          }}>per-log-fields</span>
        </div>

        {/* the prominent "Build log template" CTA — the entry point */}
        <div style={{ padding: '16px 16px 6px' }}>
          <div style={{
            background: T.surface, border: `1.5px solid ${T.teal}`,
            borderRadius: R.md, padding: '14px 16px',
            display: 'flex', alignItems: 'flex-start', gap: 12,
          }}>
            <div style={{
              width: 40, height: 40, borderRadius: R.md,
              background: T.tealSoft, color: T.teal,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              ...TYPE.mono, fontFamily: MONO, fontSize: 13, flexShrink: 0,
            }}>123<br/></div>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fg }}>
                  Build log template
                </span>
                <span style={{
                  ...TYPE.micro, fontFamily: FONT, color: T.teal,
                  padding: '1px 6px', borderRadius: R.sm,
                  background: T.tealSoft, letterSpacing: 0.4,
                }}>OPTIONAL</span>
              </div>
              <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
                marginTop: 4, lineHeight: 1.45 }}>
                Decide what to capture on every log — severity, dose,
                triggers. Skip and tap-to-log will only record the timestamp.
              </div>
              <div style={{ marginTop: 10, display: 'flex', gap: 8 }}>
                <span style={{
                  padding: '6px 12px', borderRadius: R.pill,
                  background: T.teal, color: '#fff',
                  ...TYPE.caption, fontFamily: FONT, fontWeight: 600,
                }}>Start →</span>
                <span style={{
                  padding: '6px 12px', borderRadius: R.pill,
                  background: 'transparent', color: T.fgSubtle,
                  border: `1px solid ${T.border}`,
                  ...TYPE.caption, fontFamily: FONT,
                }}>Skip for now</span>
              </div>
            </div>
          </div>
        </div>

        {/* standard create fields below */}
        <SectionHead T={T} label="Details" />
        <div style={{ background: T.surface,
          borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}` }}>
          <RowField T={T} label="Lists" value="Health" trailing="›" accent={T.indigo} />
          <RowField T={T} label="Labels" trailing="+" />
          <RowField T={T} label="Assigned to" value="Jamie" trailing="›" person={0} />
          <RowField T={T} label="NFC tag" value="Not linked" trailing="◉ Scan" accent={T.fgSubtle} />
        </div>

        <div style={{ padding: '14px 20px 24px', ...TYPE.caption, fontFamily: FONT,
          color: T.fgFaint, lineHeight: 1.5 }}>
          You can build or edit the log template later from the
          item's ⋯ menu.
        </div>
      </div>
    </AppShell>
  );
}

function PresetChip({ T, label, hint, hue, on }) {
  return (
    <div style={{
      padding: '10px 8px', borderRadius: R.md,
      background: on ? T.surface : 'transparent',
      border: `1.5px solid ${on ? hue : T.border}`,
      textAlign: 'center',
    }}>
      <div style={{ ...TYPE.body, fontFamily: FONT, color: on ? T.fg : T.fgMuted, fontSize: 14 }}>{label}</div>
      <div style={{ ...TYPE.micro, fontFamily: FONT, color: on ? hue : T.fgSubtle, marginTop: 2, letterSpacing: 0.3 }}>
        {hint.toUpperCase()}
      </div>
    </div>
  );
}

// ────────────────────────────────────────────────────────────
// Item Detail ⋯ → "Add custom field" — a popover from the
// header ⋯ on an existing tracker's detail page.

function ItemDetailMenu({ T }) {
  // We reuse the existing ItemDetail look behind, then overlay the
  // popover anchored under ⋯ in the top-right.
  return (
    <AppShell T={T} fab={false} tabs={false}>
      {/* top bar */}
      <div style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 12,
        borderBottom: `1px solid ${T.border}`, background: T.surface, position: 'relative' }}>
        <Glyph T={T} color={T.fgSubtle} size={20}>‹</Glyph>
        <div style={{ flex: 1 }} />
        <Glyph T={T} color={T.fgSubtle} size={18}>◉</Glyph>
        <Glyph T={T} color={T.teal} size={18}>⋯</Glyph>
      </div>

      <div style={{ position: 'relative', height: 'calc(100% - 49px)', overflow: 'hidden' }}>
        {/* dimmed detail content behind */}
        <div style={{ opacity: 0.4, pointerEvents: 'none' }}>
          {/* hero */}
          <div style={{ padding: '20px 20px 16px', background: T.surface,
            borderBottom: `1px solid ${T.border}`, position: 'relative' }}>
            <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: 4, background: T.teal }} />
            <div style={{ display: 'flex', gap: 6, marginBottom: 8 }}>
              <BehaviorChip T={T} behavior="recurring_habit" />
              <span style={{
                display: 'inline-flex', alignItems: 'center', gap: 3,
                padding: '1px 6px', borderRadius: R.sm,
                background: T.tealSoft, color: T.teal,
                ...TYPE.micro, fontFamily: FONT, letterSpacing: 0.4,
              }}>per-log-fields</span>
            </div>
            <div style={{ ...TYPE.title, fontFamily: FONT, color: T.fg, fontSize: 26 }}>Migraine</div>
            <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginTop: 4 }}>
              4 log fields · severity, triggers, rescue med, aura
            </div>
          </div>

          <SectionHead T={T} label="Configuration" />
          <RowField T={T} label="Log fields" value="4 fields · 1 scoped here" trailing="›" accent={T.teal} />
          <RowField T={T} label="Lists" value="Health" trailing="›" accent={T.indigo} />
        </div>

        <div style={{ position: 'absolute', inset: 0, background: T.overlay }} />

        {/* popover anchored to ⋯ */}
        <div style={{
          position: 'absolute', top: 4, right: 8,
          width: 248, background: T.surface,
          borderRadius: R.md, boxShadow: SHADOW.lg,
          border: `1px solid ${T.border}`, overflow: 'hidden',
        }}>
          <div style={{ padding: '10px 14px 4px' }}>
            <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle, letterSpacing: 0.6 }}>
              OPTIONS FOR
            </div>
            <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14, marginTop: 2 }}>
              Migraine
            </div>
          </div>

          <MenuGroup T={T} label="Log template">
            <MenuRow T={T} glyph="+" label="Add custom field" hint="Open builder" highlight />
            <MenuRow T={T} glyph="▤" label="Edit log fields" hint="4 fields · 1 scoped" />
            <MenuRow T={T} glyph="↻" label="Reset to default" />
          </MenuGroup>

          <MenuGroup T={T} label="Item">
            <MenuRow T={T} glyph="✎" label="Edit item" />
            <MenuRow T={T} glyph="◉" label="Link NFC tag" />
            <MenuRow T={T} glyph="⏸" label="Pause tracking" />
            <MenuRow T={T} glyph="⊘" label="Archive" danger />
          </MenuGroup>
        </div>
      </div>
    </AppShell>
  );
}

function MenuGroup({ T, label, children }) {
  return (
    <div style={{ paddingTop: 4 }}>
      <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
        letterSpacing: 0.6, padding: '6px 14px 2px' }}>
        {label.toUpperCase()}
      </div>
      {children}
    </div>
  );
}

function MenuRow({ T, glyph, label, hint, highlight, danger }) {
  const fg = danger ? T.danger : highlight ? T.teal : T.fg;
  return (
    <div style={{
      padding: '8px 14px',
      display: 'flex', alignItems: 'center', gap: 12,
      background: highlight ? T.tealSoft : 'transparent',
    }}>
      <div style={{
        width: 20, height: 20, borderRadius: 4,
        background: highlight ? T.teal : 'transparent',
        color: highlight ? '#fff' : T.fgSubtle,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 12, lineHeight: 1, fontFamily: MONO,
      }}>{glyph}</div>
      <div style={{ flex: 1 }}>
        <div style={{ ...TYPE.body, fontFamily: FONT, color: fg, fontSize: 14 }}>{label}</div>
        {hint && <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginTop: 1, fontSize: 12 }}>{hint}</div>}
      </div>
    </div>
  );
}

Object.assign(window, { CreateTrackerFlow, ItemDetailMenu, PresetChip, MenuGroup, MenuRow });
