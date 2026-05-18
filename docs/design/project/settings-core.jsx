// Settings · core primitives
//
// Color palette for labels (Tags / Priority / Status), the chip + chip
// picker, the settings top-bar, the consistent section rows, and the
// "axis card" used on Labels TOP.
//
// Label palette is intentionally distinct from the 6-hue behavior
// palette so a "Health" tag chip never reads as "Habit." 14 chips,
// curated for tonal harmony (chroma ~0.10, lightness ~0.6).

const LABEL_PALETTE = [
  { id: 'crimson',  hex: '#c14b56', name: 'Crimson' },
  { id: 'coral',    hex: '#d97757', name: 'Coral'   },
  { id: 'amber',    hex: '#d49a3e', name: 'Amber'   },
  { id: 'mustard',  hex: '#aaa53d', name: 'Mustard' },
  { id: 'moss',     hex: '#6ea043', name: 'Moss'    },
  { id: 'jade',     hex: '#3f9670', name: 'Jade'    },
  { id: 'teal',     hex: '#3fa39d', name: 'Teal'    },
  { id: 'sky',      hex: '#4a8fc7', name: 'Sky'     },
  { id: 'indigo',   hex: '#5c6cc7', name: 'Indigo'  },
  { id: 'violet',   hex: '#7a5cc7', name: 'Violet'  },
  { id: 'magenta',  hex: '#a85ca8', name: 'Magenta' },
  { id: 'rose',     hex: '#c87090', name: 'Rose'    },
  { id: 'stone',    hex: '#88847d', name: 'Stone'   },
  { id: 'graphite', hex: '#535a64', name: 'Graphite'},
];

const LABEL_BY_ID = Object.fromEntries(LABEL_PALETTE.map(c => [c.id, c]));

// ─── Mock label data ─────────────────────────────────────────

const TAGS = [
  { id: 't1', name: 'Health',        color: 'crimson', count: 8 },
  { id: 't2', name: 'Critical',      color: 'crimson', count: 3 },
  { id: 't3', name: 'Chore',         color: 'moss',    count: 12 },
  { id: 't4', name: 'Work',          color: 'sky',     count: 6 },
  { id: 't5', name: 'Family',        color: 'rose',    count: 4 },
  { id: 't6', name: 'Maintenance',   color: 'stone',   count: 9 },
];

const PRIORITIES = [
  { id: 'p1', name: 'High',     color: 'crimson', count: 4, rank: 0 },
  { id: 'p2', name: 'Medium',   color: 'amber',   count: 9, rank: 1 },
  { id: 'p3', name: 'Low',      color: 'stone',   count: 6, rank: 2 },
];

const STATUSES = [
  { id: 's1', name: 'Idea',         color: 'graphite', count: 2 },
  { id: 's2', name: 'In progress',  color: 'sky',      count: 7 },
  { id: 's3', name: 'Waiting',      color: 'amber',    count: 3 },
  { id: 's4', name: 'Done',         color: 'moss',     count: 11 },
  { id: 's5', name: 'Cancelled',    color: 'stone',    count: 1 },
];

const NFC_TAGS = [
  { id: 'n1', uid: '04:1A:7B:C2:F9:80', item: 'Amoxicillin',    lastSeen: '2h',  surface: 'pillbox-lid' },
  { id: 'n2', uid: '04:1A:7B:C3:0E:81', item: 'Banana peppers', lastSeen: '12d', surface: 'jar-bottom' },
  { id: 'n3', uid: '04:1A:7B:C4:21:23', item: 'Vitamin D',      lastSeen: '6h',  surface: 'pillbox-lid' },
];

// ─── Label chip — the visual unit ────────────────────────────

function LabelChip({ T, label, size = 'sm', muted, withDot = true }) {
  const c = label.color ? LABEL_BY_ID[label.color] : LABEL_BY_ID[label];
  const hex = c?.hex || T.fgSubtle;
  const padY = size === 'sm' ? 2 : 4;
  const padX = size === 'sm' ? 8 : 10;
  const fz   = size === 'sm' ? 12 : 13;

  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 5,
      padding: `${padY}px ${padX}px`, borderRadius: R.pill,
      background: hex + (muted ? '14' : '20'),
      color: muted ? T.fgSubtle : hex,
      border: `1px solid ${hex + (muted ? '22' : '44')}`,
      ...TYPE.caption, fontFamily: FONT, fontSize: fz, lineHeight: 1.2,
    }}>
      {withDot && <span style={{ width: 6, height: 6, borderRadius: 3, background: hex,
        display: 'inline-block', flexShrink: 0 }} />}
      <span>{label.name || c?.name}</span>
    </span>
  );
}

// Same chip without the dot — used in compact strip previews
function LabelDot({ T, color, size = 14 }) {
  const c = LABEL_BY_ID[color];
  return (
    <span style={{
      display: 'inline-block', width: size, height: size, borderRadius: size / 2,
      background: c?.hex || T.fgFaint, flexShrink: 0,
    }} />
  );
}

// ─── Color picker — 14 chip grid ─────────────────────────────

function ColorPicker({ T, selected = 'crimson', cols = 7, size = 36 }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: `repeat(${cols}, 1fr)`, gap: 8 }}>
      {LABEL_PALETTE.map(c => {
        const on = c.id === selected;
        return (
          <div key={c.id} style={{
            width: size, height: size, borderRadius: size / 2,
            background: c.hex,
            border: on ? `2px solid ${T.fg}` : `2px solid transparent`,
            boxShadow: on ? `0 0 0 2px ${T.surface}` : 'none',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontSize: 14, lineHeight: 1, position: 'relative',
            cursor: 'pointer',
          }}>{on && '✓'}</div>
        );
      })}
    </div>
  );
}

// ─── Settings top bar ────────────────────────────────────────

function SettingsTopBar({ T, title, back = '‹ Settings', save, primary }) {
  return (
    <div style={{ padding: '12px 16px 10px', display: 'flex', alignItems: 'center', gap: 12,
      borderBottom: `1px solid ${T.border}`, background: T.surface, height: 49, boxSizing: 'border-box' }}>
      <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fgSubtle, fontSize: 14 }}>
        {back}
      </span>
      <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, flex: 1, textAlign: 'center', fontSize: 16, fontWeight: 600 }}>
        {title}
      </div>
      {save !== undefined ? (
        <span style={{ ...TYPE.body, fontFamily: FONT, color: primary ? T.teal : T.fgFaint, fontWeight: 600, fontSize: 14 }}>
          {save}
        </span>
      ) : <span style={{ width: 30 }} />}
    </div>
  );
}

// ─── Section row (rowfield-style) ────────────────────────────

function SettingsRow({ T, glyph, glyphColor, glyphBg, label, value, accent, trailing = '›', danger, onTap, last }) {
  return (
    <div style={{
      background: T.surface,
      padding: '14px 18px',
      display: 'flex', alignItems: 'center', gap: 14,
      borderBottom: last ? 'none' : `1px solid ${T.divider}`,
      minHeight: 56,
    }}>
      {glyph && (
        <div style={{
          width: 32, height: 32, borderRadius: R.sm,
          background: glyphBg || T.surface2, color: glyphColor || T.fgMuted,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 15, flexShrink: 0,
        }}>{glyph}</div>
      )}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ ...TYPE.body, fontFamily: FONT, color: danger ? T.danger : T.fg, fontSize: 15 }}>{label}</div>
        {value && (
          <div style={{ ...TYPE.caption, fontFamily: FONT,
            color: accent || T.fgSubtle, marginTop: 2, fontSize: 12.5 }}>
            {value}
          </div>
        )}
      </div>
      {trailing && <span style={{ color: T.fgFaint, fontSize: 18, lineHeight: 1 }}>{trailing}</span>}
    </div>
  );
}

// Section block wrapper
function SettingsGroup({ T, label, children }) {
  return (
    <div style={{ marginTop: 6 }}>
      {label && (
        <div style={{ padding: '14px 20px 6px', ...TYPE.micro, fontFamily: FONT,
          color: T.fgSubtle, letterSpacing: 0.6 }}>{label.toUpperCase()}</div>
      )}
      <div style={{ background: T.surface,
        borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}` }}>
        {children}
      </div>
    </div>
  );
}

// ─── Axis card — labels TOP. Section header + live chip preview. ─

function AxisCard({ T, name, hint, values, accent, isLast }) {
  return (
    <div style={{ background: T.surface, padding: '14px 18px',
      borderBottom: isLast ? 'none' : `1px solid ${T.divider}` }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ flex: 1 }}>
          <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 15 }}>{name}</div>
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginTop: 2, fontSize: 12.5 }}>
            {hint}
          </div>
        </div>
        <span style={{ color: T.fgFaint, fontSize: 18 }}>›</span>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
        {values.map(v => <LabelChip key={v.id} T={T} label={v} />)}
      </div>
    </div>
  );
}

// ─── Empty-state copy block ──────────────────────────────────

function SettingsHint({ T, children, accent }) {
  return (
    <div style={{ padding: '14px 20px 6px', ...TYPE.caption, fontFamily: FONT,
      color: accent || T.fgFaint, lineHeight: 1.5, fontSize: 12.5 }}>
      {children}
    </div>
  );
}

// ─── Radio / segmented choice (used in Display) ─────────────

function RadioGroup({ T, options, value, columns = 1 }) {
  return (
    <div style={{ background: T.surface,
      borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}` }}>
      {options.map((o, i) => {
        const on = o.value === value;
        return (
          <div key={o.value} style={{
            background: T.surface,
            padding: '14px 18px',
            display: 'flex', alignItems: 'center', gap: 14,
            borderBottom: i === options.length - 1 ? 'none' : `1px solid ${T.divider}`,
          }}>
            <div style={{
              width: 22, height: 22, borderRadius: 11,
              border: `1.5px solid ${on ? T.teal : T.borderStrong}`,
              background: on ? T.teal : 'transparent',
              color: '#fff', flexShrink: 0,
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12,
            }}>{on ? '✓' : ''}</div>
            <div style={{ flex: 1 }}>
              <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14 }}>{o.label}</div>
              {o.hint && <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginTop: 2, fontSize: 12 }}>{o.hint}</div>}
            </div>
            {o.preview}
          </div>
        );
      })}
    </div>
  );
}

// ─── Toggle row (shared) ────────────────────────────────────

function SettingsToggle({ T, label, hint, value, last }) {
  return (
    <div style={{ background: T.surface,
      padding: '14px 18px',
      borderBottom: last ? 'none' : `1px solid ${T.divider}`,
      display: 'flex', alignItems: 'center', gap: 14 }}>
      <div style={{ flex: 1 }}>
        <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14 }}>{label}</div>
        {hint && <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginTop: 2, fontSize: 12 }}>{hint}</div>}
      </div>
      <div style={{
        width: 44, height: 24, borderRadius: 12,
        background: value ? T.teal : T.borderStrong,
        position: 'relative', flexShrink: 0,
      }}>
        <div style={{ position: 'absolute', top: 2, left: value ? 22 : 2,
          width: 20, height: 20, borderRadius: 10, background: '#fff',
          boxShadow: SHADOW.sm }} />
      </div>
    </div>
  );
}

Object.assign(window, {
  LABEL_PALETTE, LABEL_BY_ID, TAGS, PRIORITIES, STATUSES, NFC_TAGS,
  LabelChip, LabelDot, ColorPicker,
  SettingsTopBar, SettingsRow, SettingsGroup, AxisCard,
  SettingsHint, RadioGroup, SettingsToggle,
});
