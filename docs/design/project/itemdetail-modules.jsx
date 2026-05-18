// Item Detail · reusable modules (tile catalog)
//
// One component per module so the same building block can show up
// across multiple flavors of Item Detail. Each module is sized to be
// content-driven (variable height) and stacks vertically inside the
// "tiles zone" of an Item Detail.
//
// Categories:
//   • Chrome — IdentityZone (header), FilterSortBar
//   • Body modules — Notes, Attachments, MemberList
//   • Stats modules — CompletionStats (detailed-track teaser),
//                     FieldSummary, LifetimeAggregate, GoalProgress
//   • Timing modules — NextUp, JumpToDate, HistoryStrip, CourseProgress,
//                      PastLogs
//   • Identity modules — People

// ─── Mock data ─────────────────────────────────────────────

const MOCK_LOGS = [
  { id: 'l1', time: '9h',  abs: '07:12',           src: 'manual', note: 'morning dose' },
  { id: 'l2', time: '21h', abs: 'Yesterday 19:30', src: 'nfc' },
  { id: 'l3', time: '1d',  abs: 'Yesterday 08:01', src: 'manual' },
  { id: 'l4', time: '1d',  abs: 'Yesterday 19:45', src: 'nfc' },
  { id: 'l5', time: '2d',  abs: 'May 3 · 08:14',   src: 'widget' },
];

const MIGRAINE_LOGS = [
  { id: 'm1', time: '3d',  abs: 'May 11 · 14:30', severity: 7, triggers: ['Wine', 'Bad sleep'],   rescue: 'Sumatriptan' },
  { id: 'm2', time: '8d',  abs: 'May 6 · 09:15',  severity: 4, triggers: ['Stress'],              rescue: '' },
  { id: 'm3', time: '14d', abs: 'Apr 30 · 22:00', severity: 9, triggers: ['Wine', 'Bright light'],rescue: 'Sumatriptan' },
  { id: 'm4', time: '21d', abs: 'Apr 23 · 18:45', severity: 5, triggers: ['Stress'],              rescue: '' },
];

const MOCK_ATTACHMENTS = [
  { id: 'a1', kind: 'image', name: 'rx-label.jpg',     hue: 'stone' },
  { id: 'a2', kind: 'image', name: 'side-effects.jpg', hue: 'amber' },
  { id: 'a3', kind: 'file',  name: 'doctor-notes.pdf', hue: 'sky'   },
  { id: 'a4', kind: 'image', name: 'rash-day3.jpg',    hue: 'crimson' },
];

// ─── Tile shell ────────────────────────────────────────────

function Tile({ T, label, accent, hint, action, children, editing }) {
  return (
    <div style={{
      background: T.surface,
      borderRadius: R.md,
      border: `1px solid ${T.border}`,
      margin: '0 14px 10px',
      position: 'relative',
      overflow: 'hidden',
    }}>
      {accent && (
        <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0,
          width: 3, background: accent }} />
      )}
      {editing && (
        <div style={{ position: 'absolute', top: 6, left: 6,
          color: T.fgFaint, fontSize: 12,
          width: 16, display: 'flex', flexDirection: 'column', gap: 2 }}>
          <div style={{ height: 1.5, background: T.fgFaint, borderRadius: 1 }} />
          <div style={{ height: 1.5, background: T.fgFaint, borderRadius: 1 }} />
          <div style={{ height: 1.5, background: T.fgFaint, borderRadius: 1 }} />
        </div>
      )}
      {editing && (
        <div style={{ position: 'absolute', top: 6, right: 8,
          width: 22, height: 22, borderRadius: 11,
          background: T.danger, color: '#fff',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 14, lineHeight: 1, fontWeight: 600,
        }}>×</div>
      )}
      {label && (
        <div style={{ padding: '12px 14px 4px',
          display: 'flex', alignItems: 'baseline', gap: 8,
          paddingLeft: editing ? 28 : 14 }}>
          <span style={{ ...TYPE.micro, fontFamily: FONT,
            color: accent || T.fgSubtle, letterSpacing: 0.6 }}>
            {label.toUpperCase()}
          </span>
          {hint && <span style={{ ...TYPE.mono, fontFamily: MONO,
            color: T.fgFaint, fontSize: 11 }}>{hint}</span>}
          <div style={{ flex: 1 }} />
          {action && <span style={{ ...TYPE.caption, fontFamily: FONT,
            color: T.teal, fontSize: 12 }}>{action}</span>}
        </div>
      )}
      <div style={{ padding: '4px 14px 14px',
        paddingLeft: editing ? 28 : 14 }}>{children}</div>
    </div>
  );
}

// ─── Identity zone ─────────────────────────────────────────

function IdentityZone({ T, item, editing, onEdit }) {
  const hue = item.hue ? T[item.hue] : T.teal;
  return (
    <div style={{ padding: '20px 20px 14px', background: T.surface,
      borderBottom: `1px solid ${T.border}`, position: 'relative' }}>
      <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width: 4, background: hue }} />

      {/* behavior chips */}
      {item.behaviors && (
        <div style={{ display: 'flex', gap: 6, marginBottom: 10, flexWrap: 'wrap' }}>
          {item.behaviors.map(b => <BehaviorChip key={b} T={T} behavior={b} />)}
          {item.detailedTrack && (
            <span style={{
              ...TYPE.micro, fontFamily: FONT, color: T.teal,
              padding: '2px 8px', borderRadius: R.pill,
              background: T.tealSoft, border: `1px solid ${T.teal + '44'}`,
              letterSpacing: 0.4,
            }}>◐ DETAILED TRACK</span>
          )}
        </div>
      )}

      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ ...TYPE.title, fontFamily: FONT, color: T.fg, fontSize: 24, lineHeight: 1.15 }}>
            {item.name}
          </div>
          {item.sub && (
            <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
              marginTop: 4, lineHeight: 1.4 }}>{item.sub}</div>
          )}
        </div>
        <span style={{ ...TYPE.caption, fontFamily: FONT,
          color: editing ? T.teal : T.fgSubtle, fontSize: 13,
          padding: '4px 10px', borderRadius: R.pill,
          border: `1px solid ${editing ? T.teal : T.borderStrong}`,
          background: editing ? T.tealSoft : 'transparent',
        }}>{editing ? '✓ Done' : 'Edit'}</span>
      </div>

      {/* labels: priority + tags + status */}
      {item.labels && (
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 12 }}>
          {item.labels.map(l => <LabelChip key={l.name} T={T} label={l} />)}
        </div>
      )}

      {/* list memberships */}
      {item.lists && item.lists.length > 0 && (
        <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
          marginTop: 12, display: 'flex', alignItems: 'center', gap: 4 }}>
          <span>in</span>
          {item.lists.map((l, i) => (
            <React.Fragment key={l}>
              <span style={{ color: T.indigo, fontWeight: 500 }}>{l}</span>
              {i < item.lists.length - 1 && <span style={{ color: T.fgFaint }}>·</span>}
            </React.Fragment>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Filter / sort bar (list flavor) ──────────────────────

function FilterSortBar({ T, count, sort = 'Recent', filters = 0 }) {
  return (
    <div style={{ padding: '10px 16px', background: T.bg,
      borderBottom: `1px solid ${T.divider}`,
      display: 'flex', alignItems: 'center', gap: 12 }}>
      <span style={{ color: T.fgSubtle, fontSize: 14 }}>⌕</span>
      <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 13, flex: 1 }}>
        {count} items
      </span>
      <span style={{
        ...TYPE.caption, fontFamily: FONT, color: T.fgMuted,
        padding: '3px 10px', borderRadius: R.pill,
        border: `1px solid ${T.border}`, background: T.surface,
        fontSize: 12, display: 'inline-flex', alignItems: 'center', gap: 4,
      }}>⇅ {sort}</span>
      <span style={{
        ...TYPE.caption, fontFamily: FONT,
        color: filters > 0 ? T.fg : T.fgMuted,
        padding: '3px 10px', borderRadius: R.pill,
        border: `1px solid ${filters > 0 ? T.borderStrong : T.border}`,
        background: T.surface, fontSize: 12,
      }}>⌽ {filters > 0 ? `${filters}` : ''}</span>
    </div>
  );
}

// ─── Member List tile ─────────────────────────────────────

function MemberListTile({ T, members, editing }) {
  return (
    <Tile T={T} label="Members" hint={`${members.length}`} editing={editing}>
      <div style={{ margin: '0 -14px -14px',
        borderTop: `1px solid ${T.divider}` }}>
        {members.map((m, i) => (
          <div key={m.id} style={{ borderBottom: i === members.length - 1 ? 'none' : `1px solid ${T.divider}` }}>
            <Row T={T} item={m} showLabels={false} />
          </div>
        ))}
      </div>
    </Tile>
  );
}

// ─── Notes body ─────────────────────────────────────────

function NotesTile({ T, body, editing }) {
  return (
    <Tile T={T} label="Notes" action="Edit" editing={editing}>
      <div style={{ ...TYPE.bodyR, fontFamily: FONT, color: T.fgMuted,
        fontSize: 14, lineHeight: 1.6, whiteSpace: 'pre-wrap', paddingTop: 4 }}>
        {body}
      </div>
    </Tile>
  );
}

// ─── Attachments grid ──────────────────────────────────

function AttachmentsTile({ T, attachments, editing }) {
  return (
    <Tile T={T} label="Attachments" hint={`${attachments.length}`} editing={editing}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 6, paddingTop: 4 }}>
        {attachments.map(a => <Thumb key={a.id} T={T} attachment={a} />)}
        <AddThumb T={T} />
      </div>
    </Tile>
  );
}

function Thumb({ T, attachment }) {
  const c = LABEL_BY_ID[attachment.hue];
  const tint = c?.hex || T.fgFaint;
  return (
    <div style={{
      aspectRatio: '1 / 1', borderRadius: R.sm,
      background: attachment.kind === 'image'
        ? `repeating-linear-gradient(135deg, ${tint}22, ${tint}22 6px, ${tint}11 6px, ${tint}11 12px)`
        : T.surface2,
      border: `1px solid ${T.border}`,
      display: 'flex', flexDirection: 'column',
      justifyContent: 'flex-end', padding: 6, position: 'relative',
    }}>
      {attachment.kind === 'file' && (
        <div style={{ position: 'absolute', top: 8, left: 8,
          ...TYPE.mono, fontFamily: MONO, color: T.fgMuted, fontSize: 10 }}>PDF</div>
      )}
      <div style={{ ...TYPE.micro, fontFamily: MONO, color: T.fgMuted,
        fontSize: 9.5, letterSpacing: 0.2, lineHeight: 1.2,
        textOverflow: 'ellipsis', overflow: 'hidden', whiteSpace: 'nowrap' }}>
        {attachment.name}
      </div>
    </div>
  );
}

function AddThumb({ T }) {
  return (
    <div style={{
      aspectRatio: '1 / 1', borderRadius: R.sm,
      background: 'transparent', border: `1px dashed ${T.borderStrong}`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      color: T.fgSubtle, fontSize: 24, lineHeight: 1, fontWeight: 300,
    }}>+</div>
  );
}

// ─── Completion stats card (reusable, detailed-track tag) ─

function CompletionStatsTile({ T, hue = 'teal', streak = 5, completion = 78, weeks = 6, editing }) {
  const accent = T[hue];
  return (
    <Tile T={T} label="Completion · 6 weeks" accent={accent}
      action="Open dashboard →" editing={editing}>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14, marginTop: 6 }}>
        <Stat T={T} accent={accent} label="STREAK"  value={streak} unit="days" big />
        <Stat T={T} accent={T.fg}   label="RATE"    value={`${completion}%`} />
        <Stat T={T} accent={T.fg}   label="THIS WK" value="6/7" />
      </div>
      {/* sparkline */}
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 2, height: 22,
        marginTop: 12, paddingTop: 6, borderTop: `1px dashed ${T.divider}` }}>
        {[0.7, 1.0, 0.9, 0.6, 0.8, 1.0, 0.95, 0.85, 0.9, 0.7, 0.95, 1.0, 0.8, 0.9, 0.95, 1.0, 0.7, 0.6, 0.85, 1.0, 0.95, 0.9, 1.0, 0.95, 1.0, 0.85, 0.9, 1.0, 0.95, 1.0].map((v, i) => (
          <div key={i} style={{
            flex: 1, height: `${v * 100}%`,
            background: v >= 0.85 ? accent : v >= 0.5 ? accent + '88' : T.borderStrong,
            borderRadius: 1,
          }} />
        ))}
      </div>
    </Tile>
  );
}

function Stat({ T, accent, label, value, unit, big }) {
  return (
    <div style={{ flex: 1 }}>
      <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
        letterSpacing: 0.5 }}>{label}</div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 3, marginTop: 2 }}>
        <span style={{ ...TYPE.monoBig, fontFamily: MONO, color: accent,
          fontSize: big ? 28 : 22, lineHeight: 1 }}>{value}</span>
        {unit && <span style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgSubtle, fontSize: 12 }}>{unit}</span>}
      </div>
    </div>
  );
}

// ─── Next Up tile ────────────────────────────────────────

function NextUpTile({ T, when, hue = 'plum', countdown, secondary, editing }) {
  return (
    <Tile T={T} label="Next" accent={T[hue]} editing={editing}>
      <div style={{ ...TYPE.monoBig, fontFamily: MONO, color: T[hue], fontSize: 26, lineHeight: 1.1, marginTop: 2 }}>
        {when}
      </div>
      {countdown && (
        <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginTop: 4 }}>
          in {countdown}
        </div>
      )}
      {secondary && (
        <div style={{ marginTop: 10, paddingTop: 10, borderTop: `1px dashed ${T.divider}`,
          display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ color: T.amber, fontSize: 14 }}>⚡</span>
          <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgMuted, fontSize: 12.5 }}>
            {secondary}
          </span>
        </div>
      )}
    </Tile>
  );
}

// ─── Jump to date (mini calendar strip) ───────────────────

function JumpToDateTile({ T, hue = 'plum', editing }) {
  const days = [
    { d: 12, lbl: 'M', occ: 1 },
    { d: 13, lbl: 'T', occ: 1 },
    { d: 14, lbl: 'W', occ: 1, today: true },
    { d: 15, lbl: 'T', occ: 1 },
    { d: 16, lbl: 'F', occ: 1 },
    { d: 17, lbl: 'S', occ: 0 },
    { d: 18, lbl: 'S', occ: 0 },
  ];
  return (
    <Tile T={T} label="This week" hint="May 12 — 18" action="Jump to…" editing={editing}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, marginTop: 6 }}>
        {days.map(d => (
          <div key={d.d} style={{
            aspectRatio: '1 / 1.15',
            background: d.today ? T[hue] : T.surface2,
            border: `1px solid ${d.today ? T[hue] : T.border}`,
            borderRadius: R.sm, padding: 4,
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center', gap: 3,
            color: d.today ? '#fff' : T.fgMuted,
          }}>
            <div style={{ ...TYPE.micro, fontFamily: FONT,
              color: d.today ? 'rgba(255,255,255,0.7)' : T.fgFaint,
              fontSize: 9, letterSpacing: 0.4 }}>{d.lbl}</div>
            <div style={{ ...TYPE.mono, fontFamily: MONO,
              color: d.today ? '#fff' : T.fg, fontSize: 13 }}>{d.d}</div>
            {d.occ > 0 && (
              <div style={{ width: 4, height: 4, borderRadius: 2,
                background: d.today ? '#fff' : T[hue] }} />
            )}
          </div>
        ))}
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between',
        marginTop: 10, color: T.fgSubtle, ...TYPE.caption, fontFamily: FONT, fontSize: 13 }}>
        <span>‹ previous</span>
        <span>next ›</span>
      </div>
    </Tile>
  );
}

// ─── Past Logs ─────────────────────────────────────────

function PastLogsTile({ T, logs = MOCK_LOGS, total = 142, withFields, editing }) {
  return (
    <Tile T={T} label="Past logs" hint={total} action="View all →" editing={editing}>
      <div style={{ marginTop: 4 }}>
        {logs.slice(0, 4).map((l, i) => (
          <div key={l.id} style={{
            padding: '8px 0',
            borderTop: i === 0 ? 'none' : `1px solid ${T.divider}`,
          }}>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
              <span style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgFaint, fontSize: 11, width: 32 }}>
                {l.time}
              </span>
              <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fgMuted, fontSize: 13, flex: 1 }}>
                {l.abs}
              </span>
              {l.src && (
                <span style={{ ...TYPE.micro, fontFamily: FONT,
                  color: l.src === 'nfc' ? T.teal : l.src === 'widget' ? T.indigo : T.fgFaint,
                  letterSpacing: 0.4 }}>{l.src.toUpperCase()}</span>
              )}
            </div>
            {withFields && l.severity != null && (
              <div style={{ display: 'flex', gap: 6, marginTop: 6, paddingLeft: 40, flexWrap: 'wrap' }}>
                <span style={{
                  ...TYPE.micro, fontFamily: MONO,
                  padding: '1px 6px', borderRadius: R.sm,
                  background: T.amberSoft, color: T.amber,
                }}>severity {l.severity}/10</span>
                {l.triggers?.map(t => (
                  <span key={t} style={{
                    ...TYPE.micro, fontFamily: FONT,
                    padding: '1px 6px', borderRadius: R.sm,
                    background: T.surface2, color: T.fgMuted, fontSize: 10.5,
                  }}>{t}</span>
                ))}
                {l.rescue && (
                  <span style={{ ...TYPE.micro, fontFamily: FONT, color: T.teal, fontSize: 10.5 }}>
                    + {l.rescue}
                  </span>
                )}
              </div>
            )}
            {l.note && (
              <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
                marginTop: 4, paddingLeft: 40, fontSize: 12 }}>{l.note}</div>
            )}
          </div>
        ))}
      </div>
    </Tile>
  );
}

// ─── History strip (heatmap variant — novel) ───────────

function HistoryStripTile({ T, hue = 'teal', editing }) {
  // 30 cells: 1=hit, 0=miss, -1=paused, null=non-day
  const cells = [
    1,1,1,1,0,1,null,
    1,1,1,1,1,1,null,
    1,0,1,1,1,null,null,
    1,1,1,null,1,1,null,
    1,1,
  ];
  const cellFor = (v) => {
    if (v === 1) return T[hue];
    if (v === 0) return T.danger + '55';
    if (v === -1) return T.fgFaint;
    return 'transparent';
  };
  const labelFor = (v) => {
    if (v === 1) return 'hit';
    if (v === 0) return 'miss';
    if (v === -1) return 'paused';
    return null;
  };
  return (
    <Tile T={T} label="Last 30 days" accent={T[hue]} hint="hits · misses · paused" editing={editing}>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, marginTop: 4 }}>
        {cells.map((v, i) => (
          <div key={i} style={{
            aspectRatio: '1 / 1',
            background: cellFor(v),
            border: v === null ? `1px dashed ${T.border}` : `1px solid ${T.border}`,
            borderRadius: R.sm,
          }} />
        ))}
      </div>
      <div style={{ display: 'flex', gap: 10, marginTop: 10,
        ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle, letterSpacing: 0.3 }}>
        <Legend T={T} color={T[hue]}>HIT</Legend>
        <Legend T={T} color={T.danger + '55'}>MISS</Legend>
        <Legend T={T} color={T.fgFaint}>PAUSED</Legend>
        <Legend T={T} dashed>NON-DAY</Legend>
      </div>
    </Tile>
  );
}

function Legend({ T, color, dashed, children }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}>
      <span style={{
        width: 10, height: 10, borderRadius: 2,
        background: color || 'transparent',
        border: dashed ? `1px dashed ${T.border}` : 'none',
      }} />
      <span>{children}</span>
    </span>
  );
}

// ─── Course Progress (arc variant — novel) ────────────

function CourseProgressTile({ T, day = 3, total = 10, dosesTaken = 5, dosesRequired = 20, editing }) {
  const pct = day / total;
  const r = 56;
  const c = 2 * Math.PI * r;
  return (
    <Tile T={T} label="Course progress" accent={T.amber} editing={editing}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 18, marginTop: 4 }}>
        <div style={{ position: 'relative', width: 130, height: 130, flexShrink: 0 }}>
          <svg width="130" height="130" viewBox="0 0 130 130">
            <circle cx="65" cy="65" r={r} fill="none"
              stroke={T.divider} strokeWidth="8" />
            <circle cx="65" cy="65" r={r} fill="none"
              stroke={T.amber} strokeWidth="8"
              strokeDasharray={`${c * pct} ${c}`}
              strokeLinecap="round"
              transform="rotate(-90 65 65)" />
          </svg>
          <div style={{ position: 'absolute', inset: 0,
            display: 'flex', flexDirection: 'column',
            alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle, letterSpacing: 0.5 }}>DAY</div>
            <div style={{ ...TYPE.monoBig, fontFamily: MONO, color: T.fg, fontSize: 32, lineHeight: 1 }}>{day}</div>
            <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12 }}>of {total}</div>
          </div>
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle, letterSpacing: 0.5 }}>DOSES TAKEN</div>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 4, marginTop: 2 }}>
            <span style={{ ...TYPE.monoBig, fontFamily: MONO, color: T.fg, fontSize: 28 }}>{dosesTaken}</span>
            <span style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgSubtle }}>/ {dosesRequired}</span>
          </div>
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginTop: 10, lineHeight: 1.4 }}>
            Ends <span style={{ color: T.fg }}>May 21</span>.<br/>
            Missing a dose pushes the end out a day.
          </div>
        </div>
      </div>
    </Tile>
  );
}

// ─── Goal Progress ─────────────────────────────────────

function GoalProgressTile({ T, value = 5, target = 8, period = 'today', hue = 'teal', editing }) {
  const pct = Math.min(100, (value / target) * 100);
  return (
    <Tile T={T} label="Goal" accent={T[hue]} editing={editing}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6, marginTop: 2 }}>
        <span style={{ ...TYPE.monoBig, fontFamily: MONO, color: T[hue], fontSize: 32, lineHeight: 1 }}>{value}</span>
        <span style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgSubtle, fontSize: 14 }}>/ {target} {period}</span>
      </div>
      <div style={{ height: 6, background: T.divider, borderRadius: 3, marginTop: 10 }}>
        <div style={{ width: `${pct}%`, height: '100%', background: T[hue], borderRadius: 3 }} />
      </div>
    </Tile>
  );
}

// ─── Field Summary ────────────────────────────────────

function FieldSummaryTile({ T, fields, editing }) {
  return (
    <Tile T={T} label="Captured fields · 30 days" editing={editing}>
      <div style={{ marginTop: 4 }}>
        {fields.map((f, i) => (
          <div key={f.name} style={{
            padding: '8px 0', display: 'flex', alignItems: 'baseline', gap: 10,
            borderTop: i === 0 ? 'none' : `1px solid ${T.divider}`,
          }}>
            <div style={{ flex: 1 }}>
              <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 13.5 }}>{f.name}</div>
              <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
                fontSize: 12, marginTop: 2 }}>{f.detail}</div>
            </div>
            <span style={{ ...TYPE.mono, fontFamily: MONO, color: T.fg, fontSize: 16, lineHeight: 1 }}>
              {f.value}
            </span>
          </div>
        ))}
      </div>
    </Tile>
  );
}

// ─── Lifetime Aggregate ───────────────────────────────

function LifetimeAggregateTile({ T, editing }) {
  return (
    <Tile T={T} label="Lifetime · all courses" accent={T.indigo} editing={editing}>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 14, marginTop: 4 }}>
        <Stat T={T} accent={T.indigo} label="COURSES" value="5" unit="YTD" big />
        <Stat T={T} accent={T.fg}     label="TOTAL"   value="12" />
        <Stat T={T} accent={T.fg}     label="LAST"    value="3mo" />
      </div>
      <div style={{ display: 'flex', alignItems: 'flex-end', gap: 3, height: 22,
        marginTop: 12, paddingTop: 6, borderTop: `1px dashed ${T.divider}` }}>
        {[0.3, 0, 0, 0.6, 0, 0.4, 0, 0, 0.7, 0, 0.5, 0.9].map((v, i) => (
          <div key={i} style={{ flex: 1, display: 'flex', alignItems: 'flex-end' }}>
            {v > 0 ? (
              <div style={{ width: '100%', height: `${v * 100}%`, background: T.indigo, borderRadius: 1 }} />
            ) : (
              <div style={{ width: '100%', height: 2, background: T.divider, borderRadius: 1 }} />
            )}
          </div>
        ))}
      </div>
      <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgFaint,
        marginTop: 6, letterSpacing: 0.4 }}>JUN 2025 — MAY 2026</div>
    </Tile>
  );
}

// ─── People tile ─────────────────────────────────────

function PeopleTile({ T, people, role = 'Attendees', editing }) {
  return (
    <Tile T={T} label={role} hint={`${people.length}`} editing={editing}>
      <div style={{ display: 'flex', gap: 14, marginTop: 4, flexWrap: 'wrap' }}>
        {people.map(p => (
          <div key={p.idx} style={{ display: 'flex', flexDirection: 'column',
            alignItems: 'center', gap: 4 }}>
            <PersonDot T={T} idx={p.idx} size={36} />
            <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgMuted, fontSize: 12 }}>
              {p.name}
            </span>
          </div>
        ))}
      </div>
    </Tile>
  );
}

// ─── Add-tile bottom sheet ──────────────────────────

function AddTileSheet({ T }) {
  const groups = [
    { label: 'Available now', items: [
      { id: 'goal',    name: 'Goal progress',       hint: 'X / target' },
      { id: 'note',    name: 'Note',                hint: 'Free text' },
      { id: 'people',  name: 'People',              hint: 'Tagged attendees' },
      { id: 'attach',  name: 'Attachments',         hint: 'Photos / files' },
    ]},
    { label: 'Requires more setup', items: [
      { id: 'log',     name: 'Past logs',           hint: 'Already showing',           added: true },
      { id: 'history', name: 'History strip',       hint: 'Already showing',           added: true },
      { id: 'course',  name: 'Course progress',     hint: 'Add date-bounded behavior', locked: true },
      { id: 'fsum',    name: 'Field summary',       hint: 'Needs per-log-fields',      locked: true },
      { id: 'lifet',   name: 'Lifetime aggregate',  hint: 'For list parents only',     locked: true },
    ]},
  ];

  return (
    <AppShell T={T} fab={false} tabs={false}>
      <div style={{ position: 'relative', height: '100%', overflow: 'hidden' }}>
        <div style={{ opacity: 0.4, pointerEvents: 'none' }}>
          <IdentityZone T={T} item={{
            name: 'Amoxicillin', hue: 'amber',
            sub: '500mg twice daily',
            behaviors: ['recurring_habit', 'alertable'],
            labels: [{ name: 'Health', color: 'crimson' }, { name: 'Critical', color: 'crimson' }],
            lists: ['Medications'],
          }} />
        </div>
        <div style={{ position: 'absolute', inset: 0, background: T.overlay }} />

        <div style={{
          position: 'absolute', left: 0, right: 0, bottom: 0,
          background: T.surface,
          borderTopLeftRadius: R.lg, borderTopRightRadius: R.lg,
          boxShadow: SHADOW.lg, maxHeight: '78%', overflow: 'auto',
        }}>
          <div style={{ display: 'flex', justifyContent: 'center', padding: '8px 0 4px' }}>
            <div style={{ width: 36, height: 4, borderRadius: 2, background: T.borderStrong }} />
          </div>
          <div style={{ padding: '4px 20px 14px' }}>
            <div style={{ ...TYPE.h2, fontFamily: FONT, color: T.fg }}>Add a tile</div>
            <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginTop: 2 }}>
              Reusable modules. Locked ones need a behavior or item type.
            </div>
          </div>

          {groups.map(g => (
            <div key={g.label}>
              <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
                letterSpacing: 0.6, padding: '6px 20px 4px' }}>
                {g.label.toUpperCase()}
              </div>
              <div style={{ background: T.surface,
                borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}` }}>
                {g.items.map((it, i) => (
                  <div key={it.id} style={{
                    padding: '12px 20px',
                    borderBottom: i === g.items.length - 1 ? 'none' : `1px solid ${T.divider}`,
                    display: 'flex', alignItems: 'center', gap: 12,
                    opacity: it.locked ? 0.55 : 1,
                  }}>
                    <div style={{ flex: 1 }}>
                      <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14 }}>{it.name}</div>
                      <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12, marginTop: 2 }}>
                        {it.hint}
                      </div>
                    </div>
                    {it.added ? (
                      <span style={{ ...TYPE.micro, fontFamily: FONT, color: T.teal, letterSpacing: 0.4 }}>ADDED</span>
                    ) : it.locked ? (
                      <span style={{ color: T.fgFaint, fontSize: 14 }}>🔒︎</span>
                    ) : (
                      <span style={{ ...TYPE.body, fontFamily: FONT, color: T.teal, fontSize: 13, fontWeight: 600 }}>+ Add</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          ))}
          <div style={{ height: 16 }} />
        </div>
      </div>
    </AppShell>
  );
}

Object.assign(window, {
  MOCK_LOGS, MIGRAINE_LOGS, MOCK_ATTACHMENTS,
  Tile, IdentityZone, FilterSortBar,
  MemberListTile, NotesTile, AttachmentsTile, Thumb, AddThumb,
  CompletionStatsTile, NextUpTile, JumpToDateTile,
  PastLogsTile, HistoryStripTile, CourseProgressTile,
  GoalProgressTile, FieldSummaryTile, LifetimeAggregateTile,
  PeopleTile, AddTileSheet, Stat, Legend,
});
