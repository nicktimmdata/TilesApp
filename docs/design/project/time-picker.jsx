// time-picker.jsx
// HH:MM picker exploration for TilesApp.
//
// Context: the M1 Routine / Habit forms have a "Time of day" chip row
// (Morning / Afternoon / Evening / Anytime) and Routine's advanced area
// has a "+ Set time" chip with no picker spec behind it. This file
// proposes four sheet variants + one inline variant for HH:MM, plus the
// in-form chip states before/after a time is set.
//
// Aesthetic rules (per CLAUDE.md):
//   · Mono digits, Inter Tight for labels
//   · 8pt grid, flat, dense — no gradients, no rounded-accent cards
//   · Light + dark both work via TOKENS[mode]
//   · No emoji glyphs; geometric only (− + · 🠉🠋 use ▲ ▼)

// ── shared bits ──────────────────────────────────────────────

function pad2(n) { return String(n).padStart(2, '0'); }

// dimmed form behind the sheet — same vocabulary as Routine.empty
function FormBehind({ T, kind = 'routine', title = 'Evening wind-down' }) {
  return (
    <div style={{ flex: 1, background: T.bg, padding: '14px 16px 24px',
      display: 'flex', flexDirection: 'column', gap: 14, opacity: 0.55,
      pointerEvents: 'none' }}>
      {/* app bar mock */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12,
        ...TYPE.body, fontFamily: FONT, color: T.fgMuted, fontSize: 14 }}>
        <span style={{ fontSize: 18 }}>←</span>
        <span style={{ flex: 1, fontWeight: 600, color: T.fg, fontSize: 16 }}>New routine</span>
        <span style={{ ...TYPE.caption, color: T.fgFaint }}>Save</span>
      </div>
      {/* title */}
      <div style={{ ...TYPE.body, fontFamily: FONT, fontSize: 22, fontWeight: 600,
        color: T.fg, paddingBottom: 6, borderBottom: `1px solid ${T.border}` }}>
        {title}
      </div>
      {/* labels + chips skeletons */}
      <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
        letterSpacing: 0.6, fontSize: 10.5, textTransform: 'uppercase' }}>Recurrence</div>
      <div style={{ display: 'flex', gap: 6 }}>
        {['Daily','Weekly','Monthly','Custom…'].map((c, i) => (
          <span key={c} style={{ ...TYPE.caption, fontFamily: FONT, fontSize: 13,
            padding: '6px 10px', borderRadius: R.pill,
            border: `1px solid ${i === 0 ? T.teal + '55' : T.border}`,
            background: i === 0 ? T.tealSoft : T.surface,
            color: i === 0 ? T.teal : T.fgMuted }}>{c}</span>
        ))}
      </div>
      <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
        letterSpacing: 0.6, fontSize: 10.5, textTransform: 'uppercase' }}>Time of day</div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {['Morning','Afternoon','Evening','Anytime'].map((c) => (
          <span key={c} style={{ ...TYPE.caption, fontFamily: FONT, fontSize: 13,
            padding: '6px 10px', borderRadius: R.pill,
            border: `1px solid ${T.border}`, background: T.surface, color: T.fgMuted }}>{c}</span>
        ))}
      </div>
      <div style={{ ...TYPE.caption, fontFamily: FONT, fontSize: 13,
        color: T.fgSubtle, padding: '8px 0', borderTop: `1px dashed ${T.border}`,
        marginTop: 4 }}>▾ More options</div>
    </div>
  );
}

// shared sheet chrome — overlay + sheet container
function Sheet({ T, title, sub, footer, height = 480, children, tinted = false, hue = 'teal' }) {
  const hueC = T[hue];
  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 50,
      display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
      <div style={{ position: 'absolute', inset: 0, background: T.overlay }} />
      <div style={{ position: 'relative', background: T.surface,
        borderTopLeftRadius: R.lg, borderTopRightRadius: R.lg,
        boxShadow: SHADOW.lg, height,
        display: 'flex', flexDirection: 'column',
        borderTop: tinted ? `2px solid ${hueC}` : 'none' }}>
        <div style={{ padding: '8px 0 0', display: 'flex', justifyContent: 'center' }}>
          <div style={{ width: 36, height: 4, background: T.borderStrong, borderRadius: 2 }} />
        </div>
        <div style={{ padding: '12px 18px 8px', display: 'flex', alignItems: 'baseline', gap: 10 }}>
          <div style={{ ...TYPE.h2, fontFamily: FONT, color: T.fg, fontSize: 17, fontWeight: 600 }}>{title}</div>
          {sub && (
            <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12.5 }}>{sub}</div>
          )}
          <div style={{ flex: 1 }} />
          <span style={{ color: T.fgSubtle, fontSize: 20 }}>×</span>
        </div>
        <div style={{ flex: 1, overflow: 'hidden' }}>{children}</div>
        {footer && (
          <div style={{ borderTop: `1px solid ${T.divider}`, padding: '12px 18px 18px',
            display: 'flex', gap: 10 }}>{footer}</div>
        )}
      </div>
    </div>
  );
}

// reusable Confirm/Cancel footer
function Footer({ T, hue = 'teal', label = 'Set 07:00' }) {
  return (
    <>
      <button style={{ flex: 1, padding: '12px 0', borderRadius: R.md,
        background: T.surface2, border: `1px solid ${T.border}`,
        ...TYPE.body, fontFamily: FONT, color: T.fgMuted, fontWeight: 600, fontSize: 14 }}>
        Cancel
      </button>
      <button style={{ flex: 2, padding: '12px 0', borderRadius: R.md,
        background: T[hue], border: `1px solid ${T[hue]}`,
        ...TYPE.body, fontFamily: FONT,
        color: hue === 'amber' || hue === 'olive' ? '#fff' : '#fff',
        fontWeight: 600, fontSize: 14, fontFamily: FONT }}>
        {label}
      </button>
    </>
  );
}

// ── A · Stepper sheet ─────────────────────────────────────────
// Two big mono digit groups, +/- buttons above and below each, AM/PM
// pill toggle on the right. Most TilesApp-native: matches the habit
// "Target per day" stepper aesthetic.

function StepperSheet({ T, hour = 7, minute = 0, ampm = 'AM', hue = 'teal' }) {
  return (
    <Sheet T={T} title="Set time" sub="2-tap precise" hue={hue}
      footer={<Footer T={T} hue={hue} label={`Set ${pad2(hour)}:${pad2(minute)} ${ampm}`} />}>
      <div style={{ padding: '20px 20px 16px', display: 'flex', alignItems: 'center',
        justifyContent: 'center', gap: 8 }}>
        <StepperColumn T={T} value={pad2(hour)} hue={hue} label="hour" />
        <div style={{ ...TYPE.body, fontFamily: MONO, color: T.fgFaint, fontSize: 44,
          lineHeight: 1, paddingBottom: 18 }}>:</div>
        <StepperColumn T={T} value={pad2(minute)} hue={hue} label="min" step={5} />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, marginLeft: 8,
          alignSelf: 'center', paddingTop: 6 }}>
          {['AM','PM'].map(v => (
            <div key={v} style={{ padding: '10px 14px', borderRadius: R.md,
              background: v === ampm ? T[hue + 'Soft'] : T.surface2,
              border: `1px solid ${v === ampm ? T[hue] + '55' : T.border}`,
              ...TYPE.body, fontFamily: MONO, fontSize: 14,
              color: v === ampm ? T[hue] : T.fgSubtle, fontWeight: 600,
              textAlign: 'center', minWidth: 44 }}>{v}</div>
          ))}
        </div>
      </div>
      {/* quick presets row */}
      <div style={{ padding: '4px 20px 0', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
          letterSpacing: 0.6, fontSize: 10.5, textTransform: 'uppercase' }}>Quick presets</div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {[['07:00','AM','Morning'],['12:00','PM','Noon'],['18:00','PM','Evening'],['22:00','PM','Night']]
            .map(([t,_,l]) => (
            <div key={t} style={{ display: 'inline-flex', alignItems: 'baseline', gap: 6,
              padding: '6px 10px', borderRadius: R.pill,
              border: `1px solid ${T.border}`, background: T.surface }}>
              <span style={{ ...TYPE.body, fontFamily: MONO, fontSize: 12.5, color: T.fg, fontWeight: 600 }}>{t}</span>
              <span style={{ ...TYPE.caption, fontFamily: FONT, fontSize: 11.5, color: T.fgSubtle }}>{l}</span>
            </div>
          ))}
        </div>
      </div>
    </Sheet>
  );
}

function StepperColumn({ T, value, hue, label, step = 1 }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
      <div style={{ width: 56, height: 32, borderRadius: R.sm, background: T.surface2,
        border: `1px solid ${T.border}`, color: T.fgMuted,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 14, fontFamily: FONT, fontWeight: 600 }}>▲</div>
      <div style={{ minWidth: 100, padding: '14px 12px',
        background: T[hue + 'Soft'], border: `1px solid ${T[hue]}33`,
        borderRadius: R.md,
        ...TYPE.body, fontFamily: MONO, fontSize: 56, lineHeight: 1,
        color: T[hue], fontWeight: 600, textAlign: 'center' }}>
        {value}
      </div>
      <div style={{ width: 56, height: 32, borderRadius: R.sm, background: T.surface2,
        border: `1px solid ${T.border}`, color: T.fgMuted,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 14, fontFamily: FONT, fontWeight: 600 }}>▼</div>
      <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgFaint,
        fontSize: 10.5, letterSpacing: 0.6, textTransform: 'uppercase' }}>
        {label}{step > 1 ? ` · ${step}` : ''}
      </div>
    </div>
  );
}

// ── B · Wheel sheet ───────────────────────────────────────────
// Two scrollable columns of mono digits, a centred selection band.
// Familiar iOS-pattern; flat treatment so it doesn't feel out of place.

function WheelSheet({ T, hour = 7, minute = 0, ampm = 'AM', hue = 'teal' }) {
  return (
    <Sheet T={T} title="Set time" sub="scroll · precise" hue={hue}
      footer={<Footer T={T} hue={hue} label={`Set ${pad2(hour)}:${pad2(minute)} ${ampm}`} />}>
      <div style={{ position: 'relative', padding: '20px 20px 8px',
        display: 'flex', justifyContent: 'center', gap: 12 }}>
        {/* selection band */}
        <div style={{ position: 'absolute', left: 24, right: 24, top: 90, height: 48,
          background: T[hue + 'Soft'], borderRadius: R.md,
          border: `1px solid ${T[hue]}33`, pointerEvents: 'none' }} />
        <WheelColumn T={T} center={pad2(hour)} hue={hue}
          values={['04','05','06',pad2(hour),'08','09','10']} />
        <div style={{ ...TYPE.body, fontFamily: MONO, color: T.fg, fontSize: 32,
          alignSelf: 'center', position: 'relative', zIndex: 1 }}>:</div>
        <WheelColumn T={T} center={pad2(minute)} hue={hue}
          values={['45','50','55',pad2(minute),'05','10','15']} />
        <WheelColumn T={T} center={ampm} hue={hue}
          values={['','','PM',ampm,'','','']} narrow />
      </div>
      {/* quick chips */}
      <div style={{ padding: '12px 20px 0', display: 'flex', flexDirection: 'column', gap: 8 }}>
        <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
          letterSpacing: 0.6, fontSize: 10.5, textTransform: 'uppercase' }}>Or pick</div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {['06:30','07:00','08:00','12:00','18:00','21:00'].map(t => (
            <span key={t} style={{ ...TYPE.body, fontFamily: MONO, fontSize: 12.5,
              padding: '5px 10px', borderRadius: R.pill,
              border: `1px solid ${T.border}`, background: T.surface,
              color: T.fgMuted, fontWeight: 600 }}>{t}</span>
          ))}
        </div>
      </div>
    </Sheet>
  );
}

function WheelColumn({ T, values, center, hue, narrow = false }) {
  return (
    <div style={{ width: narrow ? 56 : 92, display: 'flex', flexDirection: 'column',
      gap: 4, alignItems: 'center', position: 'relative' }}>
      {values.map((v, i) => {
        const isCenter = v === center;
        const dist = Math.abs(i - 3);
        const opacity = isCenter ? 1 : Math.max(0.12, 0.55 - dist * 0.15);
        return (
          <div key={i} style={{
            ...TYPE.body, fontFamily: MONO, fontSize: isCenter ? 28 : 22,
            lineHeight: '36px', height: 36,
            fontWeight: isCenter ? 700 : 500,
            color: isCenter ? T[hue] : T.fgMuted,
            opacity,
          }}>{v || '—'}</div>
        );
      })}
    </div>
  );
}

// ── C · Keypad sheet ──────────────────────────────────────────
// Big mono HH:MM display with cursor-style underline on the active
// pair, dialpad below. Fastest path for users who already know "0700".

function KeypadSheet({ T, entered = '0700', hue = 'teal' }) {
  const h = entered.slice(0, 2) || '__';
  const m = entered.slice(2, 4) || '__';
  return (
    <Sheet T={T} title="Set time" sub="type · 4 digits" hue={hue}
      footer={<Footer T={T} hue={hue} label={`Set ${h}:${m}`} />}>
      <div style={{ padding: '16px 24px 8px',
        display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 4 }}>
        <KeypadDigit T={T} v={h[0]} hue={hue} active={entered.length === 0} />
        <KeypadDigit T={T} v={h[1]} hue={hue} active={entered.length === 1} />
        <span style={{ ...TYPE.body, fontFamily: MONO, fontSize: 48, color: T.fgFaint,
          lineHeight: 1, padding: '0 4px' }}>:</span>
        <KeypadDigit T={T} v={m[0]} hue={hue} active={entered.length === 2} />
        <KeypadDigit T={T} v={m[1]} hue={hue} active={entered.length === 3} />
      </div>
      {/* AM/PM */}
      <div style={{ padding: '4px 24px 16px',
        display: 'flex', justifyContent: 'center', gap: 8 }}>
        {['AM','PM'].map(v => (
          <div key={v} style={{ padding: '6px 16px', borderRadius: R.pill,
            border: `1px solid ${v === 'AM' ? T[hue] + '55' : T.border}`,
            background: v === 'AM' ? T[hue + 'Soft'] : T.surface,
            ...TYPE.body, fontFamily: MONO, fontSize: 13,
            color: v === 'AM' ? T[hue] : T.fgMuted, fontWeight: 600 }}>{v}</div>
        ))}
      </div>
      {/* dialpad */}
      <div style={{ padding: '0 24px',
        display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6 }}>
        {['1','2','3','4','5','6','7','8','9','','0','⌫'].map((k, i) => (
          <div key={i} style={{ height: 44, borderRadius: R.md,
            background: k === '' ? 'transparent' : T.surface,
            border: k === '' ? 'none' : `1px solid ${T.border}`,
            ...TYPE.body, fontFamily: k === '⌫' ? FONT : MONO,
            fontSize: k === '⌫' ? 16 : 19, fontWeight: 500,
            color: k === '⌫' ? T.fgSubtle : T.fg,
            display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{k}</div>
        ))}
      </div>
    </Sheet>
  );
}

function KeypadDigit({ T, v, hue, active }) {
  return (
    <div style={{ width: 56, textAlign: 'center',
      ...TYPE.body, fontFamily: MONO, fontSize: 48, lineHeight: 1,
      color: v === '_' ? T.fgFaint : T[hue], fontWeight: 600,
      borderBottom: `2px solid ${active ? T[hue] : T.border}`,
      paddingBottom: 6 }}>
      {v === '_' ? <span style={{ color: T.fgFaint }}>_</span> : v}
    </div>
  );
}

// ── D · Hybrid · buckets seed a precise time ─────────────────
// Keeps the Morning/Afternoon/Evening vocabulary the user already knows
// but each bucket sets a real HH:MM the user can refine inline.
// This is the answer to Claude Code's complaint: bucket UX *and* a real
// time string in storage.

function HybridSheet({ T, bucket = 'Morning', time = '07:00', hue = 'teal' }) {
  return (
    <Sheet T={T} title="Set time" sub="bucket · refine" hue={hue} height={520}
      footer={<Footer T={T} hue={hue} label={`Set ${time}`} />}>
      <div style={{ padding: '12px 20px 8px',
        display: 'flex', flexDirection: 'column', gap: 14 }}>
        {/* bucket row */}
        <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
          letterSpacing: 0.6, fontSize: 10.5, textTransform: 'uppercase' }}>Bucket</div>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {[
            { label: 'Morning',   range: '06–11', dflt: '07:00' },
            { label: 'Afternoon', range: '12–17', dflt: '14:00' },
            { label: 'Evening',   range: '18–22', dflt: '19:30' },
            { label: 'Night',     range: '23–05', dflt: '22:00' },
          ].map(b => {
            const on = b.label === bucket;
            return (
              <div key={b.label} style={{ display: 'flex', flexDirection: 'column',
                alignItems: 'center', gap: 2,
                padding: '8px 12px', borderRadius: R.md, minWidth: 76,
                border: `1px solid ${on ? T[hue] + '55' : T.border}`,
                background: on ? T[hue + 'Soft'] : T.surface }}>
                <div style={{ ...TYPE.body, fontFamily: FONT, fontSize: 13, fontWeight: 600,
                  color: on ? T[hue] : T.fgMuted }}>{b.label}</div>
                <div style={{ ...TYPE.micro, fontFamily: MONO,
                  fontSize: 10.5, color: T.fgFaint, letterSpacing: 0.3 }}>{b.range}</div>
              </div>
            );
          })}
        </div>

        {/* precise refinement */}
        <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
          letterSpacing: 0.6, fontSize: 10.5, textTransform: 'uppercase',
          marginTop: 4 }}>Exact time</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12,
          padding: '14px 16px', borderRadius: R.md,
          background: T[hue + 'Soft'], border: `1px solid ${T[hue]}33` }}>
          <div style={{ ...TYPE.body, fontFamily: MONO, fontSize: 36, lineHeight: 1,
            color: T[hue], fontWeight: 600 }}>{time}</div>
          <div style={{ flex: 1 }} />
          <div style={{ display: 'flex', gap: 4 }}>
            {['−5','−1','+1','+5'].map(b => (
              <div key={b} style={{ width: 40, height: 32, borderRadius: R.sm,
                background: T.surface, border: `1px solid ${T.border}`,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                ...TYPE.body, fontFamily: MONO, fontSize: 12, fontWeight: 600,
                color: T.fgMuted }}>{b}</div>
            ))}
          </div>
        </div>

        {/* slider */}
        <div style={{ padding: '0 4px' }}>
          <div style={{ position: 'relative', height: 24 }}>
            <div style={{ position: 'absolute', left: 0, right: 0, top: 11,
              height: 2, background: T.border, borderRadius: 1 }} />
            <div style={{ position: 'absolute', left: 0, top: 11,
              width: '29%', height: 2, background: T[hue], borderRadius: 1 }} />
            <div style={{ position: 'absolute', left: '29%', top: 4,
              width: 16, height: 16, borderRadius: 8, background: T[hue],
              border: `2px solid ${T.surface}`, transform: 'translateX(-50%)' }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between',
            ...TYPE.micro, fontFamily: MONO, color: T.fgFaint, fontSize: 10.5, marginTop: 6 }}>
            <span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>23:59</span>
          </div>
        </div>

        {/* anytime escape hatch */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10,
          padding: '10px 14px', borderRadius: R.md,
          border: `1px dashed ${T.border}`, background: T.surface }}>
          <span style={{ width: 14, height: 14, borderRadius: 7, border: `1.5px solid ${T.fgFaint}` }} />
          <span style={{ ...TYPE.body, fontFamily: FONT, fontSize: 13, color: T.fgMuted }}>
            <strong style={{ color: T.fg, fontWeight: 600 }}>Anytime</strong>
            <span style={{ color: T.fgSubtle }}> · no specific slot, no reminders</span>
          </span>
        </div>
      </div>
    </Sheet>
  );
}

// ── E · Inline expand (no sheet) ─────────────────────────────
// The "+ Set time" chip expands inline inside the form. Stays in
// flow, no overlay. Use this for forms where the picker isn't the
// star of the show.

function InlineForm({ T, hue = 'teal', expanded = true, time = '07:00', ampm = 'AM' }) {
  return (
    <div style={{ flex: 1, background: T.bg, padding: '14px 16px 24px',
      display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12,
        ...TYPE.body, fontFamily: FONT, color: T.fgMuted, fontSize: 14 }}>
        <span style={{ fontSize: 18 }}>←</span>
        <span style={{ flex: 1, fontWeight: 600, color: T.fg, fontSize: 16 }}>New routine</span>
        <span style={{ ...TYPE.caption, color: T[hue], fontWeight: 600 }}>Save</span>
      </div>
      <div style={{ ...TYPE.body, fontFamily: FONT, fontSize: 22, fontWeight: 600,
        color: T.fg, paddingBottom: 6, borderBottom: `1px solid ${T.border}` }}>
        Evening wind-down
      </div>

      <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
        letterSpacing: 0.6, fontSize: 10.5, textTransform: 'uppercase' }}>Recurrence</div>
      <div style={{ display: 'flex', gap: 6 }}>
        {['Daily','Weekly','Monthly'].map((c, i) => (
          <span key={c} style={{ ...TYPE.caption, fontFamily: FONT, fontSize: 13,
            padding: '6px 10px', borderRadius: R.pill,
            border: `1px solid ${i === 0 ? T[hue] + '55' : T.border}`,
            background: i === 0 ? T[hue + 'Soft'] : T.surface,
            color: i === 0 ? T[hue] : T.fgMuted }}>{c}</span>
        ))}
      </div>

      {/* the inline time row */}
      <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
        letterSpacing: 0.6, fontSize: 10.5, textTransform: 'uppercase' }}>Time of day</div>

      {!expanded ? (
        <div style={{ display: 'flex', gap: 6 }}>
          <span style={{ ...TYPE.body, fontFamily: FONT, fontSize: 13,
            padding: '6px 10px', borderRadius: R.pill,
            border: `1px dashed ${T.borderStrong}`, background: 'transparent',
            color: T.fgMuted, fontWeight: 500 }}>+ Set time</span>
          <span style={{ ...TYPE.body, fontFamily: FONT, fontSize: 13,
            padding: '6px 10px', borderRadius: R.pill,
            border: `1px solid ${T.border}`, background: T.surface, color: T.fgMuted }}>
            Anytime
          </span>
        </div>
      ) : (
        <div style={{ background: T.surface, border: `1px solid ${T[hue]}55`,
          borderRadius: R.md, padding: 14, display: 'flex',
          flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{ flex: 1, display: 'flex', alignItems: 'baseline', gap: 4 }}>
              <span style={{ ...TYPE.body, fontFamily: MONO, fontSize: 40,
                lineHeight: 1, color: T[hue], fontWeight: 600 }}>{time}</span>
              <span style={{ ...TYPE.body, fontFamily: MONO, fontSize: 14,
                color: T.fgSubtle, fontWeight: 600 }}>{ampm}</span>
            </div>
            <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
              fontSize: 12 }}>tap to edit</span>
          </div>
          {/* steppers */}
          <div style={{ display: 'flex', gap: 6 }}>
            {[
              { l: 'HR −', a: 'left' }, { l: 'HR +', a: 'left' },
              { l: 'MIN −5', a: 'right' }, { l: 'MIN +5', a: 'right' },
            ].map((b, i) => (
              <div key={i} style={{ flex: 1, padding: '8px 0', borderRadius: R.sm,
                background: T.surface2, border: `1px solid ${T.border}`,
                ...TYPE.body, fontFamily: MONO, fontSize: 12, fontWeight: 600,
                color: T.fgMuted, textAlign: 'center' }}>{b.l}</div>
            ))}
          </div>
          {/* presets */}
          <div style={{ display: 'flex', gap: 4, flexWrap: 'wrap' }}>
            {['06:30','07:00','08:00','12:00','18:00','21:00'].map(t => (
              <span key={t} style={{ ...TYPE.body, fontFamily: MONO, fontSize: 11.5,
                padding: '4px 8px', borderRadius: R.pill,
                border: `1px solid ${t === time ? T[hue] + '55' : T.border}`,
                background: t === time ? T[hue + 'Soft'] : 'transparent',
                color: t === time ? T[hue] : T.fgSubtle, fontWeight: 600 }}>{t}</span>
            ))}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12 }}>
              Reminder · <strong style={{ color: T.fgMuted }}>10 min before</strong>
            </span>
            <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.danger, fontSize: 12, fontWeight: 600 }}>
              Clear
            </span>
          </div>
        </div>
      )}

      <div style={{ ...TYPE.caption, fontFamily: FONT, fontSize: 13,
        color: T.fgSubtle, padding: '8px 0', borderTop: `1px dashed ${T.border}`,
        marginTop: 4 }}>▾ More options</div>
    </div>
  );
}

// ── In-context · chip-state ───────────────────────────────────
// The Routine form before/after a time is set, to show what the
// "+ Set time" chip resolves to.

function FormChipState({ T, hue = 'teal', filled = false }) {
  return (
    <div style={{ flex: 1, background: T.bg, padding: '14px 16px 24px',
      display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12,
        ...TYPE.body, fontFamily: FONT, color: T.fgMuted, fontSize: 14 }}>
        <span style={{ fontSize: 18 }}>←</span>
        <span style={{ flex: 1, fontWeight: 600, color: T.fg, fontSize: 16 }}>New routine</span>
        <span style={{ ...TYPE.caption, color: T[hue], fontWeight: 600 }}>Save</span>
      </div>
      <div style={{ ...TYPE.body, fontFamily: FONT, fontSize: 22, fontWeight: 600,
        color: T.fg, paddingBottom: 6, borderBottom: `1px solid ${T.border}` }}>
        Evening wind-down
      </div>

      <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
        letterSpacing: 0.6, fontSize: 10.5, textTransform: 'uppercase' }}>Recurrence</div>
      <div style={{ display: 'flex', gap: 6 }}>
        {['Daily','Weekly','Monthly','Custom…'].map((c, i) => (
          <span key={c} style={{ ...TYPE.caption, fontFamily: FONT, fontSize: 13,
            padding: '6px 10px', borderRadius: R.pill,
            border: `1px solid ${i === 0 ? T[hue] + '55' : T.border}`,
            background: i === 0 ? T[hue + 'Soft'] : T.surface,
            color: i === 0 ? T[hue] : T.fgMuted }}>{c}</span>
        ))}
      </div>

      <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
        letterSpacing: 0.6, fontSize: 10.5, textTransform: 'uppercase' }}>Time of day</div>
      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
        {filled ? (
          <>
            <span style={{ display: 'inline-flex', alignItems: 'baseline', gap: 6,
              ...TYPE.body, fontFamily: FONT, fontSize: 13,
              padding: '6px 10px', borderRadius: R.pill,
              border: `1px solid ${T[hue]}55`, background: T[hue + 'Soft'],
              color: T[hue], fontWeight: 600 }}>
              <span style={{ fontFamily: MONO }}>19:30</span>
              <span style={{ ...TYPE.caption, color: T[hue], opacity: 0.7, fontWeight: 500 }}>· Evening</span>
            </span>
            <span style={{ ...TYPE.body, fontFamily: FONT, fontSize: 13,
              padding: '6px 10px', borderRadius: R.pill,
              border: `1px solid ${T.border}`, background: T.surface,
              color: T.fgMuted }}>Change</span>
          </>
        ) : (
          <>
            <span style={{ ...TYPE.body, fontFamily: FONT, fontSize: 13,
              padding: '6px 10px', borderRadius: R.pill,
              border: `1px dashed ${T.borderStrong}`, background: 'transparent',
              color: T.fgMuted, fontWeight: 500 }}>+ Set time</span>
            <span style={{ ...TYPE.body, fontFamily: FONT, fontSize: 13,
              padding: '6px 10px', borderRadius: R.pill,
              border: `1px solid ${T.border}`, background: T.surface, color: T.fgMuted }}>
              Anytime
            </span>
          </>
        )}
      </div>

      {filled && (
        <div style={{ background: T.surface, border: `1px solid ${T.border}`,
          borderRadius: R.md, padding: '10px 12px',
          display: 'flex', alignItems: 'center', gap: 10 }}>
          <span style={{ width: 6, height: 6, borderRadius: 3, background: T.amber }} />
          <span style={{ ...TYPE.caption, fontFamily: FONT, fontSize: 12.5, color: T.fgMuted }}>
            Reminder · <strong style={{ color: T.fg, fontWeight: 600 }}>10 min before</strong>
          </span>
          <span style={{ flex: 1 }} />
          <span style={{ ...TYPE.caption, fontFamily: FONT, fontSize: 12, color: T.fgSubtle }}>change</span>
        </div>
      )}

      <div style={{ ...TYPE.caption, fontFamily: FONT, fontSize: 13,
        color: T.fgSubtle, padding: '8px 0', borderTop: `1px dashed ${T.border}`,
        marginTop: 4 }}>▾ More options</div>
    </div>
  );
}

// ── Composer · sheet over dimmed form ────────────────────────
function SheetOverForm({ T, sheet }) {
  return (
    <div style={{ position: 'relative', flex: 1, display: 'flex',
      flexDirection: 'column', background: T.bg, overflow: 'hidden' }}>
      <FormBehind T={T} />
      {sheet}
    </div>
  );
}

// ── Data-model handoff card ──────────────────────────────────
function ModelCard({ T }) {
  const code = (s) => ({ fontFamily: MONO, fontSize: 12, color: T.fg,
    background: T.surface2, padding: '1px 6px', borderRadius: 3, border: `1px solid ${T.border}` });
  return (
    <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: R.lg,
      padding: 24, display: 'flex', flexDirection: 'column', gap: 14, height: '100%',
      boxSizing: 'border-box', overflow: 'auto' }}>
      <div style={{ ...TYPE.h2, fontFamily: FONT, color: T.fg, fontSize: 17, fontWeight: 600 }}>
        Handoff · data model
      </div>
      <div style={{ ...TYPE.bodyR, fontFamily: FONT, color: T.fgMuted, fontSize: 13, lineHeight: 1.5 }}>
        Today the Routine / Habit forms store time as a bucket enum
        (<span style={code(T)}>'morning' | 'afternoon' | 'evening' | 'anytime'</span>). That's why
        Claude Code is yelling — scheduler can't dispatch a reminder against a bucket.
      </div>
      <div style={{ ...TYPE.h2, fontFamily: FONT, color: T.fg, fontSize: 14, fontWeight: 600,
        marginTop: 4 }}>Proposed shape</div>
      <pre style={{ ...TYPE.mono, fontSize: 12, lineHeight: 1.5,
        background: T.surface2, border: `1px solid ${T.border}`, borderRadius: R.md,
        padding: 12, margin: 0, color: T.fg, whiteSpace: 'pre-wrap' }}>
{`time_of_day:
  kind: 'specific' | 'anytime'
  hhmm: '07:00' | null       // 24h, null when anytime
  bucket: 'morning' | 'afternoon'
        | 'evening' | 'night' | null
        // derived from hhmm, used for grouping`}
      </pre>
      <div style={{ ...TYPE.bodyR, fontFamily: FONT, color: T.fgMuted, fontSize: 13, lineHeight: 1.5 }}>
        Bucket stays in the model as a <em>derived</em> field — UI keeps the soft vocabulary for
        list grouping ("evening routines"), scheduler only ever reads <span style={code(T)}>hhmm</span>.
      </div>
      <div style={{ ...TYPE.h2, fontFamily: FONT, color: T.fg, fontSize: 14, fontWeight: 600,
        marginTop: 4 }}>UI states</div>
      <ul style={{ ...TYPE.bodyR, fontFamily: FONT, color: T.fgMuted, fontSize: 13,
        margin: 0, paddingLeft: 18, lineHeight: 1.6 }}>
        <li>No time set → dashed <span style={code(T)}>+ Set time</span> chip + active Anytime chip.</li>
        <li>Time set → filled chip <span style={code(T)}>19:30 · Evening</span> + secondary Change chip.</li>
        <li>Reminder offset is a sibling field, only shown when <span style={code(T)}>hhmm != null</span>.</li>
      </ul>
      <div style={{ ...TYPE.h2, fontFamily: FONT, color: T.fg, fontSize: 14, fontWeight: 600,
        marginTop: 4 }}>Affected forms</div>
      <ul style={{ ...TYPE.bodyR, fontFamily: FONT, color: T.fgMuted, fontSize: 13,
        margin: 0, paddingLeft: 18, lineHeight: 1.6 }}>
        <li>Routine (was chips; now picker)</li>
        <li>Habit (advanced chips; now picker behind +Set time)</li>
        <li>Reminder (already HH:MM — picker reuses this)</li>
        <li>Event (start time; picker reuses this)</li>
        <li>Per-instance overrides on the schedule-rule editor</li>
      </ul>
    </div>
  );
}

Object.assign(window, {
  StepperSheet, WheelSheet, KeypadSheet, HybridSheet,
  InlineForm, FormChipState, SheetOverForm, ModelCard, FormBehind,
});
