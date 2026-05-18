// Views — the system view homepage + the views ecosystem.
//
// What a "view" is:
//   pool        — which items it considers (default: ALL)
//   filters[]   — rules applied to the pool
//   groupBy     — buckets shown as section headers (or null for flat)
//   sort        — ordering inside each bucket
//   visibility  — system (uneditable) | user (editable, savable, deletable)
//
// The View Landing is intentionally a simpler frame than Module-Rail Home:
// one header, one chip-rail, one dense row list. Add filters → refine.
// Save as → drops a saved-view tile under the drawer Saved Views section.
//
// Spec source: M1 reconciliation pick ⑥ + pick ③ (5-section group-by).

const findItem = (id) => MOCK_ITEMS.find(i => i.id === id);

// ─── view config ──────────────────────────────────────────────

const VIEW_TODAY = {
  id: 'today',
  name: 'Today',
  hint: 'Overdue + due today',
  glyph: '◐',
  hue: 'amber',
  system: true,
  pinned: true,
  filters: [
    { type: 'schedule', op: 'is', value: 'today', label: 'Due today', hue: 'amber' },
    { type: 'status',   op: 'is', value: 'overdue', label: '+ Overdue', hue: 'amber' },
  ],
  groupBy: 'due_bucket',
  sortBy: 'time',
};

// ─── helpers ──────────────────────────────────────────────────

function ChipRail({ T, filters, onAdd }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6,
      padding: '8px 16px 10px',
      borderBottom: `1px solid ${T.border}`,
      overflow: 'auto', flexWrap: 'nowrap' }}>
      {filters.map((f, i) => (
        <FilterChip key={i} T={T} chip={f} />
      ))}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 4,
        padding: '4px 10px', borderRadius: R.pill,
        border: `1px dashed ${T.border}`, color: T.fgSubtle,
        ...TYPE.caption, fontFamily: FONT, fontSize: 11.5, flexShrink: 0,
      }}>+ filter</div>
    </div>
  );
}

function FilterChip({ T, chip, removable = true }) {
  const hue = T[chip.hue] || T.slate;
  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 5,
      padding: '4px 10px',
      borderRadius: R.pill,
      background: T.surface2,
      border: `1px solid ${hue}`,
      color: T.fg, fontSize: 11.5,
      ...TYPE.caption, fontFamily: FONT, flexShrink: 0,
    }}>
      <span style={{ color: hue, fontSize: 11 }}>●</span>
      <span style={{ fontWeight: 500 }}>{chip.label}</span>
      {removable && <span style={{ color: T.fgFaint, fontSize: 13, marginLeft: 2 }}>×</span>}
    </div>
  );
}

function ViewHeader({ T, view, onMenu }) {
  const hue = T[view.hue] || T.slate;
  return (
    <div style={{ padding: '16px 20px 10px',
      display: 'flex', alignItems: 'flex-start', gap: 10 }}>
      <div style={{ paddingTop: 4 }}>
        <span style={{ color: hue, fontSize: 18 }}>{view.glyph}</span>
      </div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ ...TYPE.title, fontFamily: FONT, color: T.fg,
          fontSize: 24, letterSpacing: -0.3 }}>{view.name}</div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
          <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
            fontSize: 11.5 }}>
            {view.system ? 'system view' : 'saved view'}
          </span>
          <span style={{ color: T.fgFaint }}>·</span>
          <span style={{ ...TYPE.caption, fontFamily: MONO, color: T.fgSubtle,
            fontSize: 11 }}>{view.hint}</span>
        </div>
      </div>
      <span style={{ color: T.fgSubtle, fontSize: 16, padding: 4 }}>⋯</span>
    </div>
  );
}

// ─── ① View landing · default Today preset ────────────────────

function ViewLanding({ T, view = VIEW_TODAY, extraFilters = [], emphasized }) {
  const buckets = bucketize(view, extraFilters);
  const filters = [...view.filters, ...extraFilters];
  return (
    <AppShell T={T} fab={true}>
      <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
        <ViewHeader T={T} view={view} />
        <ChipRail T={T} filters={filters} />
        <div style={{ flex: 1, overflow: 'auto', paddingBottom: 60 }}>
          {buckets.map(b => b.items.length > 0 && (
            <BucketBlock key={b.label} T={T} bucket={b}
              emphasized={emphasized === b.id} />
          ))}
          {buckets.every(b => b.items.length === 0) && (
            <EmptyState T={T} />
          )}
        </div>
      </div>
    </AppShell>
  );
}

function BucketBlock({ T, bucket, emphasized }) {
  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8,
        padding: '14px 20px 6px' }}>
        <span style={{ ...TYPE.micro, fontFamily: FONT, color: bucket.accent ? bucket.accent : T.fgSubtle,
          letterSpacing: 0.7, fontSize: 10.5, fontWeight: 600 }}>
          {bucket.label.toUpperCase()}
        </span>
        <span style={{ ...TYPE.caption, fontFamily: MONO, color: T.fgFaint,
          fontSize: 10.5 }}>{bucket.items.length}</span>
        {bucket.accent && (
          <span style={{ width: 6, height: 6, borderRadius: 3, background: bucket.accent }} />
        )}
      </div>
      <div style={{ background: T.surface, borderTop: `1px solid ${T.border}`,
        borderBottom: `1px solid ${T.border}` }}>
        {bucket.items.map(i => <Row key={i.id} T={T} item={i} />)}
      </div>
    </div>
  );
}

function EmptyState({ T }) {
  return (
    <div style={{ padding: '40px 24px', textAlign: 'center' }}>
      <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fgSubtle, fontSize: 14 }}>
        Nothing matches.
      </div>
      <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgFaint,
        fontSize: 12, marginTop: 6, lineHeight: 1.5, maxWidth: 240, margin: '6px auto 0' }}>
        Loosen a filter, or add an item that fits this view to seed it.
      </div>
    </div>
  );
}

function bucketize(view, extras) {
  // For the Today preset we hand-curate buckets. A real impl would derive
  // these from item.dueDate + status.
  const inList = (ids) => ids.map(findItem).filter(Boolean);
  let buckets = [
    { id: 'overdue',  label: 'Overdue',   accent: '#b8731a', items: inList(['i2','i7']) },
    { id: 'today',    label: 'Today',     items: inList(['i1','i12']) },
    { id: 'thisweek', label: 'This week', items: inList(['i10','i6']) },
    { id: 'nodate',   label: 'No date',   items: inList(['i9','i11']) },
    { id: 'done',     label: 'Done',      items: inList(['i3']) },
  ];

  // Preset-driven narrowing for tweakable artboard
  if (view && view.id === 'habits') {
    buckets = buckets.map(b => ({ ...b, items: b.items.filter(i =>
      i.behaviors.includes('recurring_habit')) }));
  } else if (view && view.id === 'errands') {
    buckets = [
      { id: 'overdue',  label: 'Overdue',   accent: '#b8731a', items: inList(['i7']) },
      { id: 'thisweek', label: 'This week', items: inList(['i10']) },
      { id: 'nodate',   label: 'No date',   items: inList(['i11']) },
    ];
  }

  // Apply extra filters (mock): if a "list" filter is added, narrow to those items.
  const listFilter = extras.find(f => f.type === 'list');
  if (listFilter) {
    buckets = buckets.map(b => ({ ...b, items: b.items.filter(i =>
      ['i2','i3'].includes(i.id)) }));
  }
  return buckets;
}

// ─── ② Add-filter sheet ───────────────────────────────────────

function AddFilterSheet({ T }) {
  const types = [
    { glyph: '↻', name: 'Behavior',  hint: 'Habit · Alert · List · Scheduled · Checklist · Count',  hue: 'teal' },
    { glyph: '☰', name: 'List',      hint: 'Medications · Everyday · Trip packing',                hue: 'indigo' },
    { glyph: '#', name: 'Label',     hint: '— none yet — add labels in Settings',                  hue: 'slate', faint: true },
    { glyph: '◎', name: 'Person',    hint: 'Jamie · Partner',                                      hue: 'plum' },
    { glyph: '◷', name: 'Schedule',  hint: 'Due today · This week · No date · Overdue',            hue: 'amber' },
    { glyph: '✓', name: 'Status',    hint: 'Open · Done today · Snoozed',                          hue: 'olive' },
  ];
  return (
    <div style={{ height: '100%', background: T.bg, position: 'relative',
      display: 'flex', flexDirection: 'column' }}>
      {/* dimmed page underneath */}
      <div style={{ flex: 1, opacity: 0.35, pointerEvents: 'none' }}>
        <ViewLanding T={T} />
      </div>
      {/* sheet */}
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0,
        background: T.surface, borderTopLeftRadius: R.lg, borderTopRightRadius: R.lg,
        boxShadow: SHADOW.lg, paddingBottom: 14 }}>
        <div style={{ width: 36, height: 4, borderRadius: 2, background: T.divider,
          margin: '10px auto 6px' }} />
        <div style={{ padding: '8px 20px 4px',
          display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <div style={{ ...TYPE.title, fontFamily: FONT, fontSize: 17, color: T.fg }}>Add filter</div>
          <span style={{ flex: 1 }} />
          <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12 }}>Cancel</span>
        </div>
        <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
          padding: '0 20px 10px', fontSize: 11.5 }}>
          Filters stack with AND. Combine within a type with OR.
        </div>
        <div>
          {types.map(t => (
            <div key={t.name} style={{
              display: 'flex', alignItems: 'center', gap: 14,
              padding: '12px 20px', borderTop: `1px solid ${T.divider}`,
              opacity: t.faint ? 0.55 : 1,
            }}>
              <span style={{ width: 22, color: T[t.hue], fontSize: 15, textAlign: 'center' }}>{t.glyph}</span>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14 }}>{t.name}</div>
                <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgFaint,
                  fontSize: 11.5, marginTop: 1 }}>{t.hint}</div>
              </div>
              <span style={{ color: T.fgFaint, fontSize: 16 }}>›</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

// ─── ③ Save-view sheet ────────────────────────────────────────

function SaveViewSheet({ T }) {
  const glyphs = ['◐','↻','☰','!','◷','#','◎','★'];
  const hues   = ['teal','indigo','amber','plum','olive','slate'];
  return (
    <div style={{ height: '100%', background: T.bg, position: 'relative',
      display: 'flex', flexDirection: 'column' }}>
      <div style={{ flex: 1, opacity: 0.35, pointerEvents: 'none' }}>
        <ViewLanding T={T} extraFilters={[
          { type: 'list', op: 'in', value: 'meds', label: 'List: Medications', hue: 'indigo' }
        ]} />
      </div>
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0,
        background: T.surface, borderTopLeftRadius: R.lg, borderTopRightRadius: R.lg,
        boxShadow: SHADOW.lg, paddingBottom: 16 }}>
        <div style={{ width: 36, height: 4, borderRadius: 2, background: T.divider,
          margin: '10px auto 6px' }} />
        <div style={{ padding: '8px 20px 4px',
          display: 'flex', alignItems: 'baseline', gap: 8 }}>
          <div style={{ ...TYPE.title, fontFamily: FONT, fontSize: 17, color: T.fg }}>Save view</div>
          <span style={{ flex: 1 }} />
          <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.teal,
            fontSize: 12.5, fontWeight: 600 }}>Save</span>
        </div>

        {/* name */}
        <div style={{ padding: '10px 20px 12px', borderTop: `1px solid ${T.divider}` }}>
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
            letterSpacing: 0.6, fontSize: 10 }}>NAME</div>
          <input style={{
            marginTop: 6, width: '100%', border: 'none', outline: 'none',
            background: 'transparent', ...TYPE.body, fontFamily: FONT, fontSize: 16,
            color: T.fg, padding: 0,
          }} defaultValue="Meds — today" />
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgFaint,
            fontSize: 11, marginTop: 4 }}>
            Will appear under Saved Views in the drawer.
          </div>
        </div>

        {/* glyph */}
        <div style={{ padding: '10px 20px 12px', borderTop: `1px solid ${T.divider}` }}>
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
            letterSpacing: 0.6, fontSize: 10, marginBottom: 8 }}>GLYPH</div>
          <div style={{ display: 'flex', gap: 6 }}>
            {glyphs.map((g, i) => (
              <div key={g} style={{
                width: 32, height: 32, borderRadius: R.md,
                border: `1px solid ${i === 0 ? T.teal : T.border}`,
                background: i === 0 ? T.surface2 : 'transparent',
                color: T.fg, fontSize: 15,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
              }}>{g}</div>
            ))}
          </div>
        </div>

        {/* hue */}
        <div style={{ padding: '10px 20px 12px', borderTop: `1px solid ${T.divider}` }}>
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
            letterSpacing: 0.6, fontSize: 10, marginBottom: 8 }}>HUE</div>
          <div style={{ display: 'flex', gap: 8 }}>
            {hues.map((h, i) => (
              <div key={h} style={{
                width: 28, height: 28, borderRadius: 14,
                background: T[h],
                border: `2px solid ${i === 0 ? T.fg : 'transparent'}`,
                boxShadow: i === 0 ? `0 0 0 2px ${T.surface}` : 'none',
              }} />
            ))}
          </div>
        </div>

        {/* toggles */}
        <div style={{ borderTop: `1px solid ${T.divider}` }}>
          <ToggleRow T={T} label="Pin to drawer"  hint="Top of Saved Views" on />
          <ToggleRow T={T} label="Show on Today"  hint="As a widget tile" />
        </div>
      </div>
    </div>
  );
}

function ToggleRow({ T, label, hint, on }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12,
      padding: '12px 20px', borderTop: `1px solid ${T.divider}` }}>
      <div style={{ flex: 1 }}>
        <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14 }}>{label}</div>
        <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgFaint,
          fontSize: 11.5, marginTop: 1 }}>{hint}</div>
      </div>
      <div style={{
        width: 38, height: 22, borderRadius: 11,
        background: on ? T.teal : T.divider,
        position: 'relative',
      }}>
        <div style={{
          position: 'absolute', top: 2, left: on ? 18 : 2,
          width: 18, height: 18, borderRadius: 9, background: T.surface,
          boxShadow: SHADOW.sm,
        }} />
      </div>
    </div>
  );
}

// ─── ④ Saved Views index ──────────────────────────────────────

function SavedViewsIndex({ T }) {
  const system = [
    { glyph: '◐', name: 'Today',         hint: 'Overdue + due today',     hue: 'amber',  pinned: true, items: 8 },
    { glyph: '☰', name: 'All items',     hint: '23 items',                hue: 'slate',  pinned: true, items: 23 },
    { glyph: '↻', name: 'Habits',        hint: 'behavior: habit',         hue: 'teal',   pinned: true, items: 4 },
    { glyph: '!', name: 'Overdue',       hint: 'status: overdue',         hue: 'amber',  pinned: false, items: 2 },
    { glyph: '☰', name: 'Medications',   hint: 'list: Medications',       hue: 'indigo', pinned: false, items: 4 },
  ];
  const mine = [
    { glyph: '◐', name: 'Morning routine', hint: 'habits before 10am',    hue: 'teal',   pinned: true, items: 5 },
    { glyph: '☷', name: 'Errands',         hint: 'tag:errand · open',     hue: 'indigo', pinned: false, items: 3 },
    { glyph: '★', name: 'Read & watch',    hint: 'tag:later · no date',   hue: 'plum',   pinned: false, items: 11 },
  ];
  return (
    <AppShell T={T} fab={false}>
      <div style={{ padding: '16px 20px 10px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ color: T.fgSubtle, fontSize: 16 }}>‹</span>
          <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
            fontSize: 12 }}>Drawer</span>
        </div>
        <div style={{ ...TYPE.title, fontFamily: FONT, color: T.fg,
          fontSize: 24, marginTop: 8, letterSpacing: -0.3 }}>Saved views</div>
        <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
          fontSize: 12, marginTop: 2 }}>
          Filter combos saved across all items. Tap to open · long-press to edit.
        </div>
      </div>

      <div style={{ flex: 1, overflow: 'auto', paddingBottom: 60 }}>
        <SubHead T={T} label="System views" accessory="seeded · uneditable" />
        <div style={{ background: T.surface, borderTop: `1px solid ${T.border}`,
          borderBottom: `1px solid ${T.border}` }}>
          {system.map(v => <SVRow key={v.name} T={T} v={v} system />)}
        </div>

        <SubHead T={T} label="My views" accessory="+ new" />
        <div style={{ background: T.surface, borderTop: `1px solid ${T.border}`,
          borderBottom: `1px solid ${T.border}` }}>
          {mine.map(v => <SVRow key={v.name} T={T} v={v} />)}
        </div>

        <div style={{ padding: '14px 20px', ...TYPE.caption, fontFamily: FONT,
          color: T.fgFaint, fontSize: 11.5, lineHeight: 1.5 }}>
          Pinned views surface in the drawer. Up to 5 pinned at once.
        </div>
      </div>
    </AppShell>
  );
}

function SubHead({ T, label, accessory }) {
  return (
    <div style={{ display: 'flex', alignItems: 'baseline', gap: 8,
      padding: '14px 20px 6px' }}>
      <span style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
        letterSpacing: 0.7, fontSize: 10.5, fontWeight: 600, flex: 1 }}>
        {label.toUpperCase()}
      </span>
      {accessory && (
        <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
          fontSize: 11.5 }}>{accessory}</span>
      )}
    </div>
  );
}

function SVRow({ T, v, system }) {
  const hue = T[v.hue] || T.slate;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12,
      padding: '12px 20px', borderBottom: `1px solid ${T.divider}` }}>
      <div style={{ width: 28, height: 28, borderRadius: R.sm,
        background: T.surface2, border: `1px solid ${T.border}`,
        color: hue, fontSize: 14,
        display: 'flex', alignItems: 'center', justifyContent: 'center' }}>{v.glyph}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14,
            fontWeight: 500 }}>{v.name}</span>
          {v.pinned && <span style={{ color: T.fgFaint, fontSize: 10 }}>★</span>}
          {system && (
            <span style={{ ...TYPE.micro, fontFamily: MONO, color: T.fgFaint,
              fontSize: 9.5, border: `1px solid ${T.border}`, padding: '0 4px',
              borderRadius: 3, marginLeft: 2 }}>SYSTEM</span>
          )}
        </div>
        <div style={{ ...TYPE.caption, fontFamily: MONO, color: T.fgSubtle,
          fontSize: 10.5, marginTop: 2 }}>{v.hint}</div>
      </div>
      <span style={{ ...TYPE.caption, fontFamily: MONO, color: T.fgFaint,
        fontSize: 11 }}>{v.items}</span>
      <span style={{ color: T.fgFaint, fontSize: 16 }}>›</span>
    </div>
  );
}

// ─── ⑤ View anatomy (engineer/PM reference) ───────────────────

function ViewAnatomy({ T }) {
  return (
    <AppShell T={T} fab={false} tabs={false}>
      <div style={{ padding: '16px 20px 6px' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <span style={{ color: T.fgSubtle, fontSize: 16 }}>‹</span>
          <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
            fontSize: 12 }}>Saved views</span>
        </div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginTop: 8 }}>
          <span style={{ color: T.amber, fontSize: 18 }}>◐</span>
          <div style={{ ...TYPE.title, fontFamily: FONT, color: T.fg,
            fontSize: 22, letterSpacing: -0.3 }}>Today</div>
          <span style={{ ...TYPE.micro, fontFamily: MONO, color: T.fgFaint,
            fontSize: 9.5, border: `1px solid ${T.border}`, padding: '1px 5px',
            borderRadius: 3 }}>SYSTEM</span>
        </div>
        <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
          fontSize: 12, marginTop: 4 }}>
          View anatomy · pool + filters + group-by + sort. Uneditable, introspectable.
        </div>
      </div>

      <div style={{ flex: 1, overflow: 'auto', padding: '8px 20px 40px' }}>
        <AnatomyBlock T={T} label="POOL" body="all items" hint="every behavior · every list · every assignee" />
        <AnatomyBlock T={T} label="FILTERS"
          body={
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 6 }}>
              <RuleRow T={T} op="OR · any of these matches" rules={[
                { hue: 'amber',  text: 'status = overdue' },
                { hue: 'amber',  text: 'schedule.due = today' },
                { hue: 'amber',  text: 'alarm.fires_within = 24h' },
              ]} />
            </div>
          } />
        <AnatomyBlock T={T} label="GROUP BY" body="due_bucket"
          hint="Overdue · Today · This week · No date · Done" />
        <AnatomyBlock T={T} label="SORT" body="time ASC, then priority DESC"
          hint="Inside each bucket. Done bucket sorts by completion time." />
        <AnatomyBlock T={T} label="VISIBILITY"
          body="pinned · system · uneditable" hint="Always present in drawer · cannot be deleted" />

        <div style={{ marginTop: 14, padding: '12px 14px',
          borderRadius: R.md, background: T.surface2,
          border: `1px dashed ${T.border}` }}>
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
            letterSpacing: 0.6, fontSize: 10 }}>WHY THIS SHAPE</div>
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
            fontSize: 12, marginTop: 6, lineHeight: 1.55 }}>
            A view is a saved query. The pool is the universe, filters narrow it,
            group-by organises what survives, sort orders within. User-built views
            use the same four levers and become tappable rows in the drawer.
          </div>
        </div>
      </div>
    </AppShell>
  );
}

function AnatomyBlock({ T, label, body, hint }) {
  return (
    <div style={{ marginTop: 14 }}>
      <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
        letterSpacing: 0.7, fontSize: 10 }}>{label}</div>
      <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg,
        fontSize: 14, marginTop: 4 }}>
        {body}
      </div>
      {hint && (
        <div style={{ ...TYPE.caption, fontFamily: MONO, color: T.fgFaint,
          fontSize: 11, marginTop: 3 }}>{hint}</div>
      )}
    </div>
  );
}

function RuleRow({ T, op, rules }) {
  return (
    <div style={{ borderLeft: `2px solid ${T.amber}`, paddingLeft: 10 }}>
      <div style={{ ...TYPE.micro, fontFamily: MONO, color: T.fgFaint,
        fontSize: 10, letterSpacing: 0.4 }}>{op}</div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 3, marginTop: 4 }}>
        {rules.map((r, i) => (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ color: T[r.hue] || T.slate, fontSize: 10 }}>●</span>
            <span style={{ ...TYPE.caption, fontFamily: MONO, color: T.fg,
              fontSize: 11.5 }}>{r.text}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

// ─── ⑥ Architecture artboard ──────────────────────────────────

function ViewsArchMap({ T }) {
  return (
    <div style={{ background: T.bg, color: T.fg, height: '100%', overflow: 'auto',
      padding: '24px 30px', fontFamily: FONT }}>
      <div style={{ ...TYPE.title, fontFamily: FONT, fontSize: 22, color: T.fg }}>
        Views · architecture
      </div>
      <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
        maxWidth: 700, marginTop: 6, lineHeight: 1.5 }}>
        A View is a saved query over the item pool. The View Landing is the
        simplest possible frame — one header, one chip rail, one dense row list.
        Compose filters in-place, save the combo as a named view, and it lands
        under drawer › Saved Views with its own row, glyph and hue.
      </div>

      <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
        letterSpacing: 0.6, margin: '24px 0 10px' }}>FOUR LEVERS · EVERY VIEW</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12 }}>
        <ArchCardV T={T} hue={T.slate}  title="① Pool"      rows={['Always the universe of items', 'Cannot be narrowed by behavior alone — that\'s a filter']} />
        <ArchCardV T={T} hue={T.amber}  title="② Filters[]" rows={['AND across types', 'OR within a type', 'Filter types: behavior · list · label · person · schedule · status']} />
        <ArchCardV T={T} hue={T.teal}   title="③ Group by"  rows={['Optional. Sections become labelled buckets.', 'Today preset → due_bucket (5 sections)', 'Habits view → frequency tier']} />
        <ArchCardV T={T} hue={T.indigo} title="④ Sort"      rows={['Default: time ASC, priority DESC', 'Per-bucket overrides allowed', 'Done bucket sorts by completion time']} />
      </div>

      <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
        letterSpacing: 0.6, margin: '24px 0 10px' }}>VIEW VISIBILITY</div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
        <ArchCardV T={T} hue={T.olive} title="System views"
          rows={['Seeded for every user · uneditable',
            'Anatomy is introspectable but read-only',
            'Today · All items · Habits · Medications · Overdue',
            'Can be pinned/unpinned from drawer; never deleted']} />
        <ArchCardV T={T} hue={T.plum} title="User views"
          rows={['Created via Save View sheet from any filter combo',
            'Editable: name, glyph, hue, filters, group-by, sort',
            'Pin toggle (top of drawer) · Show on Today toggle (widget tile)',
            'Deletable']} />
      </div>

      <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
        letterSpacing: 0.6, margin: '24px 0 10px' }}>VIEW LANDING · FRAME</div>
      <div style={{ background: T.surface, border: `1px solid ${T.border}`,
        borderRadius: R.md, padding: 14 }}>
        <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
          fontSize: 12, lineHeight: 1.5, maxWidth: 740 }}>
          The landing is intentionally the <em>simpler sibling</em> of the module-rail Home.
          Same dense row vocabulary as Today, Lists, Inbox. The chip rail is the
          only place filters live — no nested menus. Tap a chip → edit / remove.
          Tap “+ filter” → bottom sheet of filter types. ⋯ → Save view · Edit ·
          Group by · Sort · Delete (user views) or Reset (system).
        </div>
      </div>
    </div>
  );
}

function ArchCardV({ T, hue, title, rows }) {
  return (
    <div style={{ background: T.surface, borderRadius: R.md,
      borderLeft: `3px solid ${hue}`, padding: '12px 14px' }}>
      <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg,
        fontWeight: 600, fontSize: 14 }}>{title}</div>
      {rows.map((r, i) => (
        <div key={i} style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
          fontSize: 12, marginTop: 4, lineHeight: 1.4 }}>· {r}</div>
      ))}
    </div>
  );
}

Object.assign(window, {
  VIEW_TODAY,
  ViewLanding, AddFilterSheet, SaveViewSheet, SavedViewsIndex, ViewAnatomy, ViewsArchMap,
  FilterChip, ChipRail,
});
