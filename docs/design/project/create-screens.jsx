// Create-Item flow — picker + 8 create forms + tracker handoff + list re-entry.
//
// Taxonomy locked per dec-0017. The 8 picker entries map to backend behavior
// composition; the user only sees nouns. Advanced fields collapsed by default
// behind a single "More options" disclosure; primary CTA is "Save" and stays
// enabled as soon as title has content (instant-feeling, not gated).
//
// Hue mapping (cuing only — doesn't show user-facing behavior names):
//   Note=slate · To-Do=slate · Reminder=amber · Event=plum · List=indigo
//   Routine=teal · Tracker=olive · Habit=teal (streak glyph differentiates)
//
// Order is frequency-first.

const { useState: useStateCR } = React;

// ─── Picker entries (canonical list, locked names) ─────────────

const PICKER_ENTRIES = [
  { id: 'note',     name: 'Note',           hue: 'slate',  glyph: '✎', blurb: 'Capture a thought.' },
  { id: 'todo',     name: 'To-Do',          hue: 'slate',  glyph: '☐', blurb: 'Something to do once.' },
  { id: 'reminder', name: 'Reminder',       hue: 'amber',  glyph: '◔', blurb: 'Nudge me at a time.' },
  { id: 'event',    name: 'Calendar Event', hue: 'plum',   glyph: '▦', blurb: 'A moment on the calendar.' },
  { id: 'routine',  name: 'Routine',        hue: 'teal',   glyph: '↻', blurb: 'Something you do on a schedule.' },
  { id: 'tracker',  name: 'Tracker',        hue: 'olive',  glyph: '◇', blurb: 'Log data each time it happens.' },
  { id: 'habit',    name: 'Habit',          hue: 'teal',   glyph: '✦', blurb: 'Build a streak.' },
  { id: 'list',     name: 'List',           hue: 'indigo', glyph: '☰', blurb: 'A group of things.' },
];

// ─── Form chrome ───────────────────────────────────────────────

function FormHeader({ T, hue, glyph, name, onCancel }) {
  return (
    <div style={{
      padding: '14px 14px 12px', display: 'flex', alignItems: 'center', gap: 12,
      borderBottom: `1px solid ${T.border}`, background: T.surface,
    }}>
      <button onClick={onCancel} style={{
        ...TYPE.body, fontFamily: FONT, color: T.fgSubtle, fontSize: 14,
        background: 'transparent', border: 'none', padding: 0, cursor: 'pointer',
      }}>Cancel</button>
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'center' }}>
        <div style={{
          width: 22, height: 22, borderRadius: R.sm,
          background: T[hue + 'Soft'], color: T[hue],
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 13,
        }}>{glyph}</div>
        <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontWeight: 600 }}>New {name}</div>
      </div>
      <div style={{ width: 48 }} />
    </div>
  );
}

function FieldLabel({ T, children, optional }) {
  return (
    <div style={{
      ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
      letterSpacing: 0.6, margin: '14px 0 6px',
      display: 'flex', alignItems: 'center', gap: 6,
    }}>
      {String(children).toUpperCase()}
      {optional && <span style={{ color: T.fgFaint, letterSpacing: 0, textTransform: 'none' }}>· optional</span>}
    </div>
  );
}

function TextField({ T, value, placeholder, autoFocus, multiline, mono, large }) {
  const common = {
    width: '100%', boxSizing: 'border-box',
    background: T.surface, color: value ? T.fg : T.fgFaint,
    border: `1px solid ${T.border}`, borderRadius: R.md,
    padding: multiline ? '12px 12px' : '12px 12px',
    ...TYPE.body, fontFamily: mono ? MONO : FONT,
    fontSize: large ? 18 : 15, fontWeight: large ? 600 : 500,
    outline: autoFocus ? `2px solid ${T.teal}40` : 'none',
    borderColor: autoFocus ? T.teal : T.border,
    resize: 'none',
  };
  return multiline
    ? <div style={{ ...common, minHeight: 120, whiteSpace: 'pre-wrap' }}>{value || placeholder}</div>
    : <div style={{ ...common, height: 44, display: 'flex', alignItems: 'center' }}>{value || placeholder}</div>;
}

function Chip({ T, on, hue, children, onClick }) {
  const h = hue ? T[hue] : T.teal;
  const hs = hue ? T[hue + 'Soft'] : T.tealSoft;
  return (
    <span onClick={onClick} style={{
      ...TYPE.caption, fontFamily: FONT, fontSize: 13, fontWeight: 500,
      padding: '7px 12px', borderRadius: R.pill,
      background: on ? hs : T.surface,
      color: on ? h : T.fgMuted,
      border: `1px solid ${on ? h + '55' : T.border}`,
      cursor: 'pointer', display: 'inline-flex', alignItems: 'center', gap: 5,
      flexShrink: 0,
    }}>{children}</span>
  );
}

function ChipRow({ T, children }) {
  return <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>{children}</div>;
}

function MoreOptions({ T, open, count }) {
  return (
    <div style={{
      margin: '18px 0 4px',
      borderTop: `1px dashed ${T.border}`, paddingTop: 14,
      display: 'flex', alignItems: 'center', gap: 8,
      ...TYPE.caption, fontFamily: FONT, color: open ? T.fg : T.fgSubtle,
      fontSize: 13, fontWeight: 500, cursor: 'pointer',
    }}>
      <span style={{
        width: 18, height: 18, borderRadius: R.sm, background: T.surface2,
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', fontSize: 11,
        transition: 'transform .15s',
        transform: open ? 'rotate(180deg)' : 'none',
      }}>⌄</span>
      {open ? 'Fewer options' : 'More options'}
      {!open && count && <span style={{ color: T.fgFaint, fontWeight: 400 }}>· {count}</span>}
    </div>
  );
}

function SaveBar({ T, hue = 'teal', enabled = true, addAnother, label = 'Save' }) {
  const h = T[hue];
  return (
    <div style={{
      position: 'absolute', left: 0, right: 0, bottom: 0,
      borderTop: `1px solid ${T.border}`, background: T.surface,
      padding: '12px 14px 14px', display: 'flex', alignItems: 'center', gap: 10,
    }}>
      {addAnother != null && (
        <label style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12, cursor: 'pointer',
        }}>
          <span style={{
            width: 16, height: 16, borderRadius: 4, border: `1.5px solid ${T.borderStrong}`,
            background: addAnother ? T.teal : 'transparent',
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            color: '#fff', fontSize: 11,
          }}>{addAnother ? '✓' : ''}</span>
          Add another
        </label>
      )}
      <div style={{ flex: 1 }} />
      <div style={{
        background: enabled ? h : T.surface2,
        color: enabled ? '#fff' : T.fgFaint,
        ...TYPE.body, fontFamily: FONT, fontSize: 14, fontWeight: 600,
        padding: '10px 24px', borderRadius: R.pill,
        boxShadow: enabled ? SHADOW.sm : 'none',
      }}>{label}</div>
    </div>
  );
}

function FormBody({ T, children }) {
  return (
    <div style={{ flex: 1, overflow: 'auto', padding: '0 14px 80px', background: T.bg }}>
      {children}
    </div>
  );
}

function FormShell({ T, kind, state = 'empty', advanced = false, listContext, onClose }) {
  const e = PICKER_ENTRIES.find(p => p.id === kind);
  return (
    <div style={{ height: '100%', position: 'relative', display: 'flex', flexDirection: 'column', background: T.bg }}>
      <FormHeader T={T} hue={e.hue} glyph={e.glyph} name={e.name} />
      <FormBody T={T}>
        {FORM_CONTENT[kind]({ T, state, advanced, hue: e.hue, listContext })}
      </FormBody>
      <SaveBar T={T} hue={e.hue} enabled={state !== 'empty'}
        addAnother={kind === 'note' || kind === 'reminder' ? false : null}
        label={kind === 'tracker' || kind === 'habit' ? 'Save & set up log' : 'Save'} />
    </div>
  );
}

// ─── Per-entry form content ────────────────────────────────────

const FILLED_TITLE = {
  note:     'Therapist · ideas to bring up',
  todo:     'Renew passport',
  reminder: 'Take laundry out of dryer',
  event:    'Standup with design',
  routine:  'Evening wind-down',
  tracker:  'Migraine',
  habit:    'Water',
  list:     'Friday log-off',
};

const FORM_CONTENT = {
  // ── Note ────────────────────────────────────────────────────
  note: ({ T, state, advanced }) => (
    <>
      <FieldLabel T={T}>Title</FieldLabel>
      <TextField T={T} autoFocus value={state === 'empty' ? '' : FILLED_TITLE.note}
        placeholder="What's on your mind?" large />
      <FieldLabel T={T} optional>Body</FieldLabel>
      <TextField T={T} multiline
        value={state === 'empty' ? '' : '— ask about meds adjustment\n— sleep has been weird since the time change\n— job interview Tuesday'}
        placeholder="Write…" />
      <MoreOptions T={T} open={advanced} count="labels · attach to list" />
      {advanced && (
        <>
          <FieldLabel T={T} optional>Attach to list</FieldLabel>
          <ChipRow T={T}>
            <Chip T={T} hue="indigo">+ Choose a list</Chip>
          </ChipRow>
          <FieldLabel T={T} optional>Labels</FieldLabel>
          <ChipRow T={T}>
            <Chip T={T} hue="amber">Health</Chip>
            <Chip T={T}>Work</Chip>
            <Chip T={T}>Family</Chip>
            <Chip T={T}>+ New</Chip>
          </ChipRow>
        </>
      )}
    </>
  ),

  // ── To-Do ───────────────────────────────────────────────────
  todo: ({ T, state, advanced, listContext }) => (
    <>
      {listContext && (
        <div style={{
          margin: '14px 0 0', padding: '8px 12px',
          background: T.indigoSoft, color: T.indigo,
          border: `1px solid ${T.indigo}33`, borderRadius: R.md,
          ...TYPE.caption, fontFamily: FONT, fontSize: 13,
          display: 'flex', alignItems: 'center', gap: 8,
        }}>
          <span style={{ fontSize: 14 }}>☰</span>
          Adding to <strong style={{ fontWeight: 600 }}>{listContext}</strong>
          <div style={{ flex: 1 }} />
          <span style={{ color: T.fgFaint, fontSize: 16, cursor: 'pointer' }}>×</span>
        </div>
      )}
      <FieldLabel T={T}>Title</FieldLabel>
      <TextField T={T} autoFocus value={state === 'empty' ? '' : FILLED_TITLE.todo}
        placeholder="What needs to be done?" large />
      <FieldLabel T={T} optional>Deadline</FieldLabel>
      <ChipRow T={T}>
        <Chip T={T} on={state === 'filled'} hue="plum">{state === 'filled' ? 'Fri, Jun 12 · 5pm' : 'Today'}</Chip>
        {state === 'empty' && <>
          <Chip T={T}>Tomorrow</Chip>
          <Chip T={T}>This week</Chip>
          <Chip T={T}>Pick date…</Chip>
        </>}
      </ChipRow>
      <MoreOptions T={T} open={advanced} count="checklist · labels" />
      {advanced && (
        <>
          <FieldLabel T={T} optional>Checklist</FieldLabel>
          <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: R.md, padding: '8px 12px' }}>
            {['Photos','Form DS-11','Old passport','Cash for fee'].map((t, i) => (
              <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '6px 0',
                borderBottom: i < 3 ? `1px solid ${T.divider}` : 'none' }}>
                <span style={{ width: 16, height: 16, border: `1.5px solid ${T.borderStrong}`, borderRadius: 4 }} />
                <span style={{ ...TYPE.body, fontFamily: FONT, fontSize: 14, color: T.fg }}>{t}</span>
              </div>
            ))}
            <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgFaint, fontSize: 13, padding: '8px 0 4px' }}>+ Add item</div>
          </div>
          <FieldLabel T={T} optional>Labels</FieldLabel>
          <ChipRow T={T}>
            <Chip T={T} hue="amber">Admin</Chip>
            <Chip T={T}>+ New</Chip>
          </ChipRow>
        </>
      )}
    </>
  ),

  // ── Reminder ────────────────────────────────────────────────
  reminder: ({ T, state, advanced }) => (
    <>
      <FieldLabel T={T}>Title</FieldLabel>
      <TextField T={T} autoFocus value={state === 'empty' ? '' : FILLED_TITLE.reminder}
        placeholder="Remind me to…" large />
      <FieldLabel T={T}>When</FieldLabel>
      <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: R.md, padding: '12px',
        display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{ flex: 1 }}>
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12 }}>Date · time</div>
          <div style={{ ...TYPE.body, fontFamily: MONO, color: state === 'filled' ? T.fg : T.fgFaint,
            fontSize: 15, fontWeight: 500, marginTop: 2 }}>
            {state === 'filled' ? 'Today · 7:45 PM' : 'Pick a time'}
          </div>
        </div>
        <span style={{ color: T.fgSubtle, fontSize: 16 }}>›</span>
      </div>
      <div style={{ marginTop: 8 }}>
        <ChipRow T={T}>
          <Chip T={T} hue="amber">in 15 min</Chip>
          <Chip T={T}>in 1 hour</Chip>
          <Chip T={T}>tonight</Chip>
          <Chip T={T}>tomorrow</Chip>
        </ChipRow>
      </div>
      <MoreOptions T={T} open={advanced} count="repeat · attach to item" />
      {advanced && (
        <>
          <FieldLabel T={T} optional>Repeat</FieldLabel>
          <ChipRow T={T}>
            <Chip T={T} on>Never</Chip>
            <Chip T={T}>Daily</Chip>
            <Chip T={T}>Weekly</Chip>
          </ChipRow>
          <FieldLabel T={T} optional>Attach to</FieldLabel>
          <ChipRow T={T}>
            <Chip T={T}>+ Choose item</Chip>
          </ChipRow>
        </>
      )}
    </>
  ),

  // ── Calendar Event ─────────────────────────────────────────
  event: ({ T, state, advanced }) => (
    <>
      <FieldLabel T={T}>Title</FieldLabel>
      <TextField T={T} autoFocus value={state === 'empty' ? '' : FILLED_TITLE.event}
        placeholder="What's the event?" large />
      <FieldLabel T={T}>Starts</FieldLabel>
      <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: R.md,
        display: 'grid', gridTemplateColumns: '1.4fr 1fr', }}>
        <div style={{ padding: '12px', borderRight: `1px solid ${T.divider}` }}>
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12 }}>Date</div>
          <div style={{ ...TYPE.body, fontFamily: MONO, color: state === 'filled' ? T.fg : T.fgFaint, fontSize: 15, marginTop: 2 }}>
            {state === 'filled' ? 'Thu, May 21' : 'Today'}
          </div>
        </div>
        <div style={{ padding: '12px' }}>
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12 }}>Time</div>
          <div style={{ ...TYPE.body, fontFamily: MONO, color: state === 'filled' ? T.fg : T.fgFaint, fontSize: 15, marginTop: 2 }}>
            {state === 'filled' ? '10:00 AM' : '—'}
          </div>
        </div>
      </div>
      <MoreOptions T={T} open={advanced} count="duration · recurs · alert · labels" />
      {advanced && (
        <>
          <FieldLabel T={T} optional>Ends</FieldLabel>
          <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: R.md, padding: '12px',
            display: 'flex', alignItems: 'center', gap: 12 }}>
            <span style={{ ...TYPE.body, fontFamily: MONO, color: T.fg, fontSize: 15 }}>10:30 AM</span>
            <span style={{ ...TYPE.caption, color: T.fgSubtle }}>· 30 min</span>
          </div>
          <FieldLabel T={T} optional>Repeat</FieldLabel>
          <ChipRow T={T}>
            <Chip T={T}>Never</Chip>
            <Chip T={T} on hue="plum">Weekly · Thu</Chip>
            <Chip T={T}>Custom…</Chip>
          </ChipRow>
          <FieldLabel T={T} optional>Alert</FieldLabel>
          <ChipRow T={T}>
            <Chip T={T}>None</Chip>
            <Chip T={T} hue="amber">10 min before</Chip>
            <Chip T={T}>At time</Chip>
          </ChipRow>
          <FieldLabel T={T} optional>Labels</FieldLabel>
          <ChipRow T={T}>
            <Chip T={T}>Work</Chip>
            <Chip T={T}>+ New</Chip>
          </ChipRow>
        </>
      )}
    </>
  ),

  // ── Routine ─────────────────────────────────────────────────
  routine: ({ T, state, advanced }) => (
    <>
      <FieldLabel T={T}>Title</FieldLabel>
      <TextField T={T} autoFocus value={state === 'empty' ? '' : FILLED_TITLE.routine}
        placeholder="What's the routine?" large />
      <FieldLabel T={T}>Recurrence</FieldLabel>
      <ChipRow T={T}>
        <Chip T={T} on={state === 'filled'} hue="teal">Daily</Chip>
        <Chip T={T}>Weekly</Chip>
        <Chip T={T}>Monthly</Chip>
        <Chip T={T}>Custom…</Chip>
      </ChipRow>
      <FieldLabel T={T} optional>Time of day</FieldLabel>
      <ChipRow T={T}>
        <Chip T={T}>Morning</Chip>
        <Chip T={T}>Afternoon</Chip>
        <Chip T={T} on={state === 'filled'} hue="teal">Evening</Chip>
        <Chip T={T}>Anytime</Chip>
      </ChipRow>
      <MoreOptions T={T} open={advanced} count="count taps · specific time · labels" />
      {advanced && (
        <>
          <FieldLabel T={T} optional>Count taps</FieldLabel>
          <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: R.md, padding: '10px 12px',
            display: 'flex', alignItems: 'center', gap: 10 }}>
            <span style={{ width: 32, height: 18, borderRadius: 9, background: T.surface2, position: 'relative' }}>
              <span style={{ position: 'absolute', top: 2, left: 2, width: 14, height: 14, borderRadius: 7, background: T.fgFaint }} />
            </span>
            <span style={{ ...TYPE.body, fontFamily: FONT, fontSize: 14, color: T.fgMuted }}>
              Track each rep (off)
            </span>
          </div>
          <FieldLabel T={T} optional>Specific time</FieldLabel>
          <Chip T={T}>+ Set time</Chip>
          <FieldLabel T={T} optional>Labels</FieldLabel>
          <ChipRow T={T}>
            <Chip T={T} hue="amber">Health</Chip>
            <Chip T={T}>+ New</Chip>
          </ChipRow>
        </>
      )}
    </>
  ),

  // ── Tracker ────────────────────────────────────────────────
  tracker: ({ T, state, advanced }) => (
    <>
      <FieldLabel T={T}>Title</FieldLabel>
      <TextField T={T} autoFocus value={state === 'empty' ? '' : FILLED_TITLE.tracker}
        placeholder="What are you tracking?" large />

      <div style={{
        marginTop: 16, background: T.surface, border: `1px solid ${T.border}`,
        borderRadius: R.md, padding: '12px 14px',
        display: 'flex', alignItems: 'center', gap: 12,
      }}>
        <div style={{
          width: 28, height: 28, borderRadius: R.sm,
          background: T.oliveSoft, color: T.olive,
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14,
        }}>◇</div>
        <div style={{ flex: 1 }}>
          <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14, fontWeight: 600 }}>Log fields</div>
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12, marginTop: 2 }}>
            {state === 'filled'
              ? '3 fields · severity, aura, meds'
              : 'What to capture each time you log'}
          </div>
        </div>
        <div style={{
          ...TYPE.caption, fontFamily: FONT, fontSize: 13, fontWeight: 600,
          color: T.olive, padding: '6px 12px', borderRadius: R.pill,
          border: `1px solid ${T.olive}55`, background: T.oliveSoft,
        }}>{state === 'filled' ? 'Edit' : 'Set up'}</div>
      </div>
      <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgFaint, fontSize: 12, marginTop: 8, textAlign: 'center' }}>
        or skip — you can add log fields later from the item
      </div>

      <MoreOptions T={T} open={advanced} count="reset cadence · labels" />
      {advanced && (
        <>
          <FieldLabel T={T} optional>Reset cadence</FieldLabel>
          <ChipRow T={T}>
            <Chip T={T} on>Never</Chip>
            <Chip T={T}>Weekly</Chip>
            <Chip T={T}>Monthly</Chip>
          </ChipRow>
          <FieldLabel T={T} optional>Labels</FieldLabel>
          <ChipRow T={T}>
            <Chip T={T} hue="amber">Health</Chip>
            <Chip T={T}>+ New</Chip>
          </ChipRow>
        </>
      )}
    </>
  ),

  // ── Habit ───────────────────────────────────────────────────
  habit: ({ T, state, advanced }) => (
    <>
      <FieldLabel T={T}>Title</FieldLabel>
      <TextField T={T} autoFocus value={state === 'empty' ? '' : FILLED_TITLE.habit}
        placeholder="What habit are you building?" large />
      <FieldLabel T={T}>Cadence</FieldLabel>
      <ChipRow T={T}>
        <Chip T={T} on={state === 'filled'} hue="teal">Daily</Chip>
        <Chip T={T}>Weekly</Chip>
      </ChipRow>
      <FieldLabel T={T} optional>Target per day</FieldLabel>
      <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: R.md,
        padding: '10px 12px', display: 'flex', alignItems: 'center', gap: 12 }}>
        <div style={{
          width: 32, height: 32, borderRadius: R.sm, background: T.surface2,
          color: T.fgSubtle, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18,
        }}>−</div>
        <div style={{ flex: 1, textAlign: 'center', ...TYPE.body, fontFamily: MONO, fontSize: 22, fontWeight: 600,
          color: state === 'filled' ? T.fg : T.fgFaint }}>
          {state === 'filled' ? '8' : '—'}
        </div>
        <div style={{
          width: 32, height: 32, borderRadius: R.sm, background: T.tealSoft,
          color: T.teal, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 18,
        }}>+</div>
      </div>

      <div style={{
        marginTop: 16, background: T.surface, border: `1px solid ${T.border}`,
        borderRadius: R.md, padding: '12px 14px',
        display: 'flex', alignItems: 'center', gap: 12,
      }}>
        <div style={{
          width: 28, height: 28, borderRadius: R.sm,
          background: T.oliveSoft, color: T.olive,
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14,
        }}>◇</div>
        <div style={{ flex: 1 }}>
          <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14, fontWeight: 600 }}>Log template</div>
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12, marginTop: 2 }}>
            Optional — capture details on each tap
          </div>
        </div>
        <div style={{
          ...TYPE.caption, fontFamily: FONT, fontSize: 13, fontWeight: 600,
          color: T.fgSubtle, padding: '6px 12px', borderRadius: R.pill,
          border: `1px solid ${T.border}`, background: T.surface,
        }}>Set up</div>
      </div>

      <MoreOptions T={T} open={advanced} count="time of day · labels" />
      {advanced && (
        <>
          <FieldLabel T={T} optional>Time of day</FieldLabel>
          <ChipRow T={T}>
            <Chip T={T}>Morning</Chip>
            <Chip T={T}>Afternoon</Chip>
            <Chip T={T}>Evening</Chip>
            <Chip T={T} on hue="teal">Anytime</Chip>
          </ChipRow>
          <FieldLabel T={T} optional>Labels</FieldLabel>
          <ChipRow T={T}>
            <Chip T={T}>+ New</Chip>
          </ChipRow>
        </>
      )}
    </>
  ),

  // ── List ────────────────────────────────────────────────────
  list: ({ T, state, advanced }) => (
    <>
      <FieldLabel T={T}>Title</FieldLabel>
      <TextField T={T} autoFocus value={state === 'empty' ? '' : FILLED_TITLE.list}
        placeholder="Name this list" large />

      <FieldLabel T={T} optional>Add a few items now</FieldLabel>
      <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: R.md, padding: '4px 0' }}>
        {(state === 'filled'
          ? ['Close laptop', 'Walk', 'Reflect · what mattered', '+ Add item']
          : ['+ Add item']
        ).map((t, i, arr) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 10,
            padding: '10px 12px', borderBottom: i < arr.length - 1 ? `1px solid ${T.divider}` : 'none',
            color: t.startsWith('+') ? T.fgFaint : T.fg,
            ...TYPE.body, fontFamily: FONT, fontSize: 14,
          }}>
            {!t.startsWith('+') && <span style={{ color: T.fgFaint, fontSize: 13 }}>·</span>}
            {t}
          </div>
        ))}
      </div>

      <MoreOptions T={T} open={advanced} count="list-as-routine · labels" />
      {advanced && (
        <>
          <FieldLabel T={T} optional>Treat as routine</FieldLabel>
          <div style={{ background: T.surface, border: `1px solid ${T.border}`, borderRadius: R.md, padding: '12px',
            display: 'flex', alignItems: 'flex-start', gap: 10 }}>
            <span style={{ width: 32, height: 18, borderRadius: 9, background: T.teal, position: 'relative', flexShrink: 0, marginTop: 2 }}>
              <span style={{ position: 'absolute', top: 2, right: 2, width: 14, height: 14, borderRadius: 7, background: '#fff' }} />
            </span>
            <div>
              <div style={{ ...TYPE.body, fontFamily: FONT, fontSize: 14, color: T.fg, fontWeight: 500 }}>On a schedule</div>
              <div style={{ ...TYPE.caption, fontFamily: FONT, fontSize: 12, color: T.fgSubtle, marginTop: 2 }}>
                Repeats weekly · checks reset
              </div>
            </div>
          </div>
          <FieldLabel T={T} optional>Labels</FieldLabel>
          <ChipRow T={T}>
            <Chip T={T}>Personal</Chip>
            <Chip T={T}>+ New</Chip>
          </ChipRow>
        </>
      )}
    </>
  ),
};

// ─── Picker bottom sheet ────────────────────────────────────────

function PickerSheet({ T }) {
  return (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column' }}>
      {/* dimmed dashboard backdrop */}
      <div style={{ flex: 1, background: T.overlay, backdropFilter: 'blur(2px)' }} />

      {/* sheet */}
      <div style={{
        background: T.surface, borderTopLeftRadius: R.xl, borderTopRightRadius: R.xl,
        boxShadow: SHADOW.lg, padding: '10px 0 12px',
        borderTop: `1px solid ${T.border}`,
      }}>
        <div style={{ width: 36, height: 4, borderRadius: 2, background: T.borderStrong,
          margin: '4px auto 12px' }} />
        <div style={{ padding: '0 18px 10px', display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <div style={{ ...TYPE.h2, fontFamily: FONT, color: T.fg }}>New…</div>
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgFaint, fontSize: 12 }}>pick a type</div>
        </div>
        {PICKER_ENTRIES.map((e, i) => (
          <PickerRow key={e.id} T={T} entry={e} />
        ))}
      </div>
    </div>
  );
}

function PickerRow({ T, entry }) {
  const hue = T[entry.hue];
  const hueSoft = T[entry.hue + 'Soft'];
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 14,
      padding: '11px 18px', cursor: 'pointer',
    }}>
      <div style={{
        width: 36, height: 36, borderRadius: R.md,
        background: hueSoft, color: hue,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 17, fontWeight: 600, flexShrink: 0,
      }}>{entry.glyph}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 15, fontWeight: 600 }}>
          {entry.name}
        </div>
        <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12, marginTop: 1 }}>
          {entry.blurb}
        </div>
      </div>
      <span style={{ color: T.fgFaint, fontSize: 18 }}>›</span>
    </div>
  );
}

// ─── Dashboard backdrop (for picker-closed and picker-open shots) ──

function DashboardBackdrop({ T, fabOpen }) {
  return (
    <div style={{ height: '100%', background: T.bg, color: T.fg, fontFamily: FONT,
      display: 'flex', flexDirection: 'column', position: 'relative' }}>
      <div style={{ padding: '14px 16px', display: 'flex', alignItems: 'center', gap: 8,
        borderBottom: `1px solid ${T.border}`, background: T.surface }}>
        <HeaderIcon T={T} glyph="☰" />
        <div style={{ flex: 1, ...TYPE.title, fontFamily: FONT, color: T.fg, fontSize: 20 }}>Today</div>
        <HeaderIcon T={T} glyph="⌕" />
      </div>
      <div style={{ flex: 1, overflow: 'hidden', padding: 12 }}>
        <div style={{ background: T.surface, borderRadius: R.md, border: `1px solid ${T.border}`, overflow: 'hidden' }}>
          {['i1','i2','i3','i5','i6','i7','i12'].slice(0,6).map(id => {
            const item = findItem(id);
            if (!item) return null;
            return <Row key={id} T={T} item={item} />;
          })}
        </div>
      </div>
      <BottomTabs T={T} />
      {!fabOpen && (
        <div style={{ position: 'absolute', right: 16, bottom: 76,
          width: 56, height: 56, borderRadius: 28, background: T.teal, color: '#fff',
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, fontWeight: 300,
          boxShadow: SHADOW.md }}>+</div>
      )}
    </div>
  );
}

// ─── Full screens (used by artboards) ──────────────────────────

function PickerClosed({ T }) {
  return <DashboardBackdrop T={T} />;
}

function PickerOpen({ T }) {
  return (
    <div style={{ position: 'relative', height: '100%' }}>
      <DashboardBackdrop T={T} fabOpen />
      <PickerSheet T={T} />
    </div>
  );
}

function CreateForm({ T, kind, state, advanced, listContext }) {
  return <FormShell T={T} kind={kind} state={state} advanced={advanced} listContext={listContext} />;
}

// Tracker → Build-a-Tracker handoff (the moment the user taps "Set up").
function TrackerHandoff({ T }) {
  const e = PICKER_ENTRIES.find(p => p.id === 'tracker');
  return (
    <div style={{ height: '100%', position: 'relative', display: 'flex', flexDirection: 'column', background: T.bg }}>
      <FormHeader T={T} hue={e.hue} glyph={e.glyph} name={e.name} />
      <FormBody T={T}>
        <FieldLabel T={T}>Title</FieldLabel>
        <TextField T={T} value="Migraine" large />
      </FormBody>

      {/* dim layer over form */}
      <div style={{ position: 'absolute', inset: '52px 0 0', background: T.overlay }} />

      {/* slide-up handoff sheet */}
      <div style={{
        position: 'absolute', left: 0, right: 0, bottom: 0,
        background: T.surface, borderTopLeftRadius: R.xl, borderTopRightRadius: R.xl,
        boxShadow: SHADOW.lg, padding: '12px 0 14px',
        borderTop: `1px solid ${T.border}`,
      }}>
        <div style={{ width: 36, height: 4, borderRadius: 2, background: T.borderStrong, margin: '0 auto 14px' }} />
        <div style={{ padding: '0 18px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <div style={{
              width: 32, height: 32, borderRadius: R.md,
              background: T.oliveSoft, color: T.olive,
              display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16,
            }}>◇</div>
            <div style={{ flex: 1 }}>
              <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontWeight: 600 }}>Set up log fields</div>
              <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12, marginTop: 1 }}>
                Choose what to capture each time you log a migraine.
              </div>
            </div>
          </div>

          {/* mini suggested fields */}
          <div style={{ marginTop: 14, background: T.bg, border: `1px solid ${T.border}`, borderRadius: R.md, overflow: 'hidden' }}>
            {[
              { name: 'Severity', kind: '1-10 scale' },
              { name: 'Aura',     kind: 'yes / no' },
              { name: 'Trigger',  kind: 'chips · 8' },
              { name: 'Meds taken', kind: 'free text' },
            ].map((f, i, a) => (
              <div key={f.name} style={{ display: 'flex', alignItems: 'center', gap: 10,
                padding: '10px 12px', borderBottom: i < a.length - 1 ? `1px solid ${T.divider}` : 'none' }}>
                <span style={{ width: 16, height: 16, borderRadius: 4, border: `1.5px solid ${T.olive}`,
                  background: i < 2 ? T.olive : 'transparent', color: '#fff', fontSize: 11,
                  display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{i < 2 ? '✓' : ''}</span>
                <span style={{ ...TYPE.body, fontFamily: FONT, fontSize: 14, color: T.fg, flex: 1 }}>{f.name}</span>
                <span style={{ ...TYPE.caption, fontFamily: MONO, fontSize: 12, color: T.fgFaint }}>{f.kind}</span>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 14, display: 'flex', gap: 10, alignItems: 'center' }}>
            <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 13, cursor: 'pointer' }}>
              Set up later
            </div>
            <div style={{ flex: 1 }} />
            <div style={{
              background: T.olive, color: '#fff',
              ...TYPE.body, fontFamily: FONT, fontSize: 14, fontWeight: 600,
              padding: '10px 18px', borderRadius: R.pill, boxShadow: SHADOW.sm,
              display: 'inline-flex', alignItems: 'center', gap: 6,
            }}>Open builder <span style={{ fontSize: 14 }}>→</span></div>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Architecture diagram for the canvas ───────────────────────

function CreateArchMap({ T }) {
  return (
    <div style={{ padding: 28, background: T.surface, color: T.fg, fontFamily: FONT, height: '100%',
      boxSizing: 'border-box', overflow: 'auto' }}>
      <div style={{ ...TYPE.title, fontFamily: FONT, fontSize: 26, color: T.fg, letterSpacing: -0.3 }}>
        Create-Item flow · system
      </div>
      <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginTop: 4, fontSize: 13 }}>
        FAB → 8-entry picker → per-entry create form → Item Detail. Advanced fields collapsed by default; save is instant but not gated.
      </div>

      <div style={{ marginTop: 22, display: 'grid', gridTemplateColumns: '1.05fr 1.5fr', gap: 20 }}>
        {/* 8 entries */}
        <div>
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle, letterSpacing: 0.6, marginBottom: 8 }}>
            8 PICKER ENTRIES · USER-FACING NAMES
          </div>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
            {PICKER_ENTRIES.map(e => (
              <div key={e.id} style={{
                display: 'flex', alignItems: 'center', gap: 10,
                padding: 10, borderRadius: R.md, border: `1px solid ${T.border}`,
                background: T.bg,
              }}>
                <div style={{
                  width: 32, height: 32, borderRadius: R.sm,
                  background: T[e.hue + 'Soft'], color: T[e.hue],
                  display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 15,
                }}>{e.glyph}</div>
                <div>
                  <div style={{ ...TYPE.body, fontFamily: FONT, fontSize: 14, color: T.fg, fontWeight: 600 }}>{e.name}</div>
                  <div style={{ ...TYPE.caption, fontFamily: FONT, fontSize: 12, color: T.fgSubtle }}>{e.blurb}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Behavior composition */}
        <div>
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle, letterSpacing: 0.6, marginBottom: 8 }}>
            BACKEND COMPOSITION · DEFAULTS · NEVER SHOWN TO USER
          </div>
          <div style={{ background: T.bg, border: `1px solid ${T.border}`, borderRadius: R.md, overflow: 'hidden' }}>
            {[
              ['Note',           '(text)'],
              ['To-Do',          'completable'],
              ['Reminder',       'note + alertable'],
              ['Calendar Event', 'scheduled + alertable'],
              ['Routine',        'scheduled + completable'],
              ['Tracker',        'per-log-fields · intent=tracker'],
              ['Habit',          'per-log-fields · intent=habit'],
              ['List',           'list'],
            ].map(([n, b], i, a) => (
              <div key={n} style={{ display: 'flex', gap: 10, padding: '10px 14px',
                borderBottom: i < a.length - 1 ? `1px solid ${T.divider}` : 'none' }}>
                <span style={{ width: 110, ...TYPE.body, fontFamily: FONT, fontSize: 13, fontWeight: 600, color: T.fg }}>{n}</span>
                <span style={{ flex: 1, ...TYPE.body, fontFamily: MONO, fontSize: 12, color: T.fgSubtle }}>{b}</span>
              </div>
            ))}
          </div>

          <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle, letterSpacing: 0.6, margin: '20px 0 8px' }}>
            DESIGN CALLS · COMMITTED
          </div>
          <ul style={{ ...TYPE.body, fontFamily: FONT, fontSize: 13, color: T.fgMuted,
            lineHeight: 1.55, paddingLeft: 18, margin: 0 }}>
            <li>Bottom sheet picker · 8 dense rows · frequency-first order.</li>
            <li>Hue cuing per row (capture / one-shot / structural / recurring read visually).</li>
            <li>Title-first forms. Two primary fields max visible; everything else under <em>More options</em>.</li>
            <li>Save enables as soon as title has content; tap routes to Item Detail (instant, not locked).</li>
            <li>Tracker / Habit handoff = inline slide-up "Set up log fields" sheet, with <em>Set up later</em> as a quiet secondary.</li>
            <li>List context entry skips the picker and lands on To-Do with the parent list pre-set as a removable chip.</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

Object.assign(window, {
  PICKER_ENTRIES,
  PickerClosed, PickerOpen, PickerSheet,
  CreateForm, FormShell,
  TrackerHandoff,
  CreateArchMap,
});
