// Create · Picker v2 — name-first, 2-column grid of preset cards.
//
// Inverts the original picker's order: the user types a name FIRST, the system
// auto-picks a type (best-guess from keywords), and the 8 cards underneath act
// as preset shortcuts / override the auto-pick. Footer reminds the user that
// all 8 share the same underlying schema — picking is a preset, not a category
// commitment.
//
// Reuses tokens, design-canvas, android-frame, and PickerClosed from
// create-screens (we draw the same dashboard backdrop, then float our own
// sheet over it).

const { useState: useStateP2 } = React;

// Short, compositional blurbs — the whole pedagogical move of this variant.
// "Reminder = note + alert" and "Habit = tracker + goal" teach the user that
// the 8 user-facing types are just curated overlays on a shared item schema.
const PICKER_V2_ENTRIES = [
  { id: 'note',     name: 'Note',     hue: 'slate',  glyph: '✎', blurb: 'just text' },
  { id: 'todo',     name: 'To-Do',    hue: 'slate',  glyph: '☐', blurb: 'one-shot task' },
  { id: 'event',    name: 'Event',    hue: 'plum',   glyph: '▦', blurb: 'calendar moment' },
  { id: 'list',     name: 'List',     hue: 'indigo', glyph: '☰', blurb: 'group of items' },
  { id: 'reminder', name: 'Reminder', hue: 'amber',  glyph: '◔', blurb: 'note + alert' },
  { id: 'routine',  name: 'Routine',  hue: 'teal',   glyph: '↻', blurb: 'recurring' },
  { id: 'tracker',  name: 'Tracker',  hue: 'olive',  glyph: '◇', blurb: 'capture data' },
  { id: 'habit',    name: 'Habit',    hue: 'teal',   glyph: '✦', blurb: 'tracker + goal' },
];

// Very small "auto-pick" heuristic — keyword → entry id. Used only to colour
// the matching card while the user is typing; the real classifier lives
// elsewhere.
function autoPickFor(text) {
  const s = (text || '').toLowerCase();
  if (!s.trim()) return null;
  if (/\b(every|daily|each day|each week|weekly)\b/.test(s) && /\b(min|minutes|hour|hours|x|times)\b/.test(s)) return 'habit';
  if (/\b(every|daily|weekly|each (mon|tue|wed|thu|fri|sat|sun))\b/.test(s)) return 'routine';
  if (/\b(at \d|tomorrow|tonight|remind|in \d+ (min|hour))\b/.test(s)) return 'reminder';
  if (/\b(call|meeting|lunch|dinner|appt|appointment|interview|flight)\b/.test(s)) return 'event';
  if (/\b(track|log|weight|steps|sleep|water|mood)\b/.test(s)) return 'tracker';
  if (/\b(list|groceries|packing|todo list|things to)\b/.test(s)) return 'list';
  if (/^(buy|pay|email|send|fix|finish|do |get )/.test(s)) return 'todo';
  return null;
}

// ─── The card (entry tile in the grid) ──────────────────────────

function PickerCardV2({ T, entry, highlighted, dimmed }) {
  const hue = T[entry.hue];
  const hueSoft = T[entry.hue + 'Soft'];
  return (
    <div style={{
      display: 'flex', flexDirection: 'column', gap: 6,
      padding: '12px 12px 13px',
      background: highlighted ? hueSoft : T.surface,
      border: `1px solid ${highlighted ? hue : T.border}`,
      borderRadius: R.md,
      cursor: 'pointer', position: 'relative',
      opacity: dimmed ? 0.55 : 1,
      transition: 'all 120ms ease',
    }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        <div style={{
          width: 22, height: 22, borderRadius: R.sm,
          background: hueSoft, color: hue,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 13, fontWeight: 600, flexShrink: 0,
        }}>{entry.glyph}</div>
        <div style={{
          ...TYPE.body, fontFamily: FONT, color: T.fg,
          fontSize: 15, fontWeight: 600, letterSpacing: -0.1,
        }}>{entry.name}</div>
      </div>
      <div style={{
        ...TYPE.caption, fontFamily: MONO, color: T.fgSubtle,
        fontSize: 11.5, fontWeight: 400, letterSpacing: 0.1,
      }}>{entry.blurb}</div>

      {highlighted && (
        <div style={{
          position: 'absolute', top: 8, right: 8,
          ...TYPE.micro, fontFamily: MONO, color: hue,
          fontSize: 9, fontWeight: 600, letterSpacing: 0.6,
        }}>AUTO</div>
      )}
    </div>
  );
}

// ─── The sheet ──────────────────────────────────────────────────

function PickerV2Sheet({ T, typedName = '', focused = false, autoPicked = null, tone = 'neutral' }) {
  const ap = autoPicked || autoPickFor(typedName);

  // tone: 'neutral' = default; 'tinted' = sheet picks up subtle tint of auto-picked hue
  const tintHue = (tone === 'tinted' && ap) ? T[PICKER_V2_ENTRIES.find(e => e.id === ap).hue + 'Soft'] : T.surface;

  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column' }}>
      {/* dimmed dashboard backdrop */}
      <div style={{ flex: 1, background: T.overlay, backdropFilter: 'blur(2px)' }} />

      {/* sheet */}
      <div style={{
        background: tintHue, borderTopLeftRadius: R.xl, borderTopRightRadius: R.xl,
        boxShadow: SHADOW.lg, padding: '10px 14px 16px',
        borderTop: `1px solid ${T.border}`,
      }}>
        {/* grabber */}
        <div style={{ width: 36, height: 4, borderRadius: 2, background: T.borderStrong,
          margin: '4px auto 10px' }} />

        {/* header row: + glyph left, × close right */}
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          padding: '2px 2px 4px' }}>
          <div style={{
            width: 28, height: 28, borderRadius: R.sm,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: T.fg, fontSize: 22, fontWeight: 300, lineHeight: 1,
          }}>+</div>
          <div style={{
            width: 28, height: 28, borderRadius: R.sm,
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            color: T.fgSubtle, fontSize: 18, fontWeight: 400, lineHeight: 1, cursor: 'pointer',
          }}>×</div>
        </div>

        {/* title */}
        <div style={{ padding: '0 2px 8px', display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <div style={{ ...TYPE.h2, fontFamily: FONT, color: T.fg }}>New…</div>
          {ap && (
            <div style={{
              ...TYPE.caption, fontFamily: MONO, color: T[PICKER_V2_ENTRIES.find(e => e.id === ap).hue],
              fontSize: 11, fontWeight: 500, letterSpacing: 0.2,
            }}>→ {PICKER_V2_ENTRIES.find(e => e.id === ap).name.toLowerCase()}</div>
          )}
        </div>

        {/* name field — dashed, with keyboard glyph */}
        <div style={{
          border: `1.5px dashed ${focused ? T.teal : T.borderStrong}`,
          borderRadius: R.md,
          padding: '12px 14px',
          background: focused ? T.surface : 'transparent',
          display: 'flex', alignItems: 'center', gap: 10,
          marginBottom: 14,
        }}>
          <span style={{ color: T.fgFaint, fontSize: 14, lineHeight: 1, fontFamily: MONO }}>⌨</span>
          {typedName ? (
            <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 15, fontWeight: 500 }}>
              {typedName}
              {focused && <span style={{
                display: 'inline-block', width: 1.5, height: 16, background: T.fg,
                verticalAlign: -3, marginLeft: 2, animation: 'p2blink 1s steps(2) infinite',
              }} />}
            </span>
          ) : (
            <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fgFaint, fontSize: 14, fontWeight: 400 }}>
              type a name first… auto-picks a type
            </span>
          )}
        </div>

        {/* 2-col grid */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
          {PICKER_V2_ENTRIES.map(e => (
            <PickerCardV2
              key={e.id} T={T} entry={e}
              highlighted={ap === e.id}
              dimmed={!!ap && ap !== e.id}
            />
          ))}
        </div>

        {/* footer caption */}
        <div style={{
          marginTop: 14, padding: '0 6px',
          ...TYPE.caption, fontFamily: MONO,
          color: T.fgFaint, fontSize: 11, fontWeight: 400, textAlign: 'center',
          letterSpacing: 0.1,
        }}>
          all eight share the same underlying item · pick = preset
        </div>
      </div>

      <style>{`
        @keyframes p2blink { to { visibility: hidden; } }
      `}</style>
    </div>
  );
}

function PickerV2Open({ T, typedName, focused, autoPicked, tone }) {
  return (
    <div style={{ position: 'relative', height: '100%' }}>
      <PickerClosed T={T} />
      <PickerV2Sheet T={T} typedName={typedName} focused={focused} autoPicked={autoPicked} tone={tone} />
    </div>
  );
}

Object.assign(window, {
  PICKER_V2_ENTRIES, autoPickFor,
  PickerCardV2, PickerV2Sheet, PickerV2Open,
});
