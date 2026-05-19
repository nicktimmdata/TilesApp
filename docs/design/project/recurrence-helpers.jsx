// recurrence-helpers.jsx
// Tiny form-chrome primitives used by Recurrence Sub-pickers + Multi-slot
// Routine canvases. Mirrors create-screens.jsx vocabulary (Chip, ChipRow,
// FieldLabel, TextField) but kept independent so those canvases can be
// edited without rippling.
//
// All components consume T = TOKENS[mode], FONT, MONO, TYPE, R, SHADOW
// from window globals.

// ─── status bar + bottom inset (dim, just to seat the form realistically)

function RHStatusBar({ T }) {
  return (
    <div style={{ height: 28, display: 'flex', alignItems: 'center',
      justifyContent: 'space-between', padding: '0 14px',
      ...TYPE.caption, fontFamily: MONO, fontSize: 11, color: T.fgMuted, fontWeight: 600 }}>
      <span>9:41</span>
      <span style={{ display: 'inline-flex', gap: 6, opacity: 0.7 }}>
        <span>●●●●</span><span>87%</span>
      </span>
    </div>
  );
}

// ─── form chrome ─────────────────────────────────────────────

function RHHeader({ T, hue = 'teal', glyph = '↻', name = 'Routine' }) {
  return (
    <div style={{ padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 10,
      borderBottom: `1px solid ${T.border}`, background: T.surface }}>
      <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fgSubtle, fontSize: 14 }}>Cancel</span>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 7, justifyContent: 'center' }}>
        <div style={{
          width: 20, height: 20, borderRadius: R.sm,
          background: T[hue + 'Soft'], color: T[hue],
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12,
        }}>{glyph}</div>
        <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontWeight: 600, fontSize: 14 }}>New {name}</div>
      </div>
      <div style={{ background: T[hue], color: '#fff',
        ...TYPE.body, fontFamily: FONT, fontSize: 13, fontWeight: 600,
        padding: '7px 14px', borderRadius: R.pill, boxShadow: SHADOW.sm }}>Save</div>
    </div>
  );
}

function RHFieldLabel({ T, children, optional }) {
  return (
    <div style={{
      ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
      letterSpacing: 0.6, margin: '14px 0 6px', fontSize: 10.5,
      display: 'flex', alignItems: 'center', gap: 6, textTransform: 'uppercase',
    }}>
      {children}
      {optional && <span style={{ color: T.fgFaint, letterSpacing: 0, textTransform: 'none' }}>· optional</span>}
    </div>
  );
}

function RHTextField({ T, value, large }) {
  return (
    <div style={{
      width: '100%', boxSizing: 'border-box',
      background: T.surface, color: value ? T.fg : T.fgFaint,
      border: `1px solid ${T.border}`, borderRadius: R.md,
      padding: '12px 12px',
      ...TYPE.body, fontFamily: FONT,
      fontSize: large ? 18 : 15, fontWeight: large ? 600 : 500,
      height: 44, display: 'flex', alignItems: 'center',
    }}>{value || 'What\'s the routine?'}</div>
  );
}

function RHChip({ T, on, hue = 'teal', children, dashed, small }) {
  const h = T[hue];
  const hs = T[hue + 'Soft'];
  return (
    <span style={{
      ...TYPE.caption, fontFamily: FONT, fontSize: small ? 12 : 13, fontWeight: 500,
      padding: small ? '5px 10px' : '7px 12px', borderRadius: R.pill,
      background: on ? hs : T.surface,
      color: on ? h : T.fgMuted,
      border: dashed
        ? `1px dashed ${T.borderStrong}`
        : `1px solid ${on ? h + '55' : T.border}`,
      display: 'inline-flex', alignItems: 'center', gap: 5, flexShrink: 0,
      whiteSpace: 'nowrap',
    }}>{children}</span>
  );
}

function RHChipRow({ T, children, style = {} }) {
  return <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, ...style }}>{children}</div>;
}

function RHMore({ T, open = false, count }) {
  return (
    <div style={{
      margin: '18px 0 4px',
      borderTop: `1px dashed ${T.border}`, paddingTop: 14,
      display: 'flex', alignItems: 'center', gap: 8,
      ...TYPE.caption, fontFamily: FONT, color: open ? T.fg : T.fgSubtle,
      fontSize: 13, fontWeight: 500,
    }}>
      <span style={{
        width: 18, height: 18, borderRadius: R.sm, background: T.surface2,
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 11,
        transform: open ? 'rotate(180deg)' : 'none',
      }}>⌄</span>
      {open ? 'Fewer options' : 'More options'}
      {!open && count && <span style={{ color: T.fgFaint, fontWeight: 400 }}>· {count}</span>}
    </div>
  );
}

function RHFormBody({ T, children, style = {} }) {
  return (
    <div style={{ flex: 1, overflow: 'hidden', padding: '0 14px 24px', background: T.bg, ...style }}>
      {children}
    </div>
  );
}

// ─── reusable sub-bits ──────────────────────────────────────

// Sub-picker card — the tinted band that opens below a chip row when a
// chip needs to reveal a sub-picker. Same visual everywhere.
function RHSubCard({ T, hue = 'teal', children, style = {} }) {
  return (
    <div style={{
      margin: '8px 0 0', padding: '12px 12px',
      background: T[hue + 'Soft'] + '99',
      border: `1px solid ${T[hue]}33`,
      borderRadius: R.md, ...style,
    }}>{children}</div>
  );
}

// Caption that reads "Every week on Mon, Wed, Fri" etc.
function RHSummary({ T, hue = 'teal', children }) {
  return (
    <div style={{ ...TYPE.caption, fontFamily: MONO, fontSize: 12,
      color: T[hue], fontWeight: 600, letterSpacing: 0.2,
      paddingTop: 8, borderTop: `1px dashed ${T[hue]}33`, marginTop: 10 }}>
      {children}
    </div>
  );
}

// Round weekday selector — 7 toggle circles. selected = number[] (0=Sun..6=Sat)
function RHWeekdayChips({ T, hue = 'teal', selected = [], size = 34, labels = ['S','M','T','W','T','F','S'] }) {
  return (
    <div style={{ display: 'flex', gap: 6, justifyContent: 'space-between' }}>
      {labels.map((l, i) => {
        const on = selected.includes(i);
        return (
          <div key={i} style={{
            width: size, height: size, borderRadius: size / 2,
            background: on ? T[hue] : T.surface,
            border: `1px solid ${on ? T[hue] : T.border}`,
            color: on ? '#fff' : T.fgMuted,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            ...TYPE.body, fontFamily: FONT, fontSize: 13, fontWeight: 600,
          }}>{l}</div>
        );
      })}
    </div>
  );
}

// Day-of-month grid — 1..31, 7 cols. selected = number[] (1-31, plus -1 = last-day sentinel)
function RHMonthGrid({ T, hue = 'teal', selected = [], lastDay = false, cellSize = 36 }) {
  const rows = [];
  for (let r = 0; r < 5; r++) {
    const row = [];
    for (let c = 0; c < 7; c++) {
      const d = r * 7 + c + 1;
      if (d > 31) { row.push(null); continue; }
      row.push(d);
    }
    rows.push(row);
  }
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
      {rows.map((row, ri) => (
        <div key={ri} style={{ display: 'flex', gap: 4, justifyContent: 'space-between' }}>
          {row.map((d, ci) => {
            if (d == null) {
              return <div key={ci} style={{ width: cellSize, height: cellSize }} />;
            }
            const on = selected.includes(d);
            return (
              <div key={ci} style={{
                width: cellSize, height: cellSize, borderRadius: R.sm,
                background: on ? T[hue] : T.surface,
                border: `1px solid ${on ? T[hue] : T.border}`,
                color: on ? '#fff' : T.fgMuted,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                ...TYPE.body, fontFamily: MONO, fontSize: 13, fontWeight: 600,
              }}>{d}</div>
            );
          })}
        </div>
      ))}
      <div style={{
        marginTop: 6, padding: '8px 10px', borderRadius: R.md,
        border: `1px solid ${lastDay ? T[hue] : T.border}`,
        background: lastDay ? T[hue + 'Soft'] : T.surface,
        display: 'flex', alignItems: 'center', gap: 10,
        ...TYPE.body, fontFamily: FONT, fontSize: 13, color: lastDay ? T[hue] : T.fgMuted, fontWeight: 500,
      }}>
        <span style={{ width: 14, height: 14, borderRadius: 3,
          background: lastDay ? T[hue] : 'transparent',
          border: `1.5px solid ${lastDay ? T[hue] : T.borderStrong}`,
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          color: '#fff', fontSize: 10 }}>{lastDay ? '✓' : ''}</span>
        Last day of month
      </div>
    </div>
  );
}

// Mini text card for "what gets saved" sections on each artboard.
function RHCode({ T, children }) {
  return (
    <pre style={{ ...TYPE.body, fontFamily: MONO, fontSize: 11.5, lineHeight: 1.55,
      color: T.fgMuted, background: T.surface, border: `1px solid ${T.divider}`,
      borderRadius: R.sm, padding: '8px 10px', margin: 0, whiteSpace: 'pre-wrap' }}>
      {children}
    </pre>
  );
}

Object.assign(window, {
  RHStatusBar, RHHeader, RHFieldLabel, RHTextField,
  RHChip, RHChipRow, RHMore, RHFormBody,
  RHSubCard, RHSummary, RHWeekdayChips, RHMonthGrid,
  RHCode,
});
