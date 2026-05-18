// Calendar surfaces for TilesApp · first design pass.
//
// Two contexts, one visual vocabulary:
//   • Global calendar  — module-level. Cross-item. Reached from drawer.
//     Range toggle: Day · 3-Day · Week · Month.
//   • Per-item history — item-detail-level. Single item. 4-state cells
//     (hit · miss · paused · non-day). Reached from a History tile expand.
//
// Density (per-user toggle):
//   • compact   — date number + colored dots (≤4 behavior hues per day)
//   • expanded  — chip bars with truncated item names + "+N" overflow
//
// Other moving parts in this file:
//   • DayDetailSheet  — bottom-sheet, sections: Logged / Scheduled / Missed
//   • BackfillFlow    — tap-and-hold cell → item picker → log form
//   • ApplyToPicker   — three-button surface for recurring edits
//   • DrawerWithCalendar — calendar entry promoted in the side drawer

// ─── Date helpers (May 2026 is "now"; today = Thu May 14) ─────────

const TODAY = { y: 2026, m: 4, d: 14 }; // m is 0-indexed
const ymd  = ({y,m,d}) => `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
const dateKey = (y,m,d) => `${y}-${String(m+1).padStart(2,'0')}-${String(d).padStart(2,'0')}`;
const daysIn = (y,m) => new Date(y, m+1, 0).getDate();
const dowOf  = (y,m,d) => new Date(y,m,d).getDay();
const isPast = (y,m,d) => (y<TODAY.y) || (y===TODAY.y && m<TODAY.m) || (y===TODAY.y && m===TODAY.m && d<TODAY.d);
const isToday = (y,m,d) => y===TODAY.y && m===TODAY.m && d===TODAY.d;
const MONTH_NAMES = ['January','February','March','April','May','June','July','August','September','October','November','December'];
const DOW_SHORT  = ['S','M','T','W','T','F','S'];
const DOW_FULL   = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];

// build a 6-row × 7-col grid for the given (y,m), filled with date objects
const monthGrid = (y, m) => {
  const firstDow = dowOf(y, m, 1);
  const dim = daysIn(y, m);
  const prevDim = daysIn(y, m === 0 ? y-1 : y, m === 0 ? 11 : m-1);
  const cells = [];
  // leading days from prev month
  for (let i = firstDow - 1; i >= 0; i--) {
    const py = m === 0 ? y-1 : y, pm = m === 0 ? 11 : m-1;
    cells.push({ y: py, m: pm, d: prevDim - i, outside: true });
  }
  for (let d = 1; d <= dim; d++) cells.push({ y, m, d, outside: false });
  while (cells.length < 42) {
    const last = cells[cells.length-1];
    const nd = last.d + 1;
    const ny = last.m === 11 && !last.outside && nd > daysIn(last.y,last.m) ? last.y+1 : last.y;
    const nm = !last.outside && nd > daysIn(last.y,last.m) ? (last.m === 11 ? 0 : last.m+1) : last.m;
    const ad = !last.outside && nd > daysIn(last.y,last.m) ? 1 : nd;
    cells.push({ y: ny, m: nm, d: ad, outside: last.outside ? last.outside : nm !== m });
  }
  return cells;
};

// ─── Mock calendar data ───────────────────────────────────────────
// Each event: { itemId, name, hue, kind: 'hit' | 'scheduled' | 'missed' | 'paused', person, time? }
// hue keys match tokens (teal/indigo/amber/plum/olive/slate).

const PEOPLE_NAMES = ['You', 'Aiden', 'Maya'];

function buildCalEvents() {
  const evs = {};
  const add = (y,m,d, ev) => {
    const k = dateKey(y,m,d);
    (evs[k] = evs[k] || []).push(ev);
  };

  // Water — daily teal hits, May 1-13. Today (May 14) scheduled.
  for (let d = 1; d <= 13; d++) add(2026, 4, d, { itemId:'i1', name:'Water', hue:'teal', kind:'hit', person:0 });
  add(2026, 4, 14, { itemId:'i1', name:'Water', hue:'teal', kind:'scheduled', person:0 });

  // Vitamin D — daily teal, sporadic misses
  for (let d of [1,2,3,5,6,7,8,10,11,13]) add(2026, 4, d, { itemId:'i3', name:'Vitamin D', hue:'teal', kind:'hit', person:0 });
  for (let d of [4,9,12]) add(2026, 4, d, { itemId:'i3', name:'Vitamin D', hue:'teal', kind:'missed', person:0 });
  add(2026, 4, 14, { itemId:'i3', name:'Vitamin D', hue:'teal', kind:'scheduled', person:0 });

  // Amoxicillin (Rx course May 8-17) — twice daily amber routine
  for (let d = 8; d <= 13; d++) add(2026, 4, d, { itemId:'i2', name:'Amox', hue:'amber', kind:'hit', person:0 });
  add(2026, 4, 14, { itemId:'i2', name:'Amox', hue:'amber', kind:'missed', person:0 }); // overdue
  for (let d = 15; d <= 17; d++) add(2026, 4, d, { itemId:'i2', name:'Amox', hue:'amber', kind:'scheduled', person:0 });

  // Trash out — every Thursday (plum), Aiden
  for (let d of [7, 14, 21, 28]) {
    add(2026, 4, d, { itemId:'i10', name:'Trash', hue:'plum', kind: d <= TODAY.d ? (d===TODAY.d ? 'scheduled' : 'hit') : 'scheduled', person:1 });
  }

  // Stretch — sporadic teal
  for (let d of [2,5,9,11]) add(2026, 4, d, { itemId:'i4', name:'Stretch', hue:'teal', kind:'hit', person:0 });
  for (let d of [4,6,8,10,12,13]) add(2026, 4, d, { itemId:'i4', name:'Stretch', hue:'teal', kind:'missed', person:0 });

  // Coffees — olive countable, daily 2x
  for (let d = 1; d <= 14; d++) add(2026, 4, d, { itemId:'i12', name:'Coffees', hue:'olive', kind: d===TODAY.d ? 'hit' : 'hit', person:0 });

  // Fridge clean — scheduled May 10, missed (overdue)
  add(2026, 4, 10, { itemId:'i7', name:'Fridge clean', hue:'amber', kind:'missed', person:1 });

  // Air filter — scheduled May 16
  add(2026, 4, 16, { itemId:'i6', name:'Air filter', hue:'plum', kind:'scheduled', person:0 });

  // Doctor visit — May 8 (slate)
  add(2026, 4, 8, { itemId:'i20', name:'Dr Patel visit', hue:'slate', kind:'hit', person:0, time:'10:30' });

  // Lisbon trip · departs May 24
  add(2026, 4, 24, { itemId:'i30', name:'Lisbon trip', hue:'plum', kind:'scheduled', person:0, time:'05:00' });

  // Banana peppers — scheduled May 27
  add(2026, 4, 27, { itemId:'i5', name:'Banana peppers', hue:'plum', kind:'scheduled', person:0 });

  // Aiden's chores — Mondays
  for (let d of [4, 11, 18, 25]) add(2026, 4, d, { itemId:'i40', name:'Take out recycling', hue:'plum', kind: d <= TODAY.d ? 'hit' : 'scheduled', person:1 });

  // Maya's flute practice — Tue/Thu (teal)
  for (let d of [5,7,12,14,19,21,26,28]) add(2026, 4, d, { itemId:'i41', name:'Flute', hue:'teal', kind: d <= TODAY.d ? 'hit' : 'scheduled', person:2 });

  // Family dinner — Fri 22 (slate scheduled)
  add(2026, 4, 22, { itemId:'i42', name:'Family dinner', hue:'slate', kind:'scheduled', person:0, time:'19:00' });

  // Make May 18-23 a "dense" stretch
  add(2026, 4, 18, { itemId:'i50', name:'Dentist', hue:'slate', kind:'scheduled', person:0, time:'09:00' });
  add(2026, 4, 19, { itemId:'i51', name:'Standup', hue:'plum', kind:'scheduled', person:0, time:'09:30' });
  add(2026, 4, 20, { itemId:'i52', name:'Maya recital', hue:'plum', kind:'scheduled', person:2, time:'17:00' });
  add(2026, 4, 21, { itemId:'i53', name:'Pay rent', hue:'amber', kind:'scheduled', person:0 });
  add(2026, 4, 23, { itemId:'i54', name:'Grocery run', hue:'plum', kind:'scheduled', person:0 });

  return evs;
}

const CAL_EVENTS = buildCalEvents();

// ─── Behavior hue → token reader ──────────────────────────────────
const hueOf = (T, key) => T[key] || T.slate;

// ─── Calendar top bar (range tabs + month label + chrome) ─────────
function CalTopBar({ T, monthLabel, range, onRange, drawerGlyph='☰' }) {
  return (
    <div style={{ background: T.surface, borderBottom: `1px solid ${T.border}` }}>
      <div style={{ padding: '8px 8px 4px', display: 'flex', alignItems: 'center', gap: 2 }}>
        <HeaderIcon T={T} glyph={drawerGlyph} />
        <div style={{ flex: 1, paddingLeft: 4, display: 'flex', alignItems: 'baseline', gap: 6 }}>
          <div style={{ ...TYPE.h2, fontFamily: FONT, color: T.fg }}>{monthLabel}</div>
          <span style={{ color: T.fgFaint, fontSize: 11 }}>▾</span>
        </div>
        <HeaderIcon T={T} glyph="◐" />
        <HeaderIcon T={T} glyph="⌕" />
        <HeaderIcon T={T} glyph="⋯" />
      </div>
      <RangeTabs T={T} value={range} onChange={onRange} />
    </div>
  );
}

function RangeTabs({ T, value='month', onChange }) {
  const opts = [
    { id:'day',    label:'Day' },
    { id:'3day',   label:'3-Day' },
    { id:'agenda', label:'Agenda' },
    { id:'week',   label:'Week' },
    { id:'month',  label:'Month' },
  ];
  return (
    <div style={{ padding: '4px 12px 10px', display: 'flex', gap: 4 }}>
      <div style={{ flex: 1, display: 'flex', background: T.surface2,
        borderRadius: R.pill, padding: 3, gap: 2 }}>
        {opts.map(o => {
          const on = o.id === value;
          return (
            <div key={o.id} onClick={() => onChange?.(o.id)} style={{
              flex: 1, textAlign: 'center', padding: '6px 0',
              borderRadius: R.pill, cursor: 'pointer',
              background: on ? T.surface : 'transparent',
              boxShadow: on ? '0 1px 2px rgba(0,0,0,0.06)' : 'none',
              ...TYPE.body, fontFamily: FONT,
              fontSize: 13, fontWeight: on ? 600 : 500,
              color: on ? T.fg : T.fgSubtle,
            }}>{o.label}</div>
          );
        })}
      </div>
    </div>
  );
}

// ─── Filter row (people + behaviors) ──────────────────────────────
function CalFilterRow({ T, people=[0,1,2], peopleActive=[0,1,2], behaviorsActive=['teal','plum','amber','olive','slate'], onPerson, onBehavior }) {
  return (
    <div style={{ padding: '8px 14px', borderBottom: `1px solid ${T.divider}`,
      background: T.bg, display: 'flex', alignItems: 'center', gap: 10 }}>
      <span style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle, letterSpacing: 0.5 }}>WHO</span>
      <div style={{ display: 'flex', gap: -6 }}>
        {people.map((p, i) => {
          const active = peopleActive.includes(p);
          const c = PEOPLE.light[p % PEOPLE.light.length];
          return (
            <div key={p} style={{
              width: 26, height: 26, borderRadius: R.pill,
              background: active ? c : T.surface2,
              border: `2px solid ${T.surface}`,
              marginLeft: i === 0 ? 0 : -8,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: active ? '#fff' : T.fgFaint,
              fontSize: 10.5, fontWeight: 600, fontFamily: FONT,
              opacity: active ? 1 : 0.5,
            }}>{PEOPLE_NAMES[p][0]}</div>
          );
        })}
      </div>
      <div style={{ width: 1, height: 18, background: T.border, margin: '0 2px' }} />
      <span style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle, letterSpacing: 0.5 }}>WHAT</span>
      <div style={{ display: 'flex', gap: 4, flex: 1, overflow: 'auto' }}>
        {['teal','plum','amber','olive','slate'].map(h => {
          const on = behaviorsActive.includes(h);
          return (
            <div key={h} style={{
              padding: '2px 8px', borderRadius: R.pill,
              background: on ? T[h]+'20' : T.surface2,
              border: `1px solid ${on ? T[h]+'55' : T.border}`,
              ...TYPE.micro, fontFamily: FONT, fontSize: 10.5,
              color: on ? T[h] : T.fgFaint, letterSpacing: 0.4,
              display: 'inline-flex', alignItems: 'center', gap: 4, whiteSpace: 'nowrap',
            }}>
              <span style={{ width: 6, height: 6, borderRadius: 3, background: T[h], opacity: on?1:0.4 }} />
              {behaviorLabel(h)}
            </div>
          );
        })}
      </div>
    </div>
  );
}

const behaviorLabel = (h) => ({
  teal:'Routine', plum:'Scheduled', amber:'Alert', olive:'Count', slate:'Task', indigo:'List',
})[h] || h;

// ─── Day-of-week header strip ─────────────────────────────────────
function DowHeader({ T }) {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)',
      padding: '6px 8px 4px', background: T.bg,
      borderBottom: `1px solid ${T.divider}` }}>
      {DOW_SHORT.map((d, i) => (
        <div key={i} style={{ textAlign: 'center',
          ...TYPE.micro, fontFamily: FONT, color: T.fgFaint,
          letterSpacing: 0.5, fontSize: 10.5 }}>{d}</div>
      ))}
    </div>
  );
}

// ─── Month grid ───────────────────────────────────────────────────
function MonthGrid({ T, y, m, density='compact', filters }) {
  const cells = monthGrid(y, m);
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7,1fr)',
      gap: 1, padding: '1px 6px 6px', background: T.divider,
      borderTop: `1px solid ${T.divider}`,
      marginTop: -1 }}>
      {cells.map((c, i) => (
        <DayCell key={i} T={T} cell={c} density={density} filters={filters} />
      ))}
    </div>
  );
}

function DayCell({ T, cell, density, filters }) {
  const { y, m, d, outside } = cell;
  const evs = (CAL_EVENTS[dateKey(y,m,d)] || []).filter(e => {
    if (!filters) return true;
    if (filters.people && !filters.people.includes(e.person)) return false;
    if (filters.behaviors && !filters.behaviors.includes(e.hue)) return false;
    return true;
  });
  const today = isToday(y, m, d);
  const past = isPast(y, m, d);
  const hasOverdue = evs.some(e => e.kind === 'missed' && !past) || evs.some(e => e.hue === 'amber' && e.kind === 'missed');
  const cellHeight = density === 'expanded' ? 92 : 64;

  return (
    <div style={{
      background: T.surface,
      minHeight: cellHeight,
      padding: '4px 4px 3px',
      position: 'relative',
      opacity: outside ? 0.42 : 1,
    }}>
      {/* date number */}
      <div style={{
        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
        marginBottom: 2,
      }}>
        <div style={{
          width: 20, height: 20, borderRadius: R.pill,
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          border: today ? `1.5px solid ${T.teal}` : 'none',
          color: today ? T.teal : (past ? T.fgSubtle : T.fg),
          ...TYPE.mono, fontFamily: MONO, fontSize: 11.5, fontWeight: today ? 600 : 500,
        }}>{d}</div>
        {density === 'expanded' && evs.length > 2 && (
          <span style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgFaint, fontSize: 9.5 }}>+{evs.length - 2}</span>
        )}
      </div>

      {/* activity */}
      {density === 'compact' ? (
        <CompactActivity T={T} evs={evs} />
      ) : (
        <ExpandedActivity T={T} evs={evs} />
      )}

      {/* overdue corner cue */}
      {hasOverdue && (
        <div style={{ position: 'absolute', top: 3, right: 3,
          width: 5, height: 5, borderRadius: 3, background: T.amber }} />
      )}
    </div>
  );
}

function CompactActivity({ T, evs }) {
  if (evs.length === 0) return null;
  // collapse to unique hues, but show kind via fill (hit=filled, scheduled=ring, missed=ring w/ amber)
  const dots = evs.slice(0, 6);
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 3,
      alignContent: 'flex-end', minHeight: 12 }}>
      {dots.map((e, i) => {
        const c = hueOf(T, e.hue);
        if (e.kind === 'hit') {
          return <span key={i} style={{ width: 7, height: 7, borderRadius: 4, background: c }} />;
        }
        if (e.kind === 'missed') {
          return <span key={i} style={{ width: 7, height: 7, borderRadius: 4,
            background: 'transparent', border: `1.5px solid ${T.amber}` }} />;
        }
        // scheduled
        return <span key={i} style={{ width: 7, height: 7, borderRadius: 4,
          background: c+'40', border: `1px solid ${c}` }} />;
      })}
    </div>
  );
}

function ExpandedActivity({ T, evs }) {
  if (evs.length === 0) return null;
  const visible = evs.slice(0, 2);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
      {visible.map((e, i) => {
        const c = hueOf(T, e.hue);
        const isMiss = e.kind === 'missed';
        return (
          <div key={i} style={{
            display: 'flex', alignItems: 'center', gap: 3,
            padding: '1px 3px',
            borderRadius: 3,
            background: isMiss ? T.amber+'18' : (e.kind === 'scheduled' ? 'transparent' : c+'22'),
            border: e.kind === 'scheduled' ? `1px dashed ${c}88` : 'none',
            minHeight: 13,
          }}>
            {!isMiss && <span style={{ width: 4, height: 4, borderRadius: 2, background: c, flexShrink: 0 }} />}
            {isMiss && <span style={{ color: T.amber, fontSize: 8, lineHeight: 1, flexShrink: 0 }}>!</span>}
            <span style={{
              ...TYPE.micro, fontFamily: FONT,
              fontSize: 9, fontWeight: 500, letterSpacing: 0.1,
              color: isMiss ? T.amber : (e.kind === 'scheduled' ? c : T.fgMuted),
              whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'clip',
              minWidth: 0, flex: 1, lineHeight: 1.1,
            }}>{e.name}</span>
          </div>
        );
      })}
    </div>
  );
}

// ─── Legend strip (under grid) ────────────────────────────────────
function CalLegend({ T }) {
  return (
    <div style={{ padding: '10px 14px 12px', display: 'flex', gap: 14, alignItems: 'center',
      ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle, fontSize: 10, letterSpacing: 0.4 }}>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
        <span style={{ width:8, height:8, borderRadius:4, background:T.teal }} /> HIT
      </span>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
        <span style={{ width:8, height:8, borderRadius:4,
          background:T.teal+'40', border:`1px solid ${T.teal}` }} /> SCHEDULED
      </span>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
        <span style={{ width:8, height:8, borderRadius:4,
          background:'transparent', border:`1.5px solid ${T.amber}` }} /> MISSED
      </span>
      <div style={{ flex: 1 }} />
      <span>Tap-and-hold a day to add a log</span>
    </div>
  );
}

// ─── Week view (date-list style; one row per day) ─────────────────
function WeekView({ T, weekStart }) {
  // 7 days starting at weekStart (a {y,m,d})
  const days = [];
  const start = new Date(weekStart.y, weekStart.m, weekStart.d);
  for (let i = 0; i < 7; i++) {
    const dt = new Date(start); dt.setDate(start.getDate()+i);
    days.push({ y: dt.getFullYear(), m: dt.getMonth(), d: dt.getDate(), dow: dt.getDay() });
  }
  return (
    <div style={{ overflow:'auto' }}>
      {days.map((dt, i) => {
        const evs = CAL_EVENTS[dateKey(dt.y,dt.m,dt.d)] || [];
        const today = isToday(dt.y,dt.m,dt.d);
        return (
          <div key={i} style={{
            display:'flex', gap:10, padding:'10px 14px',
            borderBottom:`1px solid ${T.divider}`,
            background: today ? T.tealSoft+'40' : T.surface,
          }}>
            <div style={{ width: 44, flexShrink: 0, textAlign:'center', paddingTop:2 }}>
              <div style={{ ...TYPE.micro, fontFamily:FONT,
                color: today ? T.teal : T.fgFaint, letterSpacing:0.5, fontSize:10 }}>
                {DOW_FULL[dt.dow].toUpperCase()}
              </div>
              <div style={{ ...TYPE.title, fontFamily:MONO,
                color: today ? T.teal : T.fg, fontSize:22, lineHeight:1.1, fontWeight: today?700:500 }}>
                {dt.d}
              </div>
            </div>
            <div style={{ flex:1, minWidth:0, display:'flex', flexDirection:'column', gap:4 }}>
              {evs.length === 0 ? (
                <div style={{ ...TYPE.caption, fontFamily:FONT,
                  color:T.fgFaint, fontSize:12, padding:'8px 0', fontStyle:'italic' }}>
                  Nothing scheduled
                </div>
              ) : evs.map((e, j) => <WeekEventRow key={j} T={T} e={e} />)}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function WeekEventRow({ T, e }) {
  const c = hueOf(T, e.hue);
  const isMiss = e.kind === 'missed';
  const isSched = e.kind === 'scheduled';
  return (
    <div style={{
      display:'flex', alignItems:'center', gap:8,
      padding:'5px 8px', borderRadius:R.sm,
      background: isMiss ? T.amber+'12' : T.surface2,
      borderLeft: `3px solid ${isMiss ? T.amber : c}`,
    }}>
      <div style={{ width:4 }} />
      {e.time && (
        <span style={{ ...TYPE.mono, fontFamily:MONO,
          color:T.fgSubtle, fontSize:11, width:40 }}>{e.time}</span>
      )}
      <span style={{ ...TYPE.body, fontFamily:FONT, fontSize:13,
        color: isMiss ? T.amber : T.fg, flex:1,
        whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
        {e.name}
      </span>
      <span style={{ ...TYPE.micro, fontFamily:FONT,
        color: isMiss ? T.amber : (isSched ? c : T.fgFaint),
        letterSpacing:0.4, fontSize:9.5 }}>
        {isMiss ? 'MISSED' : (isSched ? 'SCHEDULED' : 'LOGGED')}
      </span>
    </div>
  );
}

// ─── 3-Day & Day views ────────────────────────────────────────────
function ThreeDayView({ T, start }) {
  const days = [];
  const s = new Date(start.y, start.m, start.d);
  for (let i = 0; i < 3; i++) {
    const dt = new Date(s); dt.setDate(s.getDate()+i);
    days.push({ y: dt.getFullYear(), m: dt.getMonth(), d: dt.getDate(), dow: dt.getDay() });
  }
  return (
    <div style={{ display:'grid', gridTemplateColumns:'repeat(3,1fr)',
      gap:1, background:T.divider, borderTop:`1px solid ${T.divider}` }}>
      {days.map((dt, i) => {
        const evs = CAL_EVENTS[dateKey(dt.y,dt.m,dt.d)] || [];
        const today = isToday(dt.y,dt.m,dt.d);
        return (
          <div key={i} style={{ background:T.surface, minHeight:540 }}>
            <div style={{ padding:'10px 8px 6px', textAlign:'center',
              background: today ? T.tealSoft+'80' : T.surface,
              borderBottom:`1px solid ${T.divider}` }}>
              <div style={{ ...TYPE.micro, fontFamily:FONT,
                color: today ? T.teal : T.fgFaint, letterSpacing:0.5, fontSize:9.5 }}>
                {DOW_FULL[dt.dow].toUpperCase()}
              </div>
              <div style={{ ...TYPE.title, fontFamily:MONO,
                color: today ? T.teal : T.fg, fontSize:20,
                fontWeight: today?700:500 }}>{dt.d}</div>
            </div>
            <div style={{ padding:'6px 4px', display:'flex',
              flexDirection:'column', gap:4 }}>
              {evs.map((e, j) => <ThreeDayCard key={j} T={T} e={e} />)}
              {evs.length === 0 && (
                <div style={{ ...TYPE.caption, fontFamily:FONT,
                  color:T.fgFaint, fontSize:11, textAlign:'center',
                  padding:'14px 4px', fontStyle:'italic' }}>—</div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function ThreeDayCard({ T, e }) {
  const c = hueOf(T, e.hue);
  const isMiss = e.kind === 'missed';
  const isSched = e.kind === 'scheduled';
  return (
    <div style={{
      padding:'5px 6px', borderRadius:R.sm,
      background: isMiss ? T.amber+'18' : (isSched ? T.surface : c+'18'),
      borderLeft: `2.5px solid ${isMiss ? T.amber : c}`,
      border: isSched ? `1px dashed ${c}66` : 'none',
      borderLeftWidth: 2.5, borderLeftStyle:'solid', borderLeftColor: isMiss ? T.amber : c,
    }}>
      {e.time && (
        <div style={{ ...TYPE.mono, fontFamily:MONO,
          color:T.fgFaint, fontSize:9.5, marginBottom:1 }}>{e.time}</div>
      )}
      <div style={{ ...TYPE.body, fontFamily:FONT, fontSize:11.5,
        color: isMiss ? T.amber : T.fg, lineHeight:1.2,
        whiteSpace:'nowrap', overflow:'hidden', textOverflow:'ellipsis' }}>
        {e.name}
      </div>
    </div>
  );
}

// ─── Agenda view ──────────────────────────────────────────────────
// Chronological list of timed events across N days. Each day = a header
// w/ DOW + date + count, then rows of (time · hue dot · name · person).
// All-day routines/habits surface as a small strip just under each header
// so they don't clutter the time-anchored list. Pick: agenda is the 3rd
// alt next to 3-Day primary and Month. Past days dim, today is highlighted.

function AgendaView({ T, start, days = 7 }) {
  const out = [];
  const s = new Date(start.y, start.m, start.d);
  for (let i = 0; i < days; i++) {
    const d = new Date(s.getFullYear(), s.getMonth(), s.getDate() + i);
    out.push({ y: d.getFullYear(), m: d.getMonth(), d: d.getDate(), dow: d.getDay() });
  }
  return (
    <div style={{ background: T.bg, paddingBottom: 80 }}>
      {out.map((dt, i) => {
        const evs = CAL_EVENTS[dateKey(dt.y, dt.m, dt.d)] || [];
        const timed  = evs.filter(e => e.time);
        const allDay = evs.filter(e => !e.time);
        const today = isToday(dt.y, dt.m, dt.d);
        const past  = isPast(dt.y, dt.m, dt.d);
        const tomorrow = !today && !past &&
          dt.y === TODAY.y && dt.m === TODAY.m && dt.d === TODAY.d + 1;
        return (
          <div key={i} style={{ opacity: past ? 0.55 : 1 }}>
            <AgendaDayHeader T={T} dt={dt} today={today} tomorrow={tomorrow}
              count={timed.length + allDay.length} />
            {allDay.length > 0 && <AgendaAllDayStrip T={T} evs={allDay} />}
            {timed.length === 0 && allDay.length === 0 && (
              <div style={{ padding: '8px 16px 14px',
                ...TYPE.caption, fontFamily: FONT, color: T.fgFaint, fontSize: 12 }}>
                Nothing scheduled.
              </div>
            )}
            {timed.sort((a, b) => a.time.localeCompare(b.time)).map((e, j) => (
              <AgendaEventRow key={j} T={T} e={e} past={past} />
            ))}
          </div>
        );
      })}
    </div>
  );
}

function AgendaDayHeader({ T, dt, today, tomorrow, count }) {
  const dow = DOW_FULL[dt.dow];
  return (
    <div style={{
      padding: '10px 16px 6px',
      background: today ? T.surface2 : T.bg,
      borderBottom: `1px solid ${T.divider}`,
      borderTop: today ? `2px solid ${T.teal}` : 'none',
      display: 'flex', alignItems: 'baseline', gap: 8,
    }}>
      <div style={{
        width: 32, textAlign: 'center',
        ...TYPE.mono, fontFamily: MONO,
        color: today ? T.teal : T.fg, fontSize: 18, fontWeight: 600, lineHeight: 1,
      }}>{dt.d}</div>
      <div style={{ flex: 1 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
          <span style={{ ...TYPE.body, fontFamily: FONT,
            color: today ? T.teal : T.fg, fontSize: 14, fontWeight: 600 }}>
            {today ? 'Today' : tomorrow ? 'Tomorrow' : dow}
          </span>
          <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 11.5 }}>
            {dow} · {MONTH_NAMES[dt.m].slice(0, 3)} {dt.d}
          </span>
        </div>
      </div>
      <span style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgFaint, fontSize: 11 }}>
        {count === 0 ? '—' : `${count} event${count === 1 ? '' : 's'}`}
      </span>
    </div>
  );
}

function AgendaAllDayStrip({ T, evs }) {
  return (
    <div style={{
      padding: '6px 16px 6px 56px',
      display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap',
      background: T.bg,
      borderBottom: `1px solid ${T.divider}`,
    }}>
      <span style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgFaint,
        fontSize: 10, letterSpacing: 0.4, marginRight: 4 }}>ALL DAY</span>
      {evs.slice(0, 6).map((e, i) => {
        const c = hueOf(T, e.hue);
        const miss = e.kind === 'missed';
        return (
          <span key={i} style={{
            ...TYPE.caption, fontFamily: FONT, fontSize: 11,
            padding: '2px 8px', borderRadius: R.pill,
            background: miss ? T.amber + '14' : c + '14',
            color: miss ? T.amber : c,
            border: `1px solid ${miss ? T.amber + '44' : c + '33'}`,
            display: 'inline-flex', alignItems: 'center', gap: 4,
          }}>
            <span style={{ width: 5, height: 5, borderRadius: 3, background: miss ? T.amber : c }} />
            {e.name}
            {miss && <span style={{ fontSize: 9, fontWeight: 700 }}>×</span>}
          </span>
        );
      })}
      {evs.length > 6 && (
        <span style={{ ...TYPE.caption, fontFamily: MONO, color: T.fgFaint, fontSize: 11 }}>
          +{evs.length - 6}
        </span>
      )}
    </div>
  );
}

function AgendaEventRow({ T, e, past }) {
  const c = hueOf(T, e.hue);
  const miss = e.kind === 'missed';
  const accent = miss ? T.amber : c;
  return (
    <div style={{
      display: 'flex', alignItems: 'flex-start', gap: 12,
      padding: '10px 16px',
      background: T.surface,
      borderBottom: `1px solid ${T.divider}`,
    }}>
      <div style={{ width: 44, flexShrink: 0, paddingTop: 1 }}>
        <div style={{ ...TYPE.mono, fontFamily: MONO,
          color: T.fg, fontSize: 13.5, fontWeight: 500 }}>{e.time}</div>
      </div>
      <div style={{ width: 3, alignSelf: 'stretch',
        background: accent, borderRadius: 2 }} />
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14, fontWeight: 500 }}>
            {e.name}
          </span>
          {miss && (
            <span style={{ ...TYPE.micro, fontFamily: FONT, color: T.amber,
              fontSize: 10, letterSpacing: 0.4 }}>MISSED</span>
          )}
          {past && !miss && e.kind === 'hit' && (
            <span style={{ color: c, fontSize: 11 }}>✓</span>
          )}
        </div>
        <div style={{ ...TYPE.caption, fontFamily: MONO,
          color: T.fgFaint, fontSize: 11, marginTop: 2,
          display: 'flex', alignItems: 'center', gap: 6 }}>
          <span>{e.hue}</span>
          {PEOPLE_NAMES[e.person] && <><span>·</span><span>{PEOPLE_NAMES[e.person]}</span></>}
        </div>
      </div>
    </div>
  );
}

function DayView({ T, date }) {
  const evs = CAL_EVENTS[dateKey(date.y,date.m,date.d)] || [];
  const today = isToday(date.y,date.m,date.d);
  // hourly timeline 6am - 10pm
  const hours = [];  for (let h = 6; h <= 22; h++) hours.push(h);
  // place "timed" events on the timeline; "untimed" go in a top section
  const timed = evs.filter(e => e.time);
  const untimed = evs.filter(e => !e.time);
  const parseH = (t) => { const [hh,mm] = t.split(':').map(Number); return hh + mm/60; };
  return (
    <div style={{ display:'flex', flexDirection:'column' }}>
      <div style={{ padding:'12px 14px 8px', background: today ? T.tealSoft+'60' : T.surface,
        borderBottom:`1px solid ${T.divider}` }}>
        <div style={{ ...TYPE.micro, fontFamily:FONT,
          color: today ? T.teal : T.fgSubtle, letterSpacing:0.5 }}>
          {today ? 'TODAY · ' : ''}{DOW_FULL[dowOf(date.y,date.m,date.d)].toUpperCase()}
        </div>
        <div style={{ ...TYPE.title, fontFamily:FONT, color:T.fg, fontSize:22 }}>
          {MONTH_NAMES[date.m]} {date.d}
        </div>
      </div>
      {untimed.length > 0 && (
        <div style={{ padding:'10px 14px 4px', background:T.surface,
          borderBottom:`1px solid ${T.divider}` }}>
          <div style={{ ...TYPE.micro, fontFamily:FONT, color:T.fgFaint,
            letterSpacing:0.5, marginBottom:6 }}>ALL DAY · ROUTINES</div>
          <div style={{ display:'flex', flexDirection:'column', gap:4 }}>
            {untimed.map((e, i) => <WeekEventRow key={i} T={T} e={e} />)}
          </div>
        </div>
      )}
      <div style={{ position:'relative', background:T.surface }}>
        {hours.map((h, i) => (
          <div key={h} style={{
            display:'flex', alignItems:'flex-start', minHeight:42,
            borderBottom:`1px solid ${T.divider}`,
          }}>
            <div style={{ width:46, flexShrink:0, padding:'4px 6px 0',
              textAlign:'right', ...TYPE.mono, fontFamily:MONO,
              color:T.fgFaint, fontSize:10.5 }}>
              {h === 12 ? '12pm' : h > 12 ? `${h-12}pm` : `${h}am`}
            </div>
            <div style={{ flex:1, position:'relative', minHeight:42, borderLeft:`1px solid ${T.divider}` }}>
              {timed.filter(e => Math.floor(parseH(e.time)) === h).map((e, j) => (
                <DayTimelineEvent key={j} T={T} e={e} startMin={(parseH(e.time) - h)*60} />
              ))}
              {today && h === 14 && (
                <div style={{ position:'absolute', top:24, left:0, right:0,
                  height:1.5, background:T.teal, zIndex:2 }}>
                  <div style={{ position:'absolute', left:-4, top:-3, width:7, height:7,
                    borderRadius:4, background:T.teal }} />
                </div>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

function DayTimelineEvent({ T, e, startMin }) {
  const c = hueOf(T, e.hue);
  return (
    <div style={{
      position:'absolute', top: startMin*0.7, left:6, right:8,
      padding:'5px 8px', borderRadius:R.sm,
      background: c+'22', borderLeft:`3px solid ${c}`, minHeight:30,
    }}>
      <div style={{ display:'flex', alignItems:'baseline', gap:6 }}>
        <span style={{ ...TYPE.mono, fontFamily:MONO, color:T.fgSubtle, fontSize:10 }}>{e.time}</span>
        <span style={{ ...TYPE.body, fontFamily:FONT, color:T.fg, fontSize:12.5,
          flex:1, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap' }}>{e.name}</span>
      </div>
    </div>
  );
}

// ─── Day-detail bottom sheet ──────────────────────────────────────
function DayDetailSheet({ T, date, dimmed }) {
  const evs = CAL_EVENTS[dateKey(date.y,date.m,date.d)] || [];
  const past = isPast(date.y,date.m,date.d);
  const today = isToday(date.y,date.m,date.d);

  const logged    = evs.filter(e => e.kind === 'hit');
  const scheduled = evs.filter(e => e.kind === 'scheduled');
  const missed    = evs.filter(e => e.kind === 'missed');

  return (
    <div style={{ position:'absolute', inset:0 }}>
      {dimmed && (
        <div style={{ position:'absolute', inset:0, background:T.overlay }} />
      )}
      <div style={{ position:'absolute', left:0, right:0, bottom:0,
        background:T.surface, borderTopLeftRadius:R.lg, borderTopRightRadius:R.lg,
        boxShadow:SHADOW.lg, maxHeight:'72%', overflow:'auto',
        display:'flex', flexDirection:'column' }}>
        <div style={{ display:'flex', justifyContent:'center', padding:'8px 0 4px' }}>
          <div style={{ width:36, height:4, background:T.borderStrong, borderRadius:2 }} />
        </div>
        <div style={{ padding:'4px 18px 12px', borderBottom:`1px solid ${T.divider}`,
          display:'flex', alignItems:'baseline', gap:10 }}>
          <div style={{ flex:1 }}>
            <div style={{ ...TYPE.micro, fontFamily:FONT,
              color:today ? T.teal : T.fgFaint, letterSpacing:0.5 }}>
              {today ? 'TODAY · ' : ''}{DOW_FULL[dowOf(date.y,date.m,date.d)].toUpperCase()}
            </div>
            <div style={{ ...TYPE.title, fontFamily:FONT, color:T.fg, fontSize:21 }}>
              {MONTH_NAMES[date.m]} {date.d}
            </div>
          </div>
          <span style={{ ...TYPE.caption, fontFamily:FONT,
            color:T.fgSubtle, fontSize:12 }}>×</span>
        </div>

        {logged.length > 0 && (
          <DaySection T={T} title="Logged" count={logged.length}>
            {logged.map((e, i) => <DayEventRow key={i} T={T} e={e} backfillable={past} />)}
          </DaySection>
        )}
        {scheduled.length > 0 && (
          <DaySection T={T} title={past ? "Scheduled (open)" : "Scheduled"} count={scheduled.length}>
            {scheduled.map((e, i) => <DayEventRow key={i} T={T} e={e} />)}
          </DaySection>
        )}
        {missed.length > 0 && (
          <DaySection T={T} title="Missed" count={missed.length} tint={T.amber}>
            {missed.map((e, i) => <DayEventRow key={i} T={T} e={e} ctaLabel="Backfill" />)}
          </DaySection>
        )}
        {past && (
          <div style={{ padding:'14px 18px', borderTop:`1px solid ${T.divider}` }}>
            <div style={{
              padding:'12px 14px',
              borderRadius:R.md,
              border:`1px dashed ${T.borderStrong}`,
              background:T.surface2,
              display:'flex', alignItems:'center', gap:10,
            }}>
              <span style={{ color:T.teal, fontSize:18 }}>+</span>
              <span style={{ ...TYPE.body, fontFamily:FONT, color:T.fg, fontSize:13, flex:1 }}>
                Log something for {MONTH_NAMES[date.m]} {date.d}
              </span>
              <span style={{ ...TYPE.caption, fontFamily:FONT, color:T.fgFaint, fontSize:11 }}>
                or hold a cell
              </span>
            </div>
          </div>
        )}
        <div style={{ height: 12 }} />
      </div>
    </div>
  );
}

function DaySection({ T, title, count, tint, children }) {
  return (
    <div>
      <div style={{ padding:'12px 18px 4px',
        display:'flex', alignItems:'baseline', gap:8 }}>
        <span style={{ ...TYPE.micro, fontFamily:FONT,
          color: tint || T.fgSubtle, letterSpacing:0.6 }}>
          {title.toUpperCase()}
        </span>
        <span style={{ ...TYPE.mono, fontFamily:MONO,
          color:T.fgFaint, fontSize:11 }}>{count}</span>
      </div>
      <div>{children}</div>
    </div>
  );
}

function DayEventRow({ T, e, backfillable, ctaLabel }) {
  const c = hueOf(T, e.hue);
  return (
    <div style={{
      display:'flex', alignItems:'center', gap:10,
      padding:'10px 18px', borderTop:`1px solid ${T.divider}`,
    }}>
      <div style={{ width:3, alignSelf:'stretch', background:c, borderRadius:2 }} />
      <div style={{ flex:1, minWidth:0 }}>
        <div style={{ ...TYPE.body, fontFamily:FONT, color:T.fg, fontSize:14 }}>{e.name}</div>
        <div style={{ ...TYPE.caption, fontFamily:FONT, color:T.fgSubtle, fontSize:12,
          display:'flex', alignItems:'center', gap:6 }}>
          {e.time && <span style={{ fontFamily:MONO, color:T.fgSubtle }}>{e.time}</span>}
          {e.time && <span style={{ color:T.fgFaint }}>·</span>}
          <span>{PEOPLE_NAMES[e.person] || 'You'}</span>
        </div>
      </div>
      {ctaLabel && (
        <span style={{ ...TYPE.caption, fontFamily:FONT,
          color:T.amber, fontSize:12, fontWeight:600,
          padding:'4px 10px', borderRadius:R.pill,
          border:`1px solid ${T.amber}55`, background:T.amber+'10' }}>
          {ctaLabel}
        </span>
      )}
      {!ctaLabel && (
        <span style={{ color:T.fgFaint, fontSize:16 }}>›</span>
      )}
    </div>
  );
}

// ─── Backfill flow (item picker + log form) ───────────────────────
function BackfillPicker({ T, date }) {
  const items = [
    { id:'i1',  name:'Water',       hue:'teal',  hint:'8/day routine' },
    { id:'i3',  name:'Vitamin D',   hue:'teal',  hint:'Daily' },
    { id:'i2',  name:'Amoxicillin', hue:'amber', hint:'Rx · twice daily' },
    { id:'i5',  name:'Migraine',    hue:'plum',  hint:'Tracker · w/ severity' },
    { id:'i4',  name:'Stretch',     hue:'teal',  hint:'Daily' },
    { id:'i12', name:'Coffees',     hue:'olive', hint:'Countable' },
  ];
  return (
    <div style={{ position:'absolute', inset:0 }}>
      <div style={{ position:'absolute', inset:0, background:T.overlay }} />
      <div style={{ position:'absolute', left:0, right:0, bottom:0,
        background:T.surface, borderTopLeftRadius:R.lg, borderTopRightRadius:R.lg,
        boxShadow:SHADOW.lg, maxHeight:'82%' }}>
        <div style={{ display:'flex', justifyContent:'center', padding:'8px 0 4px' }}>
          <div style={{ width:36, height:4, background:T.borderStrong, borderRadius:2 }} />
        </div>
        <div style={{ padding:'4px 18px 12px' }}>
          <div style={{ ...TYPE.h2, fontFamily:FONT, color:T.fg }}>
            Add a log for {MONTH_NAMES[date.m]} {date.d}
          </div>
          <div style={{ ...TYPE.caption, fontFamily:FONT, color:T.fgSubtle, marginTop:2 }}>
            Pick what to log. The date is set; you can tweak the time on the next screen.
          </div>
        </div>
        <div style={{ padding:'4px 14px 8px' }}>
          <div style={{
            display:'flex', alignItems:'center', gap:8,
            padding:'8px 12px', borderRadius:R.pill,
            background:T.surface2, border:`1px solid ${T.border}`,
          }}>
            <span style={{ color:T.fgFaint, fontSize:13 }}>⌕</span>
            <span style={{ ...TYPE.body, fontFamily:FONT, color:T.fgFaint, fontSize:13 }}>Search items…</span>
          </div>
        </div>
        <div style={{ ...TYPE.micro, fontFamily:FONT, color:T.fgFaint,
          letterSpacing:0.5, padding:'8px 18px 4px' }}>SUGGESTED · DUE OR LOGGED RECENTLY</div>
        <div style={{ borderTop:`1px solid ${T.divider}`, borderBottom:`1px solid ${T.divider}` }}>
          {items.map((it, i) => {
            const c = hueOf(T, it.hue);
            return (
              <div key={it.id} style={{
                display:'flex', alignItems:'center', gap:12,
                padding:'12px 18px', borderTop: i===0 ? 'none' : `1px solid ${T.divider}`,
                background: i === 4 ? T.tealSoft+'40' : T.surface,
              }}>
                <div style={{ width:8, height:32, borderRadius:2, background:c }} />
                <div style={{ flex:1 }}>
                  <div style={{ ...TYPE.body, fontFamily:FONT, color:T.fg, fontSize:14 }}>{it.name}</div>
                  <div style={{ ...TYPE.caption, fontFamily:FONT, color:T.fgSubtle, fontSize:12 }}>{it.hint}</div>
                </div>
                <span style={{ color:T.fgFaint, fontSize:16 }}>›</span>
              </div>
            );
          })}
        </div>
        <div style={{ height: 14 }} />
      </div>
    </div>
  );
}

function BackfillForm({ T, date, item }) {
  return (
    <div style={{ position:'absolute', inset:0 }}>
      <div style={{ position:'absolute', inset:0, background:T.overlay }} />
      <div style={{ position:'absolute', left:0, right:0, bottom:0,
        background:T.surface, borderTopLeftRadius:R.lg, borderTopRightRadius:R.lg,
        boxShadow:SHADOW.lg, maxHeight:'80%' }}>
        <div style={{ display:'flex', justifyContent:'center', padding:'8px 0 4px' }}>
          <div style={{ width:36, height:4, background:T.borderStrong, borderRadius:2 }} />
        </div>
        <div style={{ padding:'4px 18px 12px', display:'flex', alignItems:'flex-start', gap:10 }}>
          <span style={{ ...TYPE.caption, fontFamily:FONT,
            color:T.fgSubtle, fontSize:13, cursor:'pointer' }}>‹ Back</span>
          <div style={{ flex:1 }} />
        </div>
        <div style={{ padding:'0 18px 14px' }}>
          <div style={{ ...TYPE.micro, fontFamily:FONT,
            color:T.amber, letterSpacing:0.6 }}>BACKFILL · WROTE IN HISTORY</div>
          <div style={{ ...TYPE.h2, fontFamily:FONT, color:T.fg, marginTop:2 }}>
            {item.name}
          </div>
        </div>

        <div style={{ borderTop:`1px solid ${T.divider}` }}>
          <FormRow T={T} label="When" value={`${MONTH_NAMES[date.m]} ${date.d}, 2026`} hint="held cell" />
          <FormRow T={T} label="Time" value="around midday" hint="optional" />
          <FormRow T={T} label="Severity" value="—" hint={`${item.name === 'Migraine' ? 'per-event field' : ''}`} />
          <FormRow T={T} label="Triggers" value="—" />
          <FormRow T={T} label="Note" value="—" multi />
        </div>

        <div style={{ padding:'14px 18px',
          background:T.amber+'10', borderTop:`1px solid ${T.amber}33`,
          display:'flex', alignItems:'center', gap:10 }}>
          <span style={{ color:T.amber, fontSize:14 }}>◆</span>
          <span style={{ ...TYPE.caption, fontFamily:FONT, color:T.fgMuted, fontSize:12, lineHeight:1.4 }}>
            This log will show <strong>"Backfilled"</strong> in its history because its date is in the past.
            Streaks &amp; stats still credit it.
          </span>
        </div>

        <div style={{ padding:'14px 18px', display:'flex', gap:10 }}>
          <div style={{ flex:1, padding:'12px 0', textAlign:'center',
            border:`1px solid ${T.borderStrong}`, borderRadius:R.md,
            ...TYPE.body, fontFamily:FONT, color:T.fg, fontSize:14 }}>
            Cancel
          </div>
          <div style={{ flex:2, padding:'12px 0', textAlign:'center',
            background:T.teal, color:'#fff', borderRadius:R.md,
            ...TYPE.body, fontFamily:FONT, fontSize:14, fontWeight:600 }}>
            Save log
          </div>
        </div>
        <div style={{ height:6 }} />
      </div>
    </div>
  );
}

function FormRow({ T, label, value, hint, multi }) {
  return (
    <div style={{
      padding: multi ? '12px 18px 16px' : '12px 18px',
      borderBottom:`1px solid ${T.divider}`,
      display:'flex', alignItems: multi ? 'flex-start' : 'center', gap:12,
    }}>
      <div style={{ ...TYPE.caption, fontFamily:FONT, color:T.fgSubtle,
        fontSize:12, width:80, flexShrink:0,
        letterSpacing:0.3 }}>{label}</div>
      <div style={{ flex:1 }}>
        <div style={{ ...TYPE.body, fontFamily:FONT,
          color: value === '—' ? T.fgFaint : T.fg, fontSize:14 }}>{value}</div>
        {hint && (
          <div style={{ ...TYPE.caption, fontFamily:FONT, color:T.fgFaint, fontSize:11, marginTop:2 }}>{hint}</div>
        )}
      </div>
      {!multi && <span style={{ color:T.fgFaint, fontSize:16 }}>›</span>}
    </div>
  );
}

// ─── Apply-to picker ──────────────────────────────────────────────
function ApplyToPicker({ T }) {
  const opts = [
    { id:'one',    label:'Just Friday, May 22',  hint:'Only this occurrence shifts. The rule keeps going.', glyph:'•' },
    { id:'future', label:'From Friday on',        hint:'Splits the series here. Past instances are preserved.', glyph:'▶' },
    { id:'all',    label:'Every Friday',          hint:'Past and future. Rewrites the rule.', glyph:'⇄' },
  ];
  return (
    <div style={{ position:'absolute', inset:0 }}>
      <div style={{ position:'absolute', inset:0, background:T.overlay }} />
      <div style={{ position:'absolute', left:0, right:0, bottom:0,
        background:T.surface, borderTopLeftRadius:R.lg, borderTopRightRadius:R.lg,
        boxShadow:SHADOW.lg }}>
        <div style={{ display:'flex', justifyContent:'center', padding:'8px 0 4px' }}>
          <div style={{ width:36, height:4, background:T.borderStrong, borderRadius:2 }} />
        </div>
        <div style={{ padding:'4px 18px 12px' }}>
          <div style={{ ...TYPE.micro, fontFamily:FONT, color:T.fgFaint, letterSpacing:0.6 }}>
            STANDUP · WEEKLY · TIME CHANGE
          </div>
          <div style={{ ...TYPE.h2, fontFamily:FONT, color:T.fg, marginTop:4 }}>
            Apply this change to…
          </div>
          <div style={{ ...TYPE.caption, fontFamily:FONT, color:T.fgSubtle,
            marginTop:4, lineHeight:1.4, fontSize:12.5 }}>
            You moved the time from <span style={{ color:T.fg, fontFamily:MONO }}>09:30</span> to <span style={{ color:T.fg, fontFamily:MONO }}>10:00</span>.
            Pick how far that change reaches.
          </div>
        </div>
        <div style={{ borderTop:`1px solid ${T.divider}` }}>
          {opts.map((o, i) => (
            <div key={o.id} style={{
              padding:'14px 18px',
              borderBottom:`1px solid ${T.divider}`,
              display:'flex', alignItems:'flex-start', gap:14,
              background: i === 1 ? T.tealSoft+'30' : T.surface,
            }}>
              <div style={{ width:28, height:28, borderRadius:R.pill, flexShrink:0,
                background: i === 1 ? T.teal : T.surface2,
                color: i === 1 ? '#fff' : T.fgSubtle,
                display:'flex', alignItems:'center', justifyContent:'center',
                fontSize:13, fontWeight:600 }}>{o.glyph}</div>
              <div style={{ flex:1 }}>
                <div style={{ ...TYPE.body, fontFamily:FONT, color:T.fg, fontSize:14.5, fontWeight: i === 1 ? 600 : 500 }}>
                  {o.label}
                </div>
                <div style={{ ...TYPE.caption, fontFamily:FONT, color:T.fgSubtle, fontSize:12.5, marginTop:2, lineHeight:1.4 }}>
                  {o.hint}
                </div>
              </div>
              <div style={{
                width:22, height:22, borderRadius:11,
                border:`2px solid ${i === 1 ? T.teal : T.borderStrong}`,
                background: i === 1 ? T.teal : 'transparent',
                display:'flex', alignItems:'center', justifyContent:'center',
                marginTop:4,
              }}>
                {i === 1 && <div style={{ width:8, height:8, borderRadius:4, background:'#fff' }} />}
              </div>
            </div>
          ))}
        </div>
        <div style={{ padding:'14px 18px', display:'flex', gap:10 }}>
          <div style={{ flex:1, padding:'12px 0', textAlign:'center',
            border:`1px solid ${T.borderStrong}`, borderRadius:R.md,
            ...TYPE.body, fontFamily:FONT, color:T.fg, fontSize:14 }}>
            Cancel
          </div>
          <div style={{ flex:2, padding:'12px 0', textAlign:'center',
            background:T.teal, color:'#fff', borderRadius:R.md,
            ...TYPE.body, fontFamily:FONT, fontSize:14, fontWeight:600 }}>
            Save change
          </div>
        </div>
        <div style={{ height:6 }} />
      </div>
    </div>
  );
}

// ─── Per-item calendar (4-state) ──────────────────────────────────
// hit | miss | paused | non-day. Range toggle on top.
function PerItemCalendar({ T, hue='teal', mode='month' }) {
  // synthesize a 30-day strip and a month grid for "Stretch" (teal routine)
  // States by date in May:
  const stateOf = (y,m,d) => {
    if (y !== 2026 || m !== 4) return 'nonday';
    if (d > TODAY.d) return 'future';
    if ([4,9].includes(d)) return 'paused';
    if ([0,7,14,21,28].includes(d % 7)) {} // n/a
    // pattern: most days hit, some miss
    const missDays = [4,6,8,10,12,13];
    if (missDays.includes(d)) return 'miss';
    return 'hit';
  };
  const cells = monthGrid(2026, 4);
  const cellFor = (s) => {
    if (s === 'hit')      return { bg: T[hue],         border: T[hue],       label: '✓' };
    if (s === 'miss')     return { bg: T.danger+'40',  border: T.danger,     label: '·' };
    if (s === 'paused')   return { bg: 'transparent',  border: T.fgFaint,    label: '—', dashed:true };
    if (s === 'future')   return { bg: T[hue]+'18',    border: T[hue]+'55',  label: '',  light:true };
    return                       { bg: T.surface2,    border: T.border,     label: '',  muted:true };
  };
  return (
    <div>
      <div style={{ padding:'8px 14px 12px', borderBottom:`1px solid ${T.divider}`,
        display:'flex', alignItems:'center', gap:8 }}>
        <span style={{ ...TYPE.caption, fontFamily:FONT, color:T.fgSubtle }}>‹ Apr</span>
        <div style={{ flex:1, textAlign:'center' }}>
          <div style={{ ...TYPE.h2, fontFamily:FONT, color:T.fg, fontSize:17 }}>May 2026</div>
          <div style={{ ...TYPE.caption, fontFamily:FONT, color:T.fgSubtle, fontSize:11 }}>
            21 hits · 6 misses · 2 paused
          </div>
        </div>
        <span style={{ ...TYPE.caption, fontFamily:FONT, color:T.fgSubtle }}>Jun ›</span>
      </div>

      <div style={{ padding:'8px 14px',
        borderBottom:`1px solid ${T.divider}`, display:'flex', gap:6 }}>
        {['Month','Quarter','Year'].map((r, i) => (
          <div key={r} style={{
            padding:'5px 12px', borderRadius:R.pill,
            background: i === 0 ? T[hue]+'22' : T.surface2,
            border:`1px solid ${i === 0 ? T[hue]+'66' : T.border}`,
            ...TYPE.caption, fontFamily:FONT,
            color: i === 0 ? T[hue] : T.fgSubtle,
            fontSize:12, fontWeight: i === 0 ? 600 : 500,
          }}>{r}</div>
        ))}
        <div style={{ flex:1 }} />
        <span style={{ ...TYPE.micro, fontFamily:FONT, color:T.fgFaint,
          fontSize:10, letterSpacing:0.5, alignSelf:'center' }}>HOLD A CELL → ADD LOG</span>
      </div>

      <DowHeader T={T} />

      <div style={{ display:'grid', gridTemplateColumns:'repeat(7,1fr)', gap:4,
        padding:'6px 10px 12px', background:T.bg }}>
        {cells.map((c, i) => {
          const s = c.outside ? 'nonday' : stateOf(c.y,c.m,c.d);
          const spec = cellFor(s);
          const today = isToday(c.y,c.m,c.d);
          return (
            <div key={i} style={{
              aspectRatio:'1 / 1', position:'relative',
              display:'flex', alignItems:'center', justifyContent:'center',
              borderRadius:R.sm,
              background: spec.bg,
              border: spec.dashed ? `1px dashed ${spec.border}` : `1px solid ${spec.border}`,
              opacity: c.outside ? 0.4 : 1,
              boxShadow: today ? `0 0 0 1.5px ${T.teal}` : 'none',
            }}>
              <div style={{ position:'absolute', top:2, left:4,
                ...TYPE.mono, fontFamily:MONO, fontSize:9.5,
                color: s === 'hit' ? 'rgba(255,255,255,0.85)' :
                       s === 'miss' ? T.amber :
                       s === 'paused' ? T.fgFaint :
                       T.fgSubtle, fontWeight:500 }}>{c.d}</div>
              {s === 'hit' && (
                <div style={{ color:'#fff', fontSize:14, opacity:0.95 }}>✓</div>
              )}
              {s === 'miss' && (
                <div style={{ width:6, height:6, borderRadius:3, background:T.amber }} />
              )}
              {s === 'paused' && (
                <div style={{ width:10, height:1.5, background:T.fgFaint }} />
              )}
            </div>
          );
        })}
      </div>

      <div style={{ padding:'4px 14px 12px', display:'flex', flexWrap:'wrap',
        gap:10, ...TYPE.micro, fontFamily:FONT, color:T.fgSubtle, letterSpacing:0.3 }}>
        <LegendDot T={T} color={T[hue]} label="HIT" filled>✓</LegendDot>
        <LegendDot T={T} color={T.danger} label="MISS"><span style={{ width:5, height:5, borderRadius:3, background:T.amber }} /></LegendDot>
        <LegendDot T={T} color={T.fgFaint} label="PAUSED" dashed><span style={{ width:6, height:1.5, background:T.fgFaint }} /></LegendDot>
        <LegendDot T={T} color={T.border} label="NON-DAY" muted />
      </div>
    </div>
  );
}

function LegendDot({ T, color, label, filled, dashed, muted, children }) {
  return (
    <span style={{ display:'inline-flex', alignItems:'center', gap:5 }}>
      <span style={{
        width:14, height:14, borderRadius:3,
        background: filled ? color : (muted ? T.surface2 : 'transparent'),
        border: dashed ? `1px dashed ${color}` : `1px solid ${color}`,
        display:'flex', alignItems:'center', justifyContent:'center',
        color:'#fff', fontSize:9,
      }}>{filled ? '✓' : children}</span>
      <span style={{ fontSize:10, letterSpacing:0.4 }}>{label}</span>
    </span>
  );
}

// ─── Drawer w/ Calendar promoted ──────────────────────────────────
function DrawerWithCalendar({ T }) {
  const modules = [
    { id:'core', name:'TilesApp', hue:'slate', glyph:'◇',
      views:[
        { id:'today',  name:'Today',     hint:'Overdue + due today',  hue:'amber',  glyph:'◐' },
        { id:'cal',    name:'Calendar',  hint:'May · 28 days active', hue:'teal',   glyph:'▦', active:true },
        { id:'all',    name:'All items', hint:'23 items',             hue:'slate',  glyph:'☰' },
        { id:'habits', name:'Habits',    hint:'recurring',            hue:'teal',   glyph:'↻' },
        { id:'meds',   name:'Medications', hint:'4 items',            hue:'indigo', glyph:'☰' },
        { id:'over',   name:'Overdue',   hint:'past due',             hue:'amber',  glyph:'!' },
      ]
    },
    { id:'meals',  name:'Meal planning', hue:'olive', glyph:'◇', isModule:true, views:[] },
    { id:'chores', name:'Chores',        hue:'plum',  glyph:'◇', isModule:true, views:[] },
  ];

  return (
    <AppShell T={T} fab={false} tabs={false}>
      <div style={{ position:'relative', height:'100%', overflow:'hidden' }}>
        <div style={{ opacity:0.25, pointerEvents:'none' }}>
          <CalendarMonthScreen T={T} density="compact" />
        </div>
        <div style={{ position:'absolute', inset:0, background:T.overlay }} />
        <div style={{ position:'absolute', top:0, bottom:0, left:0, width:'80%',
          background:T.surface, boxShadow:SHADOW.lg,
          display:'flex', flexDirection:'column' }}>
          <div style={{ padding:'20px 16px 12px', borderBottom:`1px solid ${T.border}`,
            display:'flex', alignItems:'flex-start', gap:8 }}>
            <div style={{ flex:1 }}>
              <div style={{ ...TYPE.title, fontFamily:FONT, color:T.fg, fontSize:20 }}>TilesApp</div>
              <div style={{ ...TYPE.caption, fontFamily:FONT, color:T.fgSubtle }}>local · v0.1</div>
            </div>
            <div style={{ width:36, height:36, borderRadius:R.pill,
              display:'flex', alignItems:'center', justifyContent:'center',
              color:T.fgSubtle, fontSize:18 }}>⚙</div>
          </div>
          <div style={{ flex:1, overflow:'auto' }}>
            <div style={{ ...TYPE.micro, fontFamily:FONT, color:T.fgSubtle,
              letterSpacing:0.6, padding:'12px 16px 6px' }}>MODULES</div>
            {modules.map(mod => {
              const moduleHue = T[mod.hue] || T.slate;
              const isOpen = mod.id === 'core';
              return (
                <div key={mod.id}>
                  <div style={{ display:'flex', alignItems:'center', gap:12,
                    padding:'12px 16px' }}>
                    <div style={{ width:22, height:22, borderRadius:R.sm,
                      background:moduleHue+'22', color:moduleHue,
                      display:'flex', alignItems:'center', justifyContent:'center',
                      fontSize:13, flexShrink:0 }}>{mod.glyph}</div>
                    <div style={{ flex:1, ...TYPE.body, fontFamily:FONT,
                      color:T.fg, fontSize:14, fontWeight:600 }}>{mod.name}</div>
                    <span style={{ color:T.fgFaint, fontSize:12,
                      transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)' }}>›</span>
                  </div>
                  {isOpen && mod.views.map(vw => {
                    const hue = T[vw.hue] || T.slate;
                    return (
                      <div key={vw.id} style={{
                        display:'flex', alignItems:'center', gap:10,
                        padding:'9px 16px 9px 50px',
                        background: vw.active ? T.teal+'14' : 'transparent',
                        position:'relative',
                      }}>
                        {vw.active && <div style={{ position:'absolute', left:0, top:4, bottom:4,
                          width:3, background:T.teal, borderRadius:2 }} />}
                        <div style={{ width:14, color:hue, fontSize:12, textAlign:'center' }}>{vw.glyph}</div>
                        <div style={{ flex:1, ...TYPE.body, fontFamily:FONT,
                          color:T.fg, fontSize:13.5, fontWeight: vw.active ? 600 : 500 }}>{vw.name}</div>
                        <span style={{ ...TYPE.caption, fontFamily:FONT,
                          color:T.fgFaint, fontSize:11 }}>{vw.hint}</span>
                      </div>
                    );
                  })}
                </div>
              );
            })}
            <div style={{ height:14 }} />
            <div style={{ ...TYPE.micro, fontFamily:FONT, color:T.fgSubtle,
              letterSpacing:0.6, padding:'14px 16px 6px' }}>PINNED VIEWS</div>
            <div style={{ padding:'10px 16px', ...TYPE.caption, fontFamily:FONT, color:T.fgFaint, fontSize:12 }}>
              ◐ Today · ▦ Calendar · ☰ All
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

// ─── Top-level screen wrappers ────────────────────────────────────
function CalendarAgendaScreen({ T, start = { y:2026, m:4, d:14 }, days = 7 }) {
  return (
    <AppShell T={T} fab={false} tabs={false}>
      <div style={{ height:'100%', display:'flex', flexDirection:'column' }}>
        <CalTopBar T={T} monthLabel="May 14 — May 20" range="agenda" />
        <CalFilterRow T={T} />
        <div style={{ flex:1, overflow:'auto' }}>
          <AgendaView T={T} start={start} days={days} />
        </div>
      </div>
    </AppShell>
  );
}

function CalendarMonthScreen({ T, density='compact', filters, sheet, holdCell }) {
  return (
    <AppShell T={T} fab={false} tabs={false}>
      <div style={{ height:'100%', display:'flex', flexDirection:'column',
        position:'relative', overflow:'hidden' }}>
        <CalTopBar T={T} monthLabel="May 2026" range="month" />
        <CalFilterRow T={T} peopleActive={filters?.people || [0,1,2]}
          behaviorsActive={filters?.behaviors || ['teal','plum','amber','olive','slate']} />
        <DowHeader T={T} />
        <div style={{ flex:1, overflow:'auto', position:'relative' }}>
          <MonthGrid T={T} y={2026} m={4} density={density} filters={filters} />
          {holdCell && (
            <div style={{ position:'absolute',
              top: 64*Math.floor((4+ holdCell.d - 1)/7) + 8,
              left: 8 + ((4 + holdCell.d - 1) % 7) * 53, width:50, height:54,
              border:`2px solid ${T.teal}`,
              borderRadius:R.sm, pointerEvents:'none',
              boxShadow:`0 0 0 6px ${T.teal}22` }} />
          )}
          <CalLegend T={T} />
        </div>
        {sheet}
      </div>
    </AppShell>
  );
}

function CalendarWeekScreen({ T }) {
  return (
    <AppShell T={T} fab={false} tabs={false}>
      <div style={{ height:'100%', display:'flex', flexDirection:'column' }}>
        <CalTopBar T={T} monthLabel="May 11 — 17" range="week" />
        <CalFilterRow T={T} />
        <div style={{ flex:1, overflow:'auto' }}>
          <WeekView T={T} weekStart={{ y:2026, m:4, d:11 }} />
        </div>
      </div>
    </AppShell>
  );
}

function CalendarThreeDayScreen({ T }) {
  return (
    <AppShell T={T} fab={false} tabs={false}>
      <div style={{ height:'100%', display:'flex', flexDirection:'column' }}>
        <CalTopBar T={T} monthLabel="May 14 — 16" range="3day" />
        <CalFilterRow T={T} />
        <div style={{ flex:1, overflow:'auto' }}>
          <ThreeDayView T={T} start={{ y:2026, m:4, d:14 }} />
        </div>
      </div>
    </AppShell>
  );
}

function CalendarDayScreen({ T }) {
  return (
    <AppShell T={T} fab={false} tabs={false}>
      <div style={{ height:'100%', display:'flex', flexDirection:'column' }}>
        <CalTopBar T={T} monthLabel="Thu · May 14" range="day" />
        <CalFilterRow T={T} />
        <div style={{ flex:1, overflow:'auto' }}>
          <DayView T={T} date={{ y:2026, m:4, d:14 }} />
        </div>
      </div>
    </AppShell>
  );
}

function PerItemCalendarScreen({ T }) {
  return (
    <AppShell T={T} fab={false} tabs={false}>
      <div style={{ padding:'8px 8px', display:'flex', alignItems:'center', gap:4,
        borderBottom:`1px solid ${T.border}`, background:T.surface }}>
        <HeaderIcon T={T} glyph="‹" />
        <div style={{ flex:1, paddingLeft:4 }}>
          <div style={{ ...TYPE.micro, fontFamily:FONT, color:T.fgFaint, letterSpacing:0.5 }}>STRETCH</div>
          <div style={{ ...TYPE.h2, fontFamily:FONT, color:T.fg, fontSize:16 }}>History</div>
        </div>
        <HeaderIcon T={T} glyph="⌕" />
        <HeaderIcon T={T} glyph="⋯" />
      </div>
      <div style={{ overflow:'auto', height:'calc(100% - 49px)' }}>
        <PerItemCalendar T={T} hue="teal" />
        <div style={{ padding:'8px 14px 16px' }}>
          <div style={{ ...TYPE.micro, fontFamily:FONT, color:T.fgFaint,
            letterSpacing:0.5, padding:'8px 4px 4px' }}>RUNNING STATS</div>
          <div style={{ display:'flex', gap:8 }}>
            {[
              { label:'Streak',    val:'3d', color:T.teal },
              { label:'30-day',    val:'78%', color:T.fg },
              { label:'YTD hits',  val:'94', color:T.fg },
              { label:'Paused',    val:'2d', color:T.fgSubtle },
            ].map(s => (
              <div key={s.label} style={{ flex:1, background:T.surface,
                border:`1px solid ${T.border}`, borderRadius:R.md,
                padding:'10px 8px', textAlign:'center' }}>
                <div style={{ ...TYPE.monoBig, fontFamily:MONO,
                  color:s.color, fontSize:18 }}>{s.val}</div>
                <div style={{ ...TYPE.micro, fontFamily:FONT, color:T.fgFaint,
                  fontSize:9, letterSpacing:0.4, marginTop:2 }}>{s.label.toUpperCase()}</div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

// ─── Architecture / reasoning map ─────────────────────────────────
function CalendarArchMap({ T }) {
  return (
    <div style={{ background:T.bg, color:T.fg, height:'100%', overflow:'auto',
      padding:32, fontFamily:FONT, boxSizing:'border-box' }}>
      <div style={{ ...TYPE.title, fontFamily:FONT, fontSize:26 }}>
        Calendar · drawer module · two surfaces
      </div>
      <div style={{ ...TYPE.caption, fontFamily:FONT, color:T.fgSubtle,
        marginTop:4, maxWidth:780, lineHeight:1.5 }}>
        Calendar lives as a top-level entry in the drawer. Two surfaces share the same vocabulary —
        a <strong style={{ color:T.fg }}>global calendar</strong> (cross-item, "what's happening?") and a
        <strong style={{ color:T.fg }}> per-item history calendar</strong> (single item, 4-state) reached
        from the History tile on Item Detail. Same cells, same hues, scope is the only difference.
      </div>

      <div style={{ ...TYPE.micro, fontFamily:FONT, color:T.fgSubtle,
        letterSpacing:0.6, margin:'26px 0 10px' }}>GLOBAL CALENDAR · WHAT IT SHOWS</div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:12 }}>
        <ArchCard T={T} hue={T.teal} title="Range tabs · Day · 3-Day · Week · Month"
          rows={[
            'Month default — best at-a-glance pattern',
            'Week — date-list, dense agenda',
            '3-Day — three columns side-by-side',
            'Day — hour timeline w/ "now" line',
            'State persists across screens',
          ]} />
        <ArchCard T={T} hue={T.plum} title="Cell density · compact ↔ expanded"
          rows={[
            'Compact = dots (1 per behavior hue on the day)',
            'Expanded = thin chip bars w/ item name',
            '+N overflow when day is dense',
            'Today = teal outline ring',
            'Past months subtly dimmed',
          ]} />
        <ArchCard T={T} hue={T.amber} title="Filters · who + behaviors"
          rows={[
            'Avatar row for people (multi-select)',
            'Behavior hue chips (Routine, Scheduled, …)',
            'Saved as a "view" via ⋯ → Save view',
            'Empty state when filter wipes everything',
            'Overdue corner dot survives all filters',
          ]} />
      </div>

      <div style={{ ...TYPE.micro, fontFamily:FONT, color:T.fgSubtle,
        letterSpacing:0.6, margin:'26px 0 10px' }}>INTERACTIONS</div>
      <div style={{ display:'grid', gridTemplateColumns:'1fr 1fr 1fr', gap:12 }}>
        <ArchCard T={T} hue={T.teal} title="Tap a day → detail sheet"
          rows={[
            'Bottom-sheet, preserves grid context',
            'Sections: Logged / Scheduled / Missed',
            'Each row taps into Item Detail',
            'Missed rows carry a Backfill CTA',
            'Past day sheet has "+ Log here" prompt',
          ]} />
        <ArchCard T={T} hue={T.amber} title="Tap-and-hold past day → backfill"
          rows={[
            'Held cell ringed in teal',
            'Item picker sheet pre-fills the date',
            'Form opens with per-event capture fields',
            '"Backfilled" marker on the log (derived)',
            'Streaks &amp; stats still credit it',
          ]} />
        <ArchCard T={T} hue={T.plum} title="Edit a recurring occurrence → Apply-to"
          rows={[
            'Surfaces on Save of a recurring edit',
            'Three buttons: just this · from now · all',
            'Default = the safest middle option',
            'Plain-language copy, dates spelled out',
            'Backend handles the actual split',
          ]} />
      </div>

      <div style={{ ...TYPE.micro, fontFamily:FONT, color:T.fgSubtle,
        letterSpacing:0.6, margin:'26px 0 10px' }}>PER-ITEM CALENDAR · 4-STATE</div>
      <div style={{ background:T.surface, padding:14, borderRadius:R.md,
        border:`1px solid ${T.border}`, ...TYPE.caption, fontFamily:FONT,
        color:T.fgMuted, fontSize:13, lineHeight:1.7 }}>
        Reached from <strong style={{ color:T.fg }}>Item Detail → History tile → "See full calendar"</strong>.
        Each cell resolves to one of <strong style={{ color:T.fg }}>hit · miss · paused · non-day</strong>
        per dec-0011. Excused = paused. Same outline-ring "today" and dimmed-past treatment as the global
        calendar so the visual vocabulary doesn't fork.
      </div>
    </div>
  );
}

function ArchCard({ T, hue, title, rows }) {
  return (
    <div style={{ background:T.surface, borderRadius:R.md,
      border:`1px solid ${T.border}`, padding:14, position:'relative' }}>
      <div style={{ position:'absolute', top:0, bottom:0, left:0,
        width:3, background:hue, borderTopLeftRadius:R.md, borderBottomLeftRadius:R.md }} />
      <div style={{ ...TYPE.body, fontFamily:FONT, color:T.fg,
        fontSize:14, marginLeft:8, marginBottom:8, fontWeight:600 }}>{title}</div>
      <div style={{ marginLeft:8, display:'grid', gap:5 }}>
        {rows.map((r, i) => (
          <div key={i} style={{ ...TYPE.caption, fontFamily:FONT, color:T.fgMuted,
            fontSize:12.5, paddingTop:5, borderTop:`1px solid ${T.divider}`,
            lineHeight:1.4 }} dangerouslySetInnerHTML={{ __html: '· ' + r }} />
        ))}
      </div>
    </div>
  );
}

Object.assign(window, {
  CalendarMonthScreen, CalendarWeekScreen, CalendarThreeDayScreen, CalendarDayScreen, CalendarAgendaScreen,
  PerItemCalendarScreen, DrawerWithCalendar,
  DayDetailSheet, BackfillPicker, BackfillForm, ApplyToPicker,
  CalendarArchMap,
  AgendaView,
  CAL_EVENTS, TODAY, MONTH_NAMES,
});
