// routine-slots.jsx
// CQ-B: how Routine renders multiple time slots in the form, and what
// ‘Anytime’ means in the data model.
//
// Reuses RH* helpers from recurrence-helpers.jsx so the form chrome
// matches everything else.

// ─── current state (problem) ────────────────────────────────

function SlotCurrent({ T }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: T.bg }}>
      <RHStatusBar T={T} />
      <RHHeader T={T} />
      <RHFormBody T={T}>
        <RHFieldLabel T={T}>Title</RHFieldLabel>
        <RHTextField T={T} value="Brush teeth" large />
        <RHFieldLabel T={T}>Recurrence</RHFieldLabel>
        <RHChipRow T={T}>
          <RHChip T={T} on hue="teal">Daily</RHChip>
          <RHChip T={T}>Weekly</RHChip>
          <RHChip T={T}>Monthly</RHChip>
        </RHChipRow>
        <RHFieldLabel T={T} optional>Time of day</RHFieldLabel>
        <RHChipRow T={T}>
          <RHChip T={T} on hue="teal">Morning</RHChip>
          <RHChip T={T}>Afternoon</RHChip>
          <RHChip T={T}>Evening</RHChip>
          <RHChip T={T}>Anytime</RHChip>
        </RHChipRow>
        {/* the hole: chip row is single-select; no way to say "morning AND evening" */}
        <div style={{ margin: '14px 0 0', padding: '14px 12px',
          border: `1.5px dashed ${T.borderStrong}`, borderRadius: R.md,
          background: T.surface2 + '55',
          ...TYPE.caption, fontFamily: MONO, fontSize: 12, color: T.fgFaint,
          textAlign: 'center', lineHeight: 1.6 }}>
          single-select chip row — no way to express<br/>
          <span style={{ color: T.fgSubtle }}>"morning <em>and</em> evening"</span>,
          no way to attach <span style={{ color: T.fgSubtle }}>07:00 / 21:00</span>
        </div>
        <RHFieldLabel T={T} optional>Specific time</RHFieldLabel>
        <RHChip T={T} dashed>+ Set time</RHChip>
        <div style={{ ...TYPE.caption, fontFamily: MONO, color: T.fgFaint,
          fontSize: 11.5, marginTop: 8 }}>
          (HybridSheet returns one HH:MM — no list)
        </div>
      </RHFormBody>
    </div>
  );
}

// ─── data model card (recommended) ────────────────────────────

function SlotModelCard({ T }) {
  return (
    <div style={{ padding: 24, background: '#f0eee9', height: '100%',
      display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ ...TYPE.title, fontFamily: FONT, fontSize: 18, color: T.fg, fontWeight: 600 }}>
        Recommended shape
      </div>
      <div style={{ ...TYPE.body, fontFamily: FONT, fontSize: 13, color: T.fgMuted, lineHeight: 1.55 }}>
        A Routine has an <em>array</em> of slots. Each slot is either a precise <code>hhmm</code>
        with a derived <code>bucket</code>, or marks itself as anytime. Empty array =
        no slots configured = the item recurs but the user hasn't pinned a time.
      </div>
      <RHCode T={T}>{`routine.slots: Slot[]

Slot =
  | { kind: 'specific', hhmm: '07:00', bucket: 'morning' }
  | { kind: 'anytime',  hhmm: null,    bucket: null }`}</RHCode>
      <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
        letterSpacing: 0.6, margin: '6px 0 4px', textTransform: 'uppercase' }}>
        Three states the form can be in
      </div>
      <RHCode T={T}>{`[]                         // not set — quiet recur, no time
[{ kind:'anytime' }]       // explicitly "no specific time"
[{ specific 07:00 },
 { specific 21:00 }]       // two slots per day`}</RHCode>
      <div style={{ ...TYPE.caption, fontFamily: FONT, fontSize: 12, color: T.fgSubtle,
        marginTop: 8, lineHeight: 1.55 }}>
        Scheduler reads <code>slots.filter(s =&gt; s.kind === 'specific')</code> when
        firing reminders. The single Anytime slot makes the user's intent explicit
        without making the daemon walk the list to figure out it should skip.
      </div>
    </div>
  );
}

// ─── Multi-slot · A — stacked slot rows ──────────────────────
// Each slot is its own row. Tap the row to edit; ✕ to remove.
// "+ Add time" at the bottom is the only entry point.

function SlotRow({ T, hhmm, bucket, anytime }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12,
      padding: '12px 12px', background: T.surface,
      border: `1px solid ${T.border}`, borderRadius: R.md, marginTop: 8 }}>
      <div style={{ width: 28, height: 28, borderRadius: R.sm,
        background: anytime ? T.surface2 : T.tealSoft,
        color: anytime ? T.fgSubtle : T.teal,
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>
        {anytime ? '∞' : '◷'}
      </div>
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column' }}>
        <div style={{ ...TYPE.body, fontFamily: MONO, fontSize: 16, color: T.fg, fontWeight: 600 }}>
          {anytime ? 'Anytime' : hhmm}
        </div>
        {!anytime && bucket && (
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 11.5 }}>
            {bucket}
          </div>
        )}
      </div>
      <span style={{ color: T.fgFaint, fontSize: 16, padding: 4 }}>✕</span>
    </div>
  );
}

function MultiA({ T, slots = [{ hhmm: '07:00', bucket: 'Morning' }, { hhmm: '21:00', bucket: 'Evening' }] }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: T.bg }}>
      <RHStatusBar T={T} />
      <RHHeader T={T} />
      <RHFormBody T={T}>
        <RHFieldLabel T={T}>Title</RHFieldLabel>
        <RHTextField T={T} value="Brush teeth" large />
        <RHFieldLabel T={T}>Recurrence</RHFieldLabel>
        <RHChipRow T={T}>
          <RHChip T={T} on hue="teal">Daily</RHChip>
          <RHChip T={T}>Weekly</RHChip>
          <RHChip T={T}>Monthly</RHChip>
        </RHChipRow>
        <RHFieldLabel T={T} optional>Times</RHFieldLabel>
        {slots.length === 0 && (
          <div style={{ padding: '14px 12px', background: T.surface,
            border: `1px dashed ${T.borderStrong}`, borderRadius: R.md,
            ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12.5,
            textAlign: 'center', lineHeight: 1.55 }}>
            No specific times — fires daily, no reminders
          </div>
        )}
        {slots.map((s, i) => (
          <SlotRow key={i} T={T} {...s} />
        ))}
        <div style={{
          marginTop: 8, padding: '10px 12px', borderRadius: R.md,
          border: `1px dashed ${T.borderStrong}`, background: T.surface2 + '55',
          display: 'flex', alignItems: 'center', gap: 8,
          ...TYPE.body, fontFamily: FONT, fontSize: 13, color: T.teal, fontWeight: 600,
        }}>
          <span style={{ fontSize: 14 }}>+</span>
          Add time
        </div>
      </RHFormBody>
    </div>
  );
}

// ─── Multi-slot · B — bucket toggles + slot pills ────────────
// Bucket chips stay as quick-arm. Behind each lit bucket, a small pill
// shows the slot HH:MM with edit affordance. "+ Add" appears inline.

function MultiB({ T, slots = [{ b: 'Morning', t: '07:00' }, { b: 'Evening', t: '21:00' }] }) {
  const lit = new Set(slots.map(s => s.b));
  const buckets = ['Morning', 'Afternoon', 'Evening', 'Anytime'];
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: T.bg }}>
      <RHStatusBar T={T} />
      <RHHeader T={T} />
      <RHFormBody T={T}>
        <RHFieldLabel T={T}>Title</RHFieldLabel>
        <RHTextField T={T} value="Brush teeth" large />
        <RHFieldLabel T={T}>Recurrence</RHFieldLabel>
        <RHChipRow T={T}>
          <RHChip T={T} on hue="teal">Daily</RHChip>
          <RHChip T={T}>Weekly</RHChip>
          <RHChip T={T}>Monthly</RHChip>
        </RHChipRow>
        <RHFieldLabel T={T} optional>Time of day · multi-select</RHFieldLabel>
        <RHChipRow T={T}>
          {buckets.map(b => (
            <RHChip key={b} T={T} on={lit.has(b)} hue="teal">{b}</RHChip>
          ))}
        </RHChipRow>
        {/* slot detail underneath each lit bucket */}
        <div style={{ marginTop: 12, background: T.surface,
          border: `1px solid ${T.border}`, borderRadius: R.md, overflow: 'hidden' }}>
          {slots.map((s, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 12,
              padding: '12px 14px',
              borderBottom: i < slots.length - 1 ? `1px solid ${T.divider}` : 'none' }}>
              <div style={{ width: 64, ...TYPE.caption, fontFamily: FONT,
                color: T.fgSubtle, fontSize: 12, textTransform: 'uppercase', letterSpacing: 0.4 }}>
                {s.b}
              </div>
              <div style={{ flex: 1, padding: '5px 10px',
                background: T.tealSoft, border: `1px solid ${T.teal}33`, borderRadius: R.pill,
                ...TYPE.body, fontFamily: MONO, fontSize: 13, color: T.teal,
                fontWeight: 600, display: 'inline-flex', alignSelf: 'flex-start', alignItems: 'center', gap: 6 }}>
                {s.t}
                <span style={{ fontSize: 10, color: T.fgSubtle }}>edit</span>
              </div>
              <span style={{ color: T.fgFaint, fontSize: 15 }}>✕</span>
            </div>
          ))}
        </div>
      </RHFormBody>
    </div>
  );
}

// ─── Multi-slot · C — day-bar timeline (visual) ──────────────
// A 24-hour day strip; slots are dots at their times. Tap an empty
// region of the strip to add a slot there.

function DayStrip({ T, slots = [], hue = 'teal' }) {
  // slots: [{ hhmm: '07:00' }, ...]
  const minToPct = (hhmm) => {
    const [h, m] = hhmm.split(':').map(Number);
    return ((h * 60 + m) / (24 * 60)) * 100;
  };
  const hueC = T[hue];
  return (
    <div style={{ position: 'relative', height: 80, marginTop: 4 }}>
      {/* bg strip with quartiles */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 28, height: 24,
        background: T.surface, border: `1px solid ${T.border}`, borderRadius: R.sm,
        display: 'flex' }}>
        {[0, 1, 2, 3].map(q => (
          <div key={q} style={{
            flex: 1,
            borderRight: q < 3 ? `1px solid ${T.divider}` : 'none',
            background: q === 0 ? T.surface : q === 1 ? T.surface
                       : q === 2 ? T.surface : T.surface,
          }} />
        ))}
      </div>
      {/* labels under quartiles */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 56,
        display: 'flex', ...TYPE.micro, fontFamily: MONO, color: T.fgFaint, fontSize: 9.5 }}>
        {['6a','noon','6p','12a'].map((l, i) => (
          <div key={i} style={{ flex: 1, textAlign: 'center' }}>{l}</div>
        ))}
      </div>
      {/* hour ticks above */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: 22, height: 6,
        display: 'flex', justifyContent: 'space-between' }}>
        {Array.from({ length: 25 }).map((_, i) => (
          <div key={i} style={{ width: 1, height: i % 6 === 0 ? 6 : 3,
            background: T.borderStrong, opacity: i % 6 === 0 ? 0.8 : 0.3 }} />
        ))}
      </div>
      {/* slot pins */}
      {slots.map((s, i) => (
        <div key={i} style={{
          position: 'absolute', top: 0,
          left: `calc(${minToPct(s.hhmm)}% - 22px)`,
          display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 2,
        }}>
          <div style={{ padding: '2px 6px', borderRadius: R.sm,
            background: hueC, color: '#fff',
            ...TYPE.caption, fontFamily: MONO, fontSize: 11, fontWeight: 600 }}>
            {s.hhmm}
          </div>
          <div style={{ width: 2, height: 12, background: hueC }} />
          <div style={{ width: 10, height: 10, borderRadius: 5,
            background: hueC, border: `2px solid ${T.surface}`,
            marginTop: -1 }} />
        </div>
      ))}
    </div>
  );
}

function MultiC({ T, slots = [{ hhmm: '07:00' }, { hhmm: '13:00' }, { hhmm: '21:00' }] }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: T.bg }}>
      <RHStatusBar T={T} />
      <RHHeader T={T} />
      <RHFormBody T={T}>
        <RHFieldLabel T={T}>Title</RHFieldLabel>
        <RHTextField T={T} value="Take medication" large />
        <RHFieldLabel T={T}>Recurrence</RHFieldLabel>
        <RHChipRow T={T}>
          <RHChip T={T} on hue="teal">Daily</RHChip>
          <RHChip T={T}>Weekly</RHChip>
          <RHChip T={T}>Monthly</RHChip>
        </RHChipRow>
        <RHFieldLabel T={T} optional>Times · {slots.length} per day</RHFieldLabel>
        <DayStrip T={T} slots={slots} />
        {/* compact slot list under the strip */}
        <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {slots.map((s, i) => (
            <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10,
              padding: '8px 12px', borderRadius: R.md,
              border: `1px solid ${T.divider}`, background: T.surface }}>
              <span style={{ ...TYPE.body, fontFamily: MONO, fontSize: 14, color: T.teal, fontWeight: 600 }}>
                {s.hhmm}
              </span>
              <span style={{ ...TYPE.caption, fontFamily: FONT, fontSize: 12, color: T.fgSubtle }}>
                {bucketFor(s.hhmm)}
              </span>
              <div style={{ flex: 1 }} />
              <span style={{ color: T.fgFaint, fontSize: 14 }}>edit</span>
              <span style={{ color: T.fgFaint, fontSize: 14, paddingLeft: 8 }}>✕</span>
            </div>
          ))}
          <div style={{ padding: '8px 12px', borderRadius: R.md,
            border: `1px dashed ${T.borderStrong}`, background: 'transparent',
            display: 'flex', alignItems: 'center', gap: 8,
            ...TYPE.body, fontFamily: FONT, fontSize: 13, color: T.teal, fontWeight: 600 }}>
            <span style={{ fontSize: 14 }}>+</span> Add time
          </div>
        </div>
      </RHFormBody>
    </div>
  );
}

function bucketFor(hhmm) {
  const h = parseInt(hhmm.split(':')[0], 10);
  if (h < 5)  return 'Night';
  if (h < 12) return 'Morning';
  if (h < 17) return 'Afternoon';
  if (h < 21) return 'Evening';
  return 'Night';
}

// ─── Anytime · A — exclusive chip ────────────────────────────
// "Anytime" sits in the bucket row as the 4th option, mutually exclusive
// with all the others. Picking it clears the slots array.

function AnytimeA({ T, anytime }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: T.bg }}>
      <RHStatusBar T={T} />
      <RHHeader T={T} />
      <RHFormBody T={T}>
        <RHFieldLabel T={T}>Title</RHFieldLabel>
        <RHTextField T={T} value="Stretch" large />
        <RHFieldLabel T={T}>Recurrence</RHFieldLabel>
        <RHChipRow T={T}>
          <RHChip T={T} on hue="teal">Daily</RHChip>
          <RHChip T={T}>Weekly</RHChip>
          <RHChip T={T}>Monthly</RHChip>
        </RHChipRow>
        <RHFieldLabel T={T} optional>Time of day</RHFieldLabel>
        <RHChipRow T={T}>
          <RHChip T={T} on={!anytime} hue="teal">Morning</RHChip>
          <RHChip T={T}>Afternoon</RHChip>
          <RHChip T={T}>Evening</RHChip>
          <span style={{ width: 1, height: 24, background: T.border, margin: '0 6px' }} />
          <RHChip T={T} on={anytime} hue="slate">∞ Anytime</RHChip>
        </RHChipRow>
        {anytime ? (
          <div style={{ marginTop: 14, padding: '12px 14px',
            background: T.slateSoft, border: `1px solid ${T.slate}33`, borderRadius: R.md,
            display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{ width: 32, height: 32, borderRadius: 16,
              background: T.slate + '22', color: T.slate,
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16 }}>∞</div>
            <div style={{ flex: 1 }}>
              <div style={{ ...TYPE.body, fontFamily: FONT, fontSize: 13, color: T.fg, fontWeight: 600 }}>
                Fires daily, no time slot
              </div>
              <div style={{ ...TYPE.caption, fontFamily: FONT, fontSize: 12, color: T.fgSubtle, marginTop: 2 }}>
                No reminders. Appears in Today's untimed section.
              </div>
            </div>
          </div>
        ) : (
          <>
            <RHFieldLabel T={T} optional>Times</RHFieldLabel>
            <SlotRow T={T} hhmm="07:00" bucket="Morning" />
            <div style={{ marginTop: 8, padding: '10px 12px', borderRadius: R.md,
              border: `1px dashed ${T.borderStrong}`,
              display: 'flex', alignItems: 'center', gap: 8,
              ...TYPE.body, fontFamily: FONT, fontSize: 13, color: T.teal, fontWeight: 600 }}>
              <span style={{ fontSize: 14 }}>+</span> Add time
            </div>
          </>
        )}
        <RHSummary T={T}>
          {anytime
            ? `slots: [{ kind: 'anytime' }]`
            : `slots: [{ kind: 'specific', hhmm: '07:00' }]`}
        </RHSummary>
      </RHFormBody>
    </div>
  );
}

// ─── Anytime · B — empty slots = anytime (no UI for it) ──────
// "Anytime" disappears as an explicit affordance. If user adds no slots,
// the routine is anytime by definition. Empty state caption explains.

function AnytimeB({ T, hasSlot }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: T.bg }}>
      <RHStatusBar T={T} />
      <RHHeader T={T} />
      <RHFormBody T={T}>
        <RHFieldLabel T={T}>Title</RHFieldLabel>
        <RHTextField T={T} value="Stretch" large />
        <RHFieldLabel T={T}>Recurrence</RHFieldLabel>
        <RHChipRow T={T}>
          <RHChip T={T} on hue="teal">Daily</RHChip>
          <RHChip T={T}>Weekly</RHChip>
          <RHChip T={T}>Monthly</RHChip>
        </RHChipRow>
        <RHFieldLabel T={T} optional>Times</RHFieldLabel>
        {hasSlot ? (
          <SlotRow T={T} hhmm="07:00" bucket="Morning" />
        ) : (
          <div style={{ padding: '14px 12px', background: T.surface,
            border: `1px dashed ${T.borderStrong}`, borderRadius: R.md,
            ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12.5,
            lineHeight: 1.55, textAlign: 'center' }}>
            <div style={{ color: T.fg, fontWeight: 600, fontSize: 13, marginBottom: 4 }}>
              No times set — fires daily, anytime
            </div>
            No reminders will be scheduled. Add a time to get nudged.
          </div>
        )}
        <div style={{
          marginTop: 8, padding: '10px 12px', borderRadius: R.md,
          border: `1px dashed ${T.borderStrong}`, background: T.surface2 + '55',
          display: 'flex', alignItems: 'center', gap: 8,
          ...TYPE.body, fontFamily: FONT, fontSize: 13, color: T.teal, fontWeight: 600,
        }}>
          <span style={{ fontSize: 14 }}>+</span> Add time
        </div>
        <RHSummary T={T}>
          {hasSlot
            ? `slots: [{ kind: 'specific', hhmm: '07:00' }]`
            : `slots: []      // empty = anytime`}
        </RHSummary>
      </RHFormBody>
    </div>
  );
}

// ─── Anytime · C — per-slot null ─────────────────────────────
// Each slot has a kind selector. "Anytime" is a thing a slot can be.
// Allows mixed cases like: morning at 7:00, plus an untimed midday slot
// the user wants to log but doesn't want pinged for.

function AnytimeC({ T, slots = [{ kind: 'specific', hhmm: '07:00' }, { kind: 'anytime' }] }) {
  return (
    <div style={{ flex: 1, display: 'flex', flexDirection: 'column', background: T.bg }}>
      <RHStatusBar T={T} />
      <RHHeader T={T} />
      <RHFormBody T={T}>
        <RHFieldLabel T={T}>Title</RHFieldLabel>
        <RHTextField T={T} value="Take medication" large />
        <RHFieldLabel T={T}>Recurrence</RHFieldLabel>
        <RHChipRow T={T}>
          <RHChip T={T} on hue="teal">Daily</RHChip>
          <RHChip T={T}>Weekly</RHChip>
          <RHChip T={T}>Monthly</RHChip>
        </RHChipRow>
        <RHFieldLabel T={T} optional>Slots</RHFieldLabel>
        {slots.map((s, i) => (
          <SlotRow key={i} T={T} hhmm={s.hhmm} bucket={s.hhmm ? bucketFor(s.hhmm) : null} anytime={s.kind === 'anytime'} />
        ))}
        <div style={{ marginTop: 8, padding: '10px 12px', borderRadius: R.md,
          border: `1px dashed ${T.borderStrong}`,
          display: 'flex', alignItems: 'center', gap: 8,
          ...TYPE.body, fontFamily: FONT, fontSize: 13, color: T.teal, fontWeight: 600 }}>
          <span style={{ fontSize: 14 }}>+</span> Add time
          <span style={{ flex: 1 }} />
          <span style={{ ...TYPE.caption, fontFamily: FONT, fontSize: 11.5, color: T.fgSubtle, fontWeight: 500 }}>
            or +Anytime
          </span>
        </div>
        <RHSummary T={T}>
          {`slots: [
  { kind: 'specific', hhmm: '07:00' },
  { kind: 'anytime' }
]`}
        </RHSummary>
      </RHFormBody>
    </div>
  );
}

// ─── Slot editor sheet (HybridSheet successor) ────────────────
// What opens when you tap "+ Add time" or an existing slot row.
// Per-slot, this proposes: pick a bucket OR a precise time, plus a
// reminder offset toggle. The Anytime option lives at the bottom as an
// explicit escape (Anytime model · variant A).

function SlotEditorSheet({ T, hue = 'teal', bucket = 'Morning', hhmm = '07:00' }) {
  const buckets = ['Morning','Afternoon','Evening','Night'];
  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 50,
      display: 'flex', flexDirection: 'column', justifyContent: 'flex-end' }}>
      <div style={{ position: 'absolute', inset: 0, background: T.overlay }} />
      <div style={{ position: 'relative', background: T.surface,
        borderTopLeftRadius: R.lg, borderTopRightRadius: R.lg,
        boxShadow: SHADOW.lg, paddingBottom: 14 }}>
        <div style={{ padding: '8px 0 0', display: 'flex', justifyContent: 'center' }}>
          <div style={{ width: 36, height: 4, background: T.borderStrong, borderRadius: 2 }} />
        </div>
        <div style={{ padding: '12px 18px 6px', display: 'flex', alignItems: 'baseline', gap: 10 }}>
          <div style={{ ...TYPE.h2, fontFamily: FONT, color: T.fg, fontSize: 17, fontWeight: 600 }}>
            Add slot
          </div>
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12.5 }}>
            bucket → time
          </div>
        </div>
        {/* bucket choice */}
        <div style={{ padding: '8px 18px 4px' }}>
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
            fontSize: 10.5, letterSpacing: 0.6, marginBottom: 6, textTransform: 'uppercase' }}>Pick a bucket</div>
          <div style={{ display: 'flex', gap: 6 }}>
            {buckets.map(b => (
              <div key={b} style={{
                flex: 1, padding: '8px 0', borderRadius: R.md,
                background: b === bucket ? T[hue + 'Soft'] : T.surface,
                border: `1px solid ${b === bucket ? T[hue] + '55' : T.border}`,
                color: b === bucket ? T[hue] : T.fgMuted,
                ...TYPE.body, fontFamily: FONT, fontSize: 12.5, fontWeight: 600,
                textAlign: 'center',
              }}>{b}</div>
            ))}
          </div>
        </div>
        {/* time preview + nudge */}
        <div style={{ padding: '14px 18px 6px', display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{ flex: 1, padding: '14px 12px',
            background: T[hue + 'Soft'], border: `1px solid ${T[hue]}33`, borderRadius: R.md,
            display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <div style={{ ...TYPE.body, fontFamily: MONO, fontSize: 36, lineHeight: 1,
                color: T[hue], fontWeight: 600 }}>{hhmm}</div>
              <div style={{ ...TYPE.caption, fontFamily: FONT, fontSize: 11, color: T.fgSubtle,
                marginTop: 4, textTransform: 'uppercase', letterSpacing: 0.4 }}>{bucket}</div>
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <div style={{ width: 28, height: 24, background: T.surface, border: `1px solid ${T.border}`,
                borderRadius: R.sm, color: T.fgSubtle, fontSize: 13,
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600 }}>−5</div>
              <div style={{ width: 28, height: 24, background: T.surface, border: `1px solid ${T.border}`,
                borderRadius: R.sm, color: T.fgSubtle, fontSize: 13,
                display: 'flex', alignItems: 'center', justifyContent: 'center', fontWeight: 600 }}>+5</div>
            </div>
          </div>
        </div>
        {/* reminder offset */}
        <div style={{ padding: '6px 18px 12px' }}>
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
            fontSize: 10.5, letterSpacing: 0.6, marginBottom: 6, textTransform: 'uppercase' }}>Remind me</div>
          <RHChipRow T={T}>
            <RHChip T={T} on hue={hue} small>At time</RHChip>
            <RHChip T={T} small>−5 min</RHChip>
            <RHChip T={T} small>−15 min</RHChip>
            <RHChip T={T} small>Off</RHChip>
          </RHChipRow>
        </div>
        {/* anytime escape */}
        <div style={{ padding: '8px 18px 8px', display: 'flex', alignItems: 'center', gap: 10,
          borderTop: `1px solid ${T.divider}` }}>
          <span style={{ width: 14, height: 14, borderRadius: 7,
            border: `1.5px solid ${T.fgFaint}` }} />
          <span style={{ ...TYPE.body, fontFamily: FONT, fontSize: 13, color: T.fgMuted }}>
            <strong style={{ color: T.fg, fontWeight: 600 }}>Save as Anytime</strong>
            <span style={{ color: T.fgSubtle }}> · no specific time, no reminders</span>
          </span>
        </div>
        {/* footer */}
        <div style={{ borderTop: `1px solid ${T.divider}`, padding: '12px 18px 4px',
          display: 'flex', gap: 10 }}>
          <button style={{ flex: 1, padding: '12px 0', borderRadius: R.md,
            background: T.surface2, border: `1px solid ${T.border}`,
            ...TYPE.body, fontFamily: FONT, color: T.fgMuted, fontWeight: 600, fontSize: 14 }}>
            Cancel
          </button>
          <button style={{ flex: 2, padding: '12px 0', borderRadius: R.md,
            background: T[hue], border: `1px solid ${T[hue]}`,
            ...TYPE.body, fontFamily: FONT, color: '#fff', fontWeight: 600, fontSize: 14 }}>
            Add slot
          </button>
        </div>
      </div>
    </div>
  );
}

function SlotEditorOverForm({ T, hue, bucket, hhmm }) {
  return (
    <div style={{ position: 'relative', flex: 1, display: 'flex', flexDirection: 'column',
      background: T.bg, overflow: 'hidden' }}>
      <div style={{ opacity: 0.55, pointerEvents: 'none', flex: 1, display: 'flex', flexDirection: 'column' }}>
        <MultiA T={T} slots={[{ hhmm: '07:00', bucket: 'Morning' }]} />
      </div>
      <SlotEditorSheet T={T} hue={hue} bucket={bucket} hhmm={hhmm} />
    </div>
  );
}

Object.assign(window, {
  SlotCurrent, SlotModelCard,
  MultiA, MultiB, MultiC,
  AnytimeA, AnytimeB, AnytimeC,
  SlotEditorSheet, SlotEditorOverForm,
});
