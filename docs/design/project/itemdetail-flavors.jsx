// Item Detail · flavor compositions
//
// Each flavor is a layout that picks which modules to stack and in
// what order. The modules themselves are reusable; the flavor is just
// the recipe.
//
// Default tile orders lean "most-action-relevant first":
//   • Scheduled / Routine  → Next Up first
//   • Date-bounded         → Course Progress first
//   • Tracker              → Completion stats first (if detailed-track)
//   • List                 → Member list first (after filter bar)
//   • Note                 → Notes body first

// ─── Shell wrapping every flavor ─────────────────────────────

function DetailShell({ T, children }) {
  return (
    <AppShell T={T} fab={false} tabs={false}>
      <div style={{ padding: '8px 8px', display: 'flex', alignItems: 'center', gap: 4,
        borderBottom: `1px solid ${T.border}`, background: T.surface }}>
        <HeaderIcon T={T} glyph="‹" />
        <div style={{ flex: 1 }} />
        <HeaderIcon T={T} glyph="◉" />
        <HeaderIcon T={T} glyph="⋯" />
      </div>
      <div style={{ overflow: 'auto', height: 'calc(100% - 49px)',
        paddingBottom: 16 }}>
        {children}
      </div>
    </AppShell>
  );
}

// ─── Flavor 1: List · Medications ─────────────────────

function ListFlavor({ T, editing }) {
  const members = ['i2', 'i3'].map(findItem);
  return (
    <DetailShell T={T}>
      <IdentityZone T={T} editing={editing} item={{
        name: 'Medications',
        sub: 'Rx and supplements',
        hue: 'indigo',
        behaviors: ['list'],
        labels: [{ name: 'Health', color: 'crimson' }],
        lists: ['Everyday'],
      }} />
      <FilterSortBar T={T} count={members.length} sort="Behavior" />
      <div style={{ paddingTop: 12 }}>
        <MemberListTile T={T} members={members} editing={editing} />
      </div>
    </DetailShell>
  );
}

// ─── Flavor 2: List with Lifetime Aggregate · Ear Infections ─

function ListWithAggregateFlavor({ T, editing }) {
  const earCourses = [
    { id: 'ec1', name: 'May 2026 · Amoxicillin', behaviors: ['recurring_habit', 'alertable'], goal: { target: 20, period: 'course' }, count: 12, status: 'on-track', lastH: 9 },
    { id: 'ec2', name: 'Jan 2026 · Azithromycin', behaviors: ['recurring_habit'], lastDays: 105, status: 'done' },
    { id: 'ec3', name: 'Sep 2025 · Augmentin',    behaviors: ['recurring_habit'], lastDays: 245, status: 'done' },
  ];
  return (
    <DetailShell T={T}>
      <IdentityZone T={T} editing={editing} item={{
        name: 'Ear infections',
        sub: 'Lifetime tracking · per-course rollup',
        hue: 'indigo',
        behaviors: ['list'],
        labels: [{ name: 'Health', color: 'crimson' }, { name: 'Chronic', color: 'stone' }],
      }} />
      <div style={{ paddingTop: 12 }}>
        <LifetimeAggregateTile T={T} editing={editing} />
        <FilterSortBar T={T} count={earCourses.length} sort="Date" />
        <MemberListTile T={T} members={earCourses} editing={editing} />
      </div>
    </DetailShell>
  );
}

// ─── Flavor 3: Note + Attachments ─────────────────────

function NoteFlavor({ T, editing }) {
  return (
    <DetailShell T={T}>
      <IdentityZone T={T} editing={editing} item={{
        name: 'Doctor visit · May 8',
        sub: 'Annual physical, Dr. Patel',
        hue: 'slate',
        behaviors: [],
        labels: [{ name: 'Health', color: 'crimson' }, { name: 'Notes', color: 'sky' }],
      }} />
      <div style={{ paddingTop: 12 }}>
        <NotesTile T={T} editing={editing} body={
`BP 118/76. Lab work ordered — fasting CMP, lipid, A1C.

Switched from generic ibuprofen to a brand version — see if joint pain settles. Two weeks, then check in.

Dermatology referral for the spot on my forearm.

Next visit: 6 months.`
        } />
        <AttachmentsTile T={T} editing={editing} attachments={MOCK_ATTACHMENTS} />
        <PeopleTile T={T} editing={editing} role="Tagged" people={[
          { idx: 0, name: 'Dr Patel' },
          { idx: 4, name: 'Self' },
        ]} />
      </div>
    </DetailShell>
  );
}

// ─── Flavor 4: Single calendar event ──────────────────

function SingleEventFlavor({ T, editing }) {
  return (
    <DetailShell T={T}>
      <IdentityZone T={T} editing={editing} item={{
        name: 'Dentist · cleaning',
        sub: 'Twice-yearly · 30 min',
        hue: 'plum',
        behaviors: ['scheduled'],
        labels: [{ name: 'Health', color: 'crimson' }],
      }} />
      <div style={{ paddingTop: 12 }}>
        <NextUpTile T={T} hue="plum"
          when="Tue May 19 · 09:30"
          countdown="5 days"
          secondary="Reminder · 1 day before · 1 hour before" />
        <PeopleTile T={T} editing={editing} role="Attendees" people={[
          { idx: 0, name: 'Self' },
        ]} />
        <NotesTile T={T} editing={editing} body={
`Bring previous x-rays.
Park on Elm — garage is faster than the lot.`
        } />
      </div>
    </DetailShell>
  );
}

// ─── Flavor 5: Recurring Routine + Detailed-track card ─

function RoutineFlavor({ T, editing }) {
  return (
    <DetailShell T={T}>
      <IdentityZone T={T} editing={editing} item={{
        name: 'Take out trash',
        sub: 'Thursday mornings · Aiden',
        hue: 'plum',
        behaviors: ['scheduled', 'recurring_habit'],
        detailedTrack: true,
        labels: [{ name: 'Chore', color: 'moss' }, { name: 'Family', color: 'rose' }],
        lists: ['Chores · Aiden'],
      }} />
      <div style={{ paddingTop: 12 }}>
        <NextUpTile T={T} hue="plum"
          when="Thursday · 07:00"
          countdown="2 days"
          secondary="Allow early completion · Wed evening counts" />
        <JumpToDateTile T={T} hue="plum" editing={editing} />
        <CompletionStatsTile T={T} hue="moss" streak={4} completion={86} editing={editing} />
        <HistoryStripTile T={T} hue="moss" editing={editing} />
        <PeopleTile T={T} editing={editing} role="Assigned" people={[
          { idx: 0, name: 'Aiden' },
        ]} />
      </div>
    </DetailShell>
  );
}

// ─── Flavor 6: Tracker (Migraine) ─────────────────────

function TrackerFlavor({ T, editing, detailedTrack = true }) {
  return (
    <DetailShell T={T}>
      <IdentityZone T={T} editing={editing} item={{
        name: 'Migraine',
        sub: '4 log fields · severity, triggers, rescue med, aura',
        hue: 'teal',
        behaviors: ['recurring_habit', 'countable'],
        detailedTrack,
        labels: [{ name: 'Health', color: 'crimson' }, { name: 'Critical', color: 'crimson' }],
      }} />
      <div style={{ paddingTop: 12 }}>
        {detailedTrack && <CompletionStatsTile T={T} hue="teal" streak={11} completion={92} editing={editing} />}
        <PastLogsTile T={T} logs={MIGRAINE_LOGS} total={47} withFields editing={editing} />
        <FieldSummaryTile T={T} editing={editing} fields={[
          { name: 'Severity',  detail: '47 logs · range 3–9',      value: '6.2' },
          { name: 'Triggers',  detail: 'most common: Wine',         value: '18×' },
          { name: 'Rescue med',detail: 'Sumatriptan when severe',   value: '12×' },
          { name: 'Aura',      detail: 'present 9 / 47 logs',       value: '19%' },
        ]} />
      </div>
    </DetailShell>
  );
}

// ─── Flavor 7: Multi-behavior (Amoxicillin) ──────────

function MultiBehaviorFlavor({ T, editing }) {
  return (
    <DetailShell T={T}>
      <IdentityZone T={T} editing={editing} item={{
        name: 'Amoxicillin',
        sub: '500mg twice daily · for sinus infection',
        hue: 'amber',
        behaviors: ['recurring_habit', 'alertable'],
        labels: [{ name: 'Health', color: 'crimson' }, { name: 'Critical', color: 'crimson' }],
        lists: ['Medications', 'Everyday'],
      }} />
      <div style={{ paddingTop: 12 }}>
        <CourseProgressTile T={T} day={3} total={10} dosesTaken={5} dosesRequired={20} editing={editing} />
        <NextUpTile T={T} hue="amber"
          when="Today · 19:30"
          countdown="6 hours"
          secondary="Overdue alert if not logged by 22:00" />
        <PastLogsTile T={T} logs={MOCK_LOGS} total={5} editing={editing} />
        <NotesTile T={T} editing={editing} body="Take with food. Mild stomach upset day 2 — settled." />
      </div>
    </DetailShell>
  );
}

// ─── Flavor 8: Empty state (newly created) ─────────────

function EmptyDetailFlavor({ T }) {
  return (
    <DetailShell T={T}>
      <IdentityZone T={T} item={{
        name: 'Morning meditation',
        sub: '',
        hue: 'teal',
        behaviors: ['recurring_habit'],
      }} />
      <div style={{ padding: '40px 24px', textAlign: 'center' }}>
        <div style={{
          width: 64, height: 64, borderRadius: R.lg,
          background: T.surface2, color: T.fgSubtle,
          border: `1px dashed ${T.borderStrong}`,
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 26, marginBottom: 16,
        }}>◇</div>
        <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 16 }}>
          No history yet
        </div>
        <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
          marginTop: 6, maxWidth: 300, marginLeft: 'auto', marginRight: 'auto', lineHeight: 1.5 }}>
          Past logs and a history strip will appear here once you tap to
          log this for the first time. Default tiles are picked from the
          item's behaviors.
        </div>
        <div style={{ display: 'flex', gap: 8, marginTop: 18, justifyContent: 'center' }}>
          <span style={{
            padding: '8px 16px', borderRadius: R.pill,
            background: T.teal, color: '#fff',
            ...TYPE.body, fontFamily: FONT, fontWeight: 600, fontSize: 14,
          }}>Tap to log</span>
          <span style={{
            padding: '8px 16px', borderRadius: R.pill,
            background: 'transparent', color: T.fgSubtle,
            border: `1px solid ${T.borderStrong}`,
            ...TYPE.body, fontFamily: FONT, fontSize: 14,
          }}>+ Add tile</span>
        </div>
      </div>

      {/* placeholder slots */}
      <div style={{ padding: '0 14px 14px', opacity: 0.5 }}>
        <PlaceholderTile T={T} label="Past logs" />
        <PlaceholderTile T={T} label="History strip" />
      </div>
    </DetailShell>
  );
}

function PlaceholderTile({ T, label }) {
  return (
    <div style={{
      background: 'transparent', borderRadius: R.md,
      border: `1px dashed ${T.borderStrong}`,
      padding: '14px',
      marginBottom: 10,
      ...TYPE.caption, fontFamily: FONT, color: T.fgFaint,
      letterSpacing: 0.4,
    }}>{label.toUpperCase()} · WILL APPEAR HERE</div>
  );
}

Object.assign(window, {
  DetailShell,
  ListFlavor, ListWithAggregateFlavor,
  NoteFlavor, SingleEventFlavor,
  RoutineFlavor, TrackerFlavor,
  MultiBehaviorFlavor, EmptyDetailFlavor,
  PlaceholderTile,
});
