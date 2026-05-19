// recurrence-screens.jsx
// CQ-A: what renders below the top-level Daily / Weekly / Monthly chip
// row when Weekly or Monthly is selected. Plus the Custom… escape.
//
// Each variant is a complete Routine form so the sub-picker is read in
// context with the rest of the form, not as a free-floating component.

// ─── current state (problem) ────────────────────────────────

function RecCurrent({ T, on = 'weekly' }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: T.bg }}>
      <RHStatusBar T={T} />
      <RHHeader T={T} />
      <RHFormBody T={T}>
        <RHFieldLabel T={T}>Title</RHFieldLabel>
        <RHTextField T={T} value="Evening wind-down" large />
        <RHFieldLabel T={T}>Recurrence</RHFieldLabel>
        <RHChipRow T={T}>
          <RHChip T={T} on={on === 'daily'} hue="teal">Daily</RHChip>
          <RHChip T={T} on={on === 'weekly'} hue="teal">Weekly</RHChip>
          <RHChip T={T} on={on === 'monthly'} hue="teal">Monthly</RHChip>
          <RHChip T={T}>Custom…</RHChip>
        </RHChipRow>
        {/* the hole — nothing renders here today */}
        <div style={{ margin: '20px 0 0', padding: '24px 12px',
          border: `1.5px dashed ${T.borderStrong}`, borderRadius: R.md,
          background: T.surface2 + '55',
          ...TYPE.caption, fontFamily: MONO, fontSize: 12, color: T.fgFaint,
          textAlign: 'center', lineHeight: 1.5 }}>
          no sub-picker — Weekly saves as<br/>
          <span style={{ color: T.fgSubtle }}>{`{ kind: 'weekly' }`}</span> with no `byday`,<br/>
          scheduler has to guess which weekdays
        </div>
        <RHFieldLabel T={T} optional>Time of day</RHFieldLabel>
        <RHChipRow T={T}>
          <RHChip T={T}>Morning</RHChip>
          <RHChip T={T}>Afternoon</RHChip>
          <RHChip T={T} on hue="teal">Evening</RHChip>
          <RHChip T={T}>Anytime</RHChip>
        </RHChipRow>
        <RHMore T={T} count="count taps · specific time · labels" />
      </RHFormBody>
    </div>
  );
}

// ─── Weekly · A — inline weekday chips ───────────────────────
// Cleanest: 7 round day chips appear below the Weekly chip.

function WeeklyA({ T, selected = [1, 3, 5], filledChip = true }) {
  const label = (sel) => {
    const longs = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
    if (sel.length === 7) return 'Every day';
    if (sel.length === 5 && sel.every(d => d >= 1 && d <= 5)) return 'Weekdays';
    if (sel.length === 2 && sel.includes(0) && sel.includes(6)) return 'Weekends';
    return sel.map(i => longs[i].slice(0, 3)).join(', ');
  };
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: T.bg }}>
      <RHStatusBar T={T} />
      <RHHeader T={T} />
      <RHFormBody T={T}>
        <RHFieldLabel T={T}>Title</RHFieldLabel>
        <RHTextField T={T} value="Evening wind-down" large />
        <RHFieldLabel T={T}>Recurrence</RHFieldLabel>
        <RHChipRow T={T}>
          <RHChip T={T}>Daily</RHChip>
          <RHChip T={T} on hue="teal">
            {filledChip ? `Weekly · ${label(selected)}` : 'Weekly'}
          </RHChip>
          <RHChip T={T}>Monthly</RHChip>
          <RHChip T={T}>Custom…</RHChip>
        </RHChipRow>
        <RHSubCard T={T}>
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
            fontSize: 10.5, letterSpacing: 0.6, marginBottom: 8, textTransform: 'uppercase' }}>
            Every week on
          </div>
          <RHWeekdayChips T={T} selected={selected} />
          <RHSummary T={T}>
            {`byday: [${selected.map(i => ['SU','MO','TU','WE','TH','FR','SA'][i]).join(', ')}]`}
          </RHSummary>
        </RHSubCard>
        <RHFieldLabel T={T} optional>Time of day</RHFieldLabel>
        <RHChipRow T={T}>
          <RHChip T={T}>Morning</RHChip>
          <RHChip T={T}>Afternoon</RHChip>
          <RHChip T={T} on hue="teal">Evening</RHChip>
          <RHChip T={T}>Anytime</RHChip>
        </RHChipRow>
        <RHMore T={T} count="count taps · specific time · labels" />
      </RHFormBody>
    </div>
  );
}

// ─── Weekly · B — preset row + per-day overrides ──────────────
// Adds "Every day / Weekdays / Weekends" preset chips above the per-day
// chips. Preset is a write-through to the per-day state, not parallel.

function WeeklyB({ T, selected = [1, 2, 3, 4, 5], preset = 'weekdays' }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: T.bg }}>
      <RHStatusBar T={T} />
      <RHHeader T={T} />
      <RHFormBody T={T}>
        <RHFieldLabel T={T}>Title</RHFieldLabel>
        <RHTextField T={T} value="Morning stretch" large />
        <RHFieldLabel T={T}>Recurrence</RHFieldLabel>
        <RHChipRow T={T}>
          <RHChip T={T}>Daily</RHChip>
          <RHChip T={T} on hue="teal">Weekly · Weekdays</RHChip>
          <RHChip T={T}>Monthly</RHChip>
          <RHChip T={T}>Custom…</RHChip>
        </RHChipRow>
        <RHSubCard T={T}>
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
            fontSize: 10.5, letterSpacing: 0.6, marginBottom: 8, textTransform: 'uppercase' }}>
            Quick preset
          </div>
          <RHChipRow T={T} style={{ marginBottom: 12 }}>
            <RHChip T={T} on={preset === 'every'} hue="teal" small>Every day</RHChip>
            <RHChip T={T} on={preset === 'weekdays'} hue="teal" small>Weekdays</RHChip>
            <RHChip T={T} on={preset === 'weekends'} hue="teal" small>Weekends</RHChip>
          </RHChipRow>
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
            fontSize: 10.5, letterSpacing: 0.6, marginBottom: 8, textTransform: 'uppercase' }}>
            Or pick days
          </div>
          <RHWeekdayChips T={T} selected={selected} />
        </RHSubCard>
        <RHFieldLabel T={T} optional>Time of day</RHFieldLabel>
        <RHChipRow T={T}>
          <RHChip T={T} on hue="teal">Morning</RHChip>
          <RHChip T={T}>Afternoon</RHChip>
          <RHChip T={T}>Evening</RHChip>
          <RHChip T={T}>Anytime</RHChip>
        </RHChipRow>
        <RHMore T={T} count="count taps · specific time · labels" />
      </RHFormBody>
    </div>
  );
}

// ─── Weekly · C — "Every N weeks on…" (in More options) ────────
// Compact stepper for interval lives behind More options; the basic
// chip stays clean for the 95% case.

function WeeklyC({ T, n = 2, selected = [2] }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: T.bg }}>
      <RHStatusBar T={T} />
      <RHHeader T={T} />
      <RHFormBody T={T}>
        <RHFieldLabel T={T}>Title</RHFieldLabel>
        <RHTextField T={T} value="Bi-weekly planning" large />
        <RHFieldLabel T={T}>Recurrence</RHFieldLabel>
        <RHChipRow T={T}>
          <RHChip T={T}>Daily</RHChip>
          <RHChip T={T} on hue="teal">Weekly · Tue · every 2</RHChip>
          <RHChip T={T}>Monthly</RHChip>
          <RHChip T={T}>Custom…</RHChip>
        </RHChipRow>
        <RHSubCard T={T}>
          {/* interval stepper */}
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 12 }}>
            <span style={{ ...TYPE.body, fontFamily: FONT, fontSize: 13, color: T.fgMuted }}>Every</span>
            <div style={{ display: 'inline-flex', alignItems: 'center',
              border: `1px solid ${T.border}`, borderRadius: R.md, background: T.surface }}>
              <div style={{ width: 28, height: 28, display: 'flex', alignItems: 'center',
                justifyContent: 'center', color: T.fgSubtle, ...TYPE.body, fontFamily: FONT,
                fontSize: 16 }}>−</div>
              <div style={{ width: 28, textAlign: 'center', ...TYPE.body,
                fontFamily: MONO, color: T.teal, fontSize: 15, fontWeight: 600 }}>{n}</div>
              <div style={{ width: 28, height: 28, display: 'flex', alignItems: 'center',
                justifyContent: 'center', color: T.teal, ...TYPE.body, fontFamily: FONT,
                fontSize: 16, background: T.tealSoft }}>+</div>
            </div>
            <span style={{ ...TYPE.body, fontFamily: FONT, fontSize: 13, color: T.fgMuted }}>
              weeks on
            </span>
          </div>
          <RHWeekdayChips T={T} selected={selected} />
          <RHSummary T={T}>
            {`freq: WEEKLY · interval: ${n} · byday: [${['SU','MO','TU','WE','TH','FR','SA'][selected[0]]}]`}
          </RHSummary>
        </RHSubCard>
        <RHFieldLabel T={T} optional>Time of day</RHFieldLabel>
        <RHChipRow T={T}>
          <RHChip T={T}>Morning</RHChip>
          <RHChip T={T} on hue="teal">Afternoon</RHChip>
          <RHChip T={T}>Evening</RHChip>
          <RHChip T={T}>Anytime</RHChip>
        </RHChipRow>
      </RHFormBody>
    </div>
  );
}

// ─── Monthly · A — day grid + last-day toggle ────────────────

function MonthlyA({ T, day = 12, lastDay = false }) {
  const selectedDays = lastDay ? [] : [day];
  const chipLabel = lastDay
    ? 'Monthly · Last day'
    : `Monthly · Day ${day}`;
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: T.bg }}>
      <RHStatusBar T={T} />
      <RHHeader T={T} />
      <RHFormBody T={T}>
        <RHFieldLabel T={T}>Title</RHFieldLabel>
        <RHTextField T={T} value="Rent · pay landlord" large />
        <RHFieldLabel T={T}>Recurrence</RHFieldLabel>
        <RHChipRow T={T}>
          <RHChip T={T}>Daily</RHChip>
          <RHChip T={T}>Weekly</RHChip>
          <RHChip T={T} on hue="teal">{chipLabel}</RHChip>
          <RHChip T={T}>Custom…</RHChip>
        </RHChipRow>
        <RHSubCard T={T}>
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
            fontSize: 10.5, letterSpacing: 0.6, marginBottom: 8, textTransform: 'uppercase' }}>
            On the
          </div>
          <RHMonthGrid T={T} selected={selectedDays} lastDay={lastDay} />
          <RHSummary T={T}>
            {lastDay
              ? `bymonthday: [-1]   // ‘last day’ sentinel`
              : `bymonthday: [${day}]`}
          </RHSummary>
        </RHSubCard>
        <RHFieldLabel T={T} optional>Time of day</RHFieldLabel>
        <RHChipRow T={T}>
          <RHChip T={T} on hue="teal">Morning</RHChip>
          <RHChip T={T}>Afternoon</RHChip>
          <RHChip T={T}>Evening</RHChip>
          <RHChip T={T}>Anytime</RHChip>
        </RHChipRow>
      </RHFormBody>
    </div>
  );
}

// ─── Monthly · B — day-of-week position (2nd Friday) ─────────
// Splits the sub-card into two modes: "Day of month" / "Day of week".

function MonthlyB({ T, mode = 'dow', ord = 2, dow = 5, day = 12 }) {
  const ords = ['1st','2nd','3rd','4th','Last'];
  const dows = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: T.bg }}>
      <RHStatusBar T={T} />
      <RHHeader T={T} />
      <RHFormBody T={T}>
        <RHFieldLabel T={T}>Title</RHFieldLabel>
        <RHTextField T={T} value="Board meeting prep" large />
        <RHFieldLabel T={T}>Recurrence</RHFieldLabel>
        <RHChipRow T={T}>
          <RHChip T={T}>Daily</RHChip>
          <RHChip T={T}>Weekly</RHChip>
          <RHChip T={T} on hue="teal">
            {mode === 'dom'
              ? `Monthly · Day ${day}`
              : `Monthly · ${ords[ord - 1]} ${dows[dow]}`}
          </RHChip>
          <RHChip T={T}>Custom…</RHChip>
        </RHChipRow>
        <RHSubCard T={T}>
          {/* mode segmented control */}
          <div style={{ display: 'flex', gap: 0, background: T.surface,
            border: `1px solid ${T.border}`, borderRadius: R.md, padding: 2, marginBottom: 12 }}>
            {[['dom','Day of month'], ['dow','Day of week']].map(([k, l]) => (
              <div key={k} style={{
                flex: 1, padding: '7px 0', borderRadius: R.sm,
                background: mode === k ? T.teal : 'transparent',
                color: mode === k ? '#fff' : T.fgMuted,
                ...TYPE.caption, fontFamily: FONT, fontSize: 12.5, fontWeight: 600,
                textAlign: 'center',
              }}>{l}</div>
            ))}
          </div>
          {mode === 'dom' ? (
            <RHMonthGrid T={T} selected={[day]} cellSize={32} />
          ) : (
            <div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8,
                ...TYPE.body, fontFamily: FONT, fontSize: 14, color: T.fgMuted, marginBottom: 12 }}>
                <span>On the</span>
                <span style={{ padding: '6px 10px', background: T.surface,
                  border: `1px solid ${T.borderStrong}`, borderRadius: R.sm,
                  ...TYPE.body, fontFamily: FONT, fontSize: 13, fontWeight: 600, color: T.fg }}>
                  {ords[ord - 1]} ▾
                </span>
                <span style={{ padding: '6px 10px', background: T.surface,
                  border: `1px solid ${T.borderStrong}`, borderRadius: R.sm,
                  ...TYPE.body, fontFamily: FONT, fontSize: 13, fontWeight: 600, color: T.fg }}>
                  {dows[dow]} ▾
                </span>
              </div>
              {/* visualize: 5-row x 7-col month preview with the matching cell lit */}
              <RHMonthPreview T={T} ord={ord} dow={dow} hue="teal" />
            </div>
          )}
          <RHSummary T={T}>
            {mode === 'dom'
              ? `bymonthday: [${day}]`
              : `byday: [${ord === 5 ? '-1' : ord}${['SU','MO','TU','WE','TH','FR','SA'][dow]}]`}
          </RHSummary>
        </RHSubCard>
        <RHFieldLabel T={T} optional>Time of day</RHFieldLabel>
        <RHChipRow T={T}>
          <RHChip T={T} on hue="teal">Morning</RHChip>
          <RHChip T={T}>Afternoon</RHChip>
          <RHChip T={T}>Evening</RHChip>
          <RHChip T={T}>Anytime</RHChip>
        </RHChipRow>
      </RHFormBody>
    </div>
  );
}

// tiny month preview for MonthlyB. Lights the ordinal-of-dow cell.
function RHMonthPreview({ T, ord, dow, hue = 'teal' }) {
  // assume month starts on Wed (representative)
  const start = 3; // 0=Sun..6=Sat — Wed
  const rows = [];
  let day = 1;
  for (let r = 0; r < 5; r++) {
    const row = [];
    for (let c = 0; c < 7; c++) {
      if (r === 0 && c < start) { row.push(null); continue; }
      if (day > 30) { row.push(null); continue; }
      row.push(day++);
    }
    rows.push(row);
  }
  // figure out which cells are `dow` and pick the `ord`-th
  let count = 0;
  let matchDay = null;
  if (ord === 5) {
    for (let r = rows.length - 1; r >= 0 && matchDay == null; r--) {
      if (rows[r][dow] != null) matchDay = rows[r][dow];
    }
  } else {
    for (let r = 0; r < rows.length && matchDay == null; r++) {
      if (rows[r][dow] != null) {
        count++;
        if (count === ord) matchDay = rows[r][dow];
      }
    }
  }
  return (
    <div style={{ background: T.surface, border: `1px solid ${T.divider}`,
      borderRadius: R.sm, padding: 8 }}>
      <div style={{ display: 'flex', gap: 2, marginBottom: 4 }}>
        {['S','M','T','W','T','F','S'].map((l, i) => (
          <div key={i} style={{ flex: 1, textAlign: 'center',
            ...TYPE.micro, fontFamily: FONT, color: T.fgFaint, fontSize: 10 }}>{l}</div>
        ))}
      </div>
      {rows.map((row, ri) => (
        <div key={ri} style={{ display: 'flex', gap: 2 }}>
          {row.map((d, ci) => {
            const isMatch = d === matchDay;
            const isCol = ci === dow;
            return (
              <div key={ci} style={{
                flex: 1, height: 20, borderRadius: 3,
                background: isMatch ? T[hue] : isCol ? T[hue + 'Soft'] : 'transparent',
                color: isMatch ? '#fff' : T.fgFaint,
                ...TYPE.caption, fontFamily: MONO, fontSize: 10, fontWeight: isMatch ? 700 : 500,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>{d ?? ''}</div>
            );
          })}
        </div>
      ))}
    </div>
  );
}

// ─── Monthly · C — compact "On the [Xth]" segmented bar ───────
// No grid — a horizontal scroll of day chips, plus "Last day" pin.
// Lower-precision affordance but eats less vertical space.

function MonthlyC({ T, day = 15 }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: T.bg }}>
      <RHStatusBar T={T} />
      <RHHeader T={T} />
      <RHFormBody T={T}>
        <RHFieldLabel T={T}>Title</RHFieldLabel>
        <RHTextField T={T} value="Pay credit card" large />
        <RHFieldLabel T={T}>Recurrence</RHFieldLabel>
        <RHChipRow T={T}>
          <RHChip T={T}>Daily</RHChip>
          <RHChip T={T}>Weekly</RHChip>
          <RHChip T={T} on hue="teal">Monthly · 15th</RHChip>
          <RHChip T={T}>Custom…</RHChip>
        </RHChipRow>
        <RHSubCard T={T}>
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
            fontSize: 10.5, letterSpacing: 0.6, marginBottom: 8, textTransform: 'uppercase' }}>
            On the
          </div>
          <div style={{ display: 'flex', gap: 6, overflowX: 'hidden', flexWrap: 'nowrap', paddingBottom: 4 }}>
            {[1, 5, 10, 15, 20, 25, 28].map(d => (
              <div key={d} style={{
                minWidth: 40, height: 40, borderRadius: R.sm,
                background: d === day ? T.teal : T.surface,
                border: `1px solid ${d === day ? T.teal : T.border}`,
                color: d === day ? '#fff' : T.fgMuted,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                ...TYPE.body, fontFamily: MONO, fontSize: 14, fontWeight: 600,
              }}>{d}</div>
            ))}
            <div style={{
              minWidth: 60, height: 40, borderRadius: R.sm,
              background: T.surface, border: `1px dashed ${T.borderStrong}`,
              color: T.fgSubtle,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              ...TYPE.caption, fontFamily: FONT, fontSize: 12, fontWeight: 500,
            }}>Other…</div>
          </div>
          <div style={{ marginTop: 10, padding: '8px 10px', borderRadius: R.md,
            border: `1px solid ${T.border}`, background: T.surface,
            display: 'flex', alignItems: 'center', gap: 10,
            ...TYPE.body, fontFamily: FONT, fontSize: 13, color: T.fgMuted }}>
            <span style={{ width: 14, height: 14, borderRadius: 3,
              border: `1.5px solid ${T.borderStrong}` }} />
            Last day of month
          </div>
          <RHSummary T={T}>bymonthday: [{day}]</RHSummary>
        </RHSubCard>
        <RHFieldLabel T={T} optional>Time of day</RHFieldLabel>
        <RHChipRow T={T}>
          <RHChip T={T} on hue="teal">Morning</RHChip>
          <RHChip T={T}>Afternoon</RHChip>
          <RHChip T={T}>Evening</RHChip>
          <RHChip T={T}>Anytime</RHChip>
        </RHChipRow>
      </RHFormBody>
    </div>
  );
}

// ─── Custom… escape — full-screen editor sheet ────────────────
// Tap Custom… → push a screen. Owns: interval, period, sub-picker, ends.

function CustomEditorScreen({ T }) {
  const period = 'weeks';
  const interval = 3;
  const selected = [1, 4];
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: T.bg }}>
      <RHStatusBar T={T} />
      <div style={{ padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 10,
        borderBottom: `1px solid ${T.border}`, background: T.surface }}>
        <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fgSubtle, fontSize: 14 }}>← Cancel</span>
        <div style={{ flex: 1, textAlign: 'center',
          ...TYPE.body, fontFamily: FONT, color: T.fg, fontWeight: 600, fontSize: 14 }}>
          Custom recurrence
        </div>
        <div style={{ background: T.teal, color: '#fff',
          ...TYPE.body, fontFamily: FONT, fontSize: 13, fontWeight: 600,
          padding: '7px 14px', borderRadius: R.pill, boxShadow: SHADOW.sm }}>Done</div>
      </div>
      <div style={{ flex: 1, padding: '14px 16px 24px', overflow: 'hidden' }}>
        {/* preview */}
        <div style={{ padding: '14px 14px',
          background: T.tealSoft, border: `1px solid ${T.teal}33`,
          borderRadius: R.md, marginBottom: 18,
          ...TYPE.body, fontFamily: MONO, fontSize: 13, color: T.teal, fontWeight: 600 }}>
          Every 3 weeks on Mon & Thu<br/>
          <span style={{ ...TYPE.caption, fontFamily: MONO, fontSize: 11, color: T.fgMuted,
            fontWeight: 500, letterSpacing: 0.2 }}>
            next 3: Mon Jun 1 · Thu Jun 4 · Mon Jun 22
          </span>
        </div>
        {/* interval + period */}
        <RHFieldLabel T={T}>Repeats</RHFieldLabel>
        <div style={{ display: 'flex', gap: 10, alignItems: 'stretch' }}>
          <div style={{ ...TYPE.body, fontFamily: FONT, fontSize: 14, color: T.fgMuted,
            alignSelf: 'center' }}>Every</div>
          <div style={{ display: 'inline-flex', alignItems: 'center',
            border: `1px solid ${T.border}`, borderRadius: R.md, background: T.surface }}>
            <div style={{ width: 32, height: 32, display: 'flex', alignItems: 'center',
              justifyContent: 'center', color: T.fgSubtle, fontSize: 18 }}>−</div>
            <div style={{ width: 36, textAlign: 'center', ...TYPE.body,
              fontFamily: MONO, color: T.teal, fontSize: 17, fontWeight: 600 }}>{interval}</div>
            <div style={{ width: 32, height: 32, display: 'flex', alignItems: 'center',
              justifyContent: 'center', color: T.teal, fontSize: 18, background: T.tealSoft }}>+</div>
          </div>
          <div style={{ flex: 1, display: 'flex',
            border: `1px solid ${T.border}`, borderRadius: R.md, padding: 2,
            background: T.surface, gap: 0 }}>
            {['days','weeks','months','years'].map(p => (
              <div key={p} style={{
                flex: 1, padding: '6px 0', textAlign: 'center', borderRadius: R.sm,
                background: p === period ? T.teal : 'transparent',
                color: p === period ? '#fff' : T.fgMuted,
                ...TYPE.caption, fontFamily: FONT, fontSize: 11.5, fontWeight: 600,
              }}>{p}</div>
            ))}
          </div>
        </div>
        {/* sub-picker */}
        <RHFieldLabel T={T}>On</RHFieldLabel>
        <RHWeekdayChips T={T} selected={selected} />
        {/* ends */}
        <RHFieldLabel T={T}>Ends</RHFieldLabel>
        <RHChipRow T={T}>
          <RHChip T={T} on hue="teal">Never</RHChip>
          <RHChip T={T}>On date…</RHChip>
          <RHChip T={T}>After…</RHChip>
        </RHChipRow>
      </div>
    </div>
  );
}

// ─── Cross-form parity row — same pattern in other forms ─────

function ParityReminder({ T }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: T.bg }}>
      <RHStatusBar T={T} />
      <RHHeader T={T} hue="amber" glyph="◔" name="Reminder" />
      <RHFormBody T={T}>
        <RHFieldLabel T={T}>Title</RHFieldLabel>
        <RHTextField T={T} value="Take vitamin D" large />
        <RHFieldLabel T={T}>When</RHFieldLabel>
        <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: R.md, padding: '12px',
          display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ flex: 1 }}>
            <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12 }}>Date · time</div>
            <div style={{ ...TYPE.body, fontFamily: MONO, color: T.fg, fontSize: 15, fontWeight: 500, marginTop: 2 }}>
              Tomorrow · 8:00 AM
            </div>
          </div>
          <span style={{ color: T.fgSubtle, fontSize: 16 }}>›</span>
        </div>
        <RHFieldLabel T={T} optional>Repeat</RHFieldLabel>
        <RHChipRow T={T}>
          <RHChip T={T}>Never</RHChip>
          <RHChip T={T}>Daily</RHChip>
          <RHChip T={T} on hue="amber">Weekly · M W F</RHChip>
        </RHChipRow>
        <RHSubCard T={T} hue="amber">
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
            fontSize: 10.5, letterSpacing: 0.6, marginBottom: 8, textTransform: 'uppercase' }}>
            Every week on
          </div>
          <RHWeekdayChips T={T} selected={[1, 3, 5]} hue="amber" />
        </RHSubCard>
      </RHFormBody>
    </div>
  );
}

function ParityEvent({ T }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: T.bg }}>
      <RHStatusBar T={T} />
      <RHHeader T={T} hue="plum" glyph="▦" name="Calendar Event" />
      <RHFormBody T={T}>
        <RHFieldLabel T={T}>Title</RHFieldLabel>
        <RHTextField T={T} value="Therapy" large />
        <RHFieldLabel T={T}>Starts</RHFieldLabel>
        <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: R.md,
          display: 'grid', gridTemplateColumns: '1.4fr 1fr' }}>
          <div style={{ padding: '12px', borderRight: `1px solid ${T.divider}` }}>
            <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12 }}>Date</div>
            <div style={{ ...TYPE.body, fontFamily: MONO, color: T.fg, fontSize: 15, marginTop: 2 }}>Thu, May 21</div>
          </div>
          <div style={{ padding: '12px' }}>
            <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12 }}>Time</div>
            <div style={{ ...TYPE.body, fontFamily: MONO, color: T.fg, fontSize: 15, marginTop: 2 }}>10:00 AM</div>
          </div>
        </div>
        <RHFieldLabel T={T} optional>Repeat</RHFieldLabel>
        <RHChipRow T={T}>
          <RHChip T={T}>Never</RHChip>
          <RHChip T={T} on hue="plum">Monthly · 2nd Thu</RHChip>
          <RHChip T={T}>Custom…</RHChip>
        </RHChipRow>
        <RHSubCard T={T} hue="plum">
          <div style={{ display: 'flex', gap: 0, background: T.surface,
            border: `1px solid ${T.border}`, borderRadius: R.md, padding: 2, marginBottom: 10 }}>
            {[['Day of month',false], ['Day of week',true]].map(([l, on]) => (
              <div key={l} style={{
                flex: 1, padding: '7px 0', borderRadius: R.sm,
                background: on ? T.plum : 'transparent',
                color: on ? '#fff' : T.fgMuted,
                ...TYPE.caption, fontFamily: FONT, fontSize: 12.5, fontWeight: 600,
                textAlign: 'center',
              }}>{l}</div>
            ))}
          </div>
          <RHMonthPreview T={T} ord={2} dow={4} hue="plum" />
        </RHSubCard>
      </RHFormBody>
    </div>
  );
}

// ─── data-model card ─────────────────────────────────────────

function RecModelCard({ T }) {
  return (
    <div style={{ padding: 24, background: '#f0eee9', height: '100%',
      display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ ...TYPE.title, fontFamily: FONT, fontSize: 18, color: T.fg, fontWeight: 600 }}>
        What the form persists
      </div>
      <div style={{ ...TYPE.body, fontFamily: FONT, fontSize: 13, color: T.fgMuted, lineHeight: 1.55 }}>
        Recurrence has its own object hanging off behavior_config. The top-level chips
        choose <code>freq</code>; sub-pickers fill in <code>byday</code>, <code>bymonthday</code>,
        or <code>interval</code>. Custom… opens the full editor and can write any combination.
      </div>
      <RHCode T={T}>{`recurrence:
  freq: 'daily' | 'weekly' | 'monthly' | null
  interval: number                  // 1 = every period
  byday:    ('SU'|'MO'|'TU'|'WE'|'TH'|'FR'|'SA' | '1MO'..'5MO' | '-1FR')[]?
  bymonthday: (1..31 | -1)[]?       // -1 = last day sentinel
  until:    'YYYY-MM-DD' | null
  count:    number | null`}</RHCode>
      <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
        letterSpacing: 0.6, margin: '6px 0 4px', textTransform: 'uppercase' }}>Default values when chip is tapped</div>
      <RHCode T={T}>{`Daily   → { freq:'daily',   interval:1 }
Weekly  → { freq:'weekly',  interval:1, byday:[<today's dow>] }
Monthly → { freq:'monthly', interval:1, bymonthday:[<today's date>] }`}</RHCode>
      <div style={{ ...TYPE.caption, fontFamily: FONT, fontSize: 12, color: T.fgSubtle,
        marginTop: 4, lineHeight: 1.5 }}>
        Tapping Weekly with no further input still produces a valid rule (today's weekday).
        User then refines via the sub-picker. Same for Monthly.
      </div>
    </div>
  );
}

Object.assign(window, {
  RecCurrent,
  WeeklyA, WeeklyB, WeeklyC,
  MonthlyA, MonthlyB, MonthlyC,
  RHMonthPreview,
  CustomEditorScreen,
  ParityReminder, ParityEvent,
  RecModelCard,
});
