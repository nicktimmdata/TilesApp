// Build-a-Tracker · v2 · QUIETER
//
// Direction shift from v1:
//   • No reuse-scope visuals on builder rows. Scope is managed in
//     Settings → Manage fields, not surfaced inline.
//   • Single-line rows. Type marker is a tiny mono hint on the right,
//     not a chip.
//   • Add field = one-at-a-time. Small bottom-sheet picker with the
//     pre-shipped chips + "Custom field…" inline editor. No
//     multi-row fullscreen list.
//   • Simple / Advanced toggle. Simple hides required / default /
//     per-type extras behind a disclosure.

// ─── Atoms ───────────────────────────────────────────────────

// Tiny mono right-aligned hint. No chip, no border.
function TypeHint({ T, type, color }) {
  const meta = FIELD_TYPES[type];
  if (!meta) return null;
  return (
    <span style={{
      ...TYPE.mono, fontFamily: MONO,
      color: color || T.fgFaint, fontSize: 12,
      letterSpacing: 0.2,
    }}>{meta.short}</span>
  );
}

// Subtle required marker — only shown in Advanced mode.
function ReqMark({ T }) {
  return <span style={{ color: T.amber, fontFamily: MONO, fontSize: 14, marginLeft: 2 }}>*</span>;
}

// Single-line, calmer row.
function FieldRowSimple({ T, field, advanced, reordering, last }) {
  return (
    <div style={{
      background: T.surface,
      display: 'flex', alignItems: 'center', gap: 12,
      padding: '14px 20px',
      borderBottom: last ? 'none' : `1px solid ${T.divider}`,
      minHeight: 48,
    }}>
      {reordering && (
        <div style={{ width: 16, color: T.fgFaint, fontSize: 16,
          display: 'flex', flexDirection: 'column', gap: 3 }}>
          <div style={{ height: 1.5, background: T.fgFaint, borderRadius: 1 }} />
          <div style={{ height: 1.5, background: T.fgFaint, borderRadius: 1 }} />
          <div style={{ height: 1.5, background: T.fgFaint, borderRadius: 1 }} />
        </div>
      )}
      <div style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'baseline', gap: 4 }}>
        <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fg }}>{field.name}</span>
        {advanced && field.required && <ReqMark T={T} />}
      </div>
      <TypeHint T={T} type={field.type} />
      {reordering ? (
        <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.danger, fontSize: 13 }}>Remove</span>
      ) : (
        <Glyph T={T} color={T.fgFaint} size={16}>›</Glyph>
      )}
    </div>
  );
}

// "+ Add field" row that opens the small picker
function AddFieldRow({ T, last, label = 'Add field' }) {
  return (
    <div style={{
      background: T.surface,
      display: 'flex', alignItems: 'center', gap: 12,
      padding: '14px 20px',
      borderBottom: last ? 'none' : `1px solid ${T.divider}`,
      color: T.fgSubtle, minHeight: 48,
    }}>
      <span style={{
        ...TYPE.body, fontFamily: FONT, color: T.fgSubtle,
        width: 16, textAlign: 'left',
      }}>+</span>
      <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fgSubtle, flex: 1 }}>{label}</span>
    </div>
  );
}

// Calmer empty state — less visual weight.
function EmptyStateSimple({ T }) {
  return (
    <div style={{ padding: '32px 24px 12px', textAlign: 'center' }}>
      <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 16 }}>
        No fields yet
      </div>
      <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
        marginTop: 4, maxWidth: 280, marginLeft: 'auto', marginRight: 'auto', lineHeight: 1.5 }}>
        Without fields, a tap just records the time. Add fields to
        capture severity, mood, triggers, anything.
      </div>
    </div>
  );
}

// Quiet header — no reorder pill unless 2+ fields and explicitly active.
function BuilderHeaderSimple({ T, itemName, count, advanced, onToggleAdvanced, reordering }) {
  return (
    <div style={{ padding: '14px 20px 12px', background: T.surface,
      borderBottom: `1px solid ${T.border}` }}>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 8 }}>
        <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 17 }}>
          Log fields
        </span>
        <span style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgFaint, fontSize: 13 }}>
          {count}
        </span>
        <div style={{ flex: 1 }} />
        {onToggleAdvanced && (
          <span style={{ ...TYPE.caption, fontFamily: FONT,
            color: advanced ? T.teal : T.fgSubtle, fontSize: 13 }}>
            {advanced ? 'Advanced ✓' : 'Simple'}
          </span>
        )}
      </div>
      <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
        marginTop: 4, lineHeight: 1.4 }}>
        What to capture each time you log <span style={{ color: T.fg }}>{itemName}</span>.
      </div>
    </div>
  );
}

// ─── Builder · Simple (the default) ───────────────────────────

function BuilderQuiet({ T, fields, advanced = false, reordering = false, showPreview = false }) {
  const item = { name: 'Migraine', hue: 'teal' };
  return (
    <AppShell T={T} fab={false} tabs={false}>
      <BuilderTopBar T={T} title="Log fields" saveable />

      <div style={{ display: 'flex', flexDirection: 'column',
        height: 'calc(100% - 49px)', overflow: 'hidden' }}>
        <div style={{ flex: 1, overflow: 'auto', minHeight: 0 }}>
          <BuilderHeaderSimple T={T}
            itemName={item.name}
            count={fields.length}
            advanced={advanced}
            onToggleAdvanced={() => {}}
            reordering={reordering} />

          {fields.length === 0 && <EmptyStateSimple T={T} />}

          <div style={{ background: T.surface, marginTop: fields.length === 0 ? 8 : 0,
            borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}` }}>
            {fields.map((f, i) => (
              <FieldRowSimple key={f.id} T={T} field={f}
                advanced={advanced} reordering={reordering}
                last={i === fields.length - 1 && !reordering /* keep + row separately */} />
            ))}
            {!reordering && <AddFieldRow T={T} last />}
          </div>

          {fields.length >= 2 && !reordering && (
            <div style={{ padding: '12px 20px 0', display: 'flex', gap: 16 }}>
              <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 13 }}>
                ⇅ Reorder
              </span>
              <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgFaint, fontSize: 13 }}>
                Long-press a field to edit
              </span>
            </div>
          )}

          {advanced && fields.length > 0 && (
            <div style={{ padding: '20px 20px 24px', ...TYPE.caption, fontFamily: FONT,
              color: T.fgFaint, lineHeight: 1.5 }}>
              Global fields and their defaults are managed in
              <span style={{ color: T.fg }}> Settings → Tags & labels → Log fields</span>.
            </div>
          )}
        </div>

        {showPreview && <PreviewPane T={T} fields={fields} item={item} />}
      </div>
    </AppShell>
  );
}

// ─── Add-field quick-picker (bottom sheet, one-at-a-time) ─────

function AddFieldQuickSheet({ T, focused = null }) {
  return (
    <AppShell T={T} fab={false} tabs={false}>
      <BuilderTopBar T={T} title="Log fields" saveable={false} />

      <div style={{ position: 'relative', height: 'calc(100% - 49px)', overflow: 'hidden' }}>
        {/* dimmed background — builder showing one field */}
        <div style={{ opacity: 0.4, pointerEvents: 'none' }}>
          <BuilderHeaderSimple T={T} itemName="Migraine" count={1} />
          <div style={{ background: T.surface,
            borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}` }}>
            <FieldRowSimple T={T} field={MIGRAINE_FIELDS[0]} last={false} />
            <AddFieldRow T={T} last />
          </div>
        </div>
        <div style={{ position: 'absolute', inset: 0, background: T.overlay }} />

        {/* the sheet */}
        <div style={{
          position: 'absolute', left: 0, right: 0, bottom: 0,
          background: T.surface,
          borderTopLeftRadius: R.lg, borderTopRightRadius: R.lg,
          boxShadow: SHADOW.lg, maxHeight: '70%', overflow: 'auto',
        }}>
          <div style={{ display: 'flex', justifyContent: 'center', padding: '8px 0 4px' }}>
            <div style={{ width: 36, height: 4, borderRadius: 2, background: T.borderStrong }} />
          </div>

          <div style={{ padding: '4px 20px 14px' }}>
            <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 17 }}>Add one field</div>
            <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginTop: 2 }}>
              Tap a ready-made field or define your own.
            </div>
          </div>

          <div style={{ padding: '0 14px 6px',
            display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {SEED_FIELDS.map(f => {
              const on = f.id === focused;
              return (
                <div key={f.id} style={{
                  display: 'inline-flex', alignItems: 'baseline', gap: 8,
                  padding: '8px 12px', borderRadius: R.pill,
                  background: on ? T.tealSoft : T.surface,
                  border: `1px solid ${on ? T.teal : T.borderStrong}`,
                  ...TYPE.body, fontFamily: FONT, color: on ? T.teal : T.fg, fontSize: 14,
                }}>
                  <span>{f.name}</span>
                  <TypeHint T={T} type={f.type} color={on ? T.teal : T.fgFaint} />
                </div>
              );
            })}
          </div>

          <div style={{ padding: '14px 14px 18px' }}>
            <div style={{
              padding: '12px 14px', borderRadius: R.md,
              border: `1px dashed ${T.borderStrong}`,
              display: 'flex', alignItems: 'center', gap: 10,
            }}>
              <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fgSubtle, fontSize: 16, width: 16 }}>+</span>
              <div style={{ flex: 1 }}>
                <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14 }}>Custom field…</div>
                <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12, marginTop: 2 }}>
                  Name it, pick a type
                </div>
              </div>
              <Glyph T={T} color={T.fgFaint} size={16}>›</Glyph>
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

// ─── Field-detail · simple by default, advanced disclosed ────

function FieldDetailQuiet({ T, name = '', type = 'scale', config = {}, advanced = false, required = false, defaultVal = null, mode = 'new' }) {
  return (
    <AppShell T={T} fab={false} tabs={false}>
      <div style={{ padding: '12px 16px 8px', display: 'flex', alignItems: 'center', gap: 12,
        borderBottom: `1px solid ${T.border}`, background: T.surface }}>
        <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fgSubtle }}>
          {mode === 'edit' ? '‹ Back' : 'Cancel'}
        </span>
        <div style={{ ...TYPE.h2, fontFamily: FONT, color: T.fg, flex: 1, textAlign: 'center' }}>
          {mode === 'edit' ? `Edit · ${name}` : 'New field'}
        </div>
        <span style={{ ...TYPE.body, fontFamily: FONT, color: T.teal, fontWeight: 600 }}>Save</span>
      </div>

      <div style={{ overflow: 'auto', height: 'calc(100% - 49px)' }}>
        {/* name */}
        <div style={{ background: T.surface, padding: '16px 20px',
          borderBottom: `1px solid ${T.border}` }}>
          <div style={{
            ...TYPE.title, fontFamily: FONT, color: name ? T.fg : T.fgFaint,
            fontSize: 22,
            borderBottom: `1.5px solid ${T.borderStrong}`,
            paddingBottom: 6,
          }}>{name || 'e.g. Severity'}</div>
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgFaint,
            marginTop: 6, letterSpacing: 0.6 }}>FIELD NAME</div>
        </div>

        {/* type — segmented across 4×2 grid */}
        <div style={{ padding: '16px 14px 8px' }}>
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
            letterSpacing: 0.6, padding: '0 6px 8px' }}>TYPE</div>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
            {Object.values(FIELD_TYPES).map(t => {
              const on = t.id === type;
              return (
                <div key={t.id} style={{
                  background: on ? T.surface : 'transparent',
                  border: `1px solid ${on ? T.borderStrong : T.border}`,
                  borderRadius: R.md,
                  padding: '8px 4px 7px', textAlign: 'center',
                }}>
                  <div style={{ ...TYPE.mono, fontFamily: MONO,
                    color: on ? T.fg : T.fgMuted, fontSize: 12 }}>{t.short}</div>
                  <div style={{ ...TYPE.micro, fontFamily: FONT,
                    color: on ? T.fg : T.fgSubtle, marginTop: 2, letterSpacing: 0.3 }}>
                    {t.label.toUpperCase()}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* type-specific minimum config */}
        <div style={{ background: T.surface, marginTop: 12,
          borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}`,
          padding: '6px 20px' }}>
          <TypeConfig T={T} type={type} config={config} defaultVal={defaultVal} />
        </div>

        {/* advanced disclosure */}
        <div style={{ padding: '14px 20px 4px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <span style={{ ...TYPE.caption, fontFamily: FONT,
              color: advanced ? T.fg : T.fgSubtle, fontSize: 13 }}>
              {advanced ? 'Hide advanced' : 'Show advanced'}
            </span>
            <span style={{ color: T.fgFaint, fontSize: 12 }}>{advanced ? '▾' : '▸'}</span>
          </div>
        </div>

        {advanced && (
          <div style={{ background: T.surface, marginTop: 6,
            borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}` }}>
            <ToggleRow T={T} label="Required at log time"
              hint="Must be filled before the log can save"
              value={required} />
            <div style={{ background: T.surface, padding: '14px 20px',
              borderTop: `1px solid ${T.divider}`,
              display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ flex: 1 }}>
                <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14 }}>Default value</div>
                <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12, marginTop: 2 }}>
                  Pre-filled when the form opens
                </div>
              </div>
              <NumberPill T={T} muted={defaultVal == null}>{defaultVal ?? '—'}</NumberPill>
            </div>
          </div>
        )}

        <div style={{ padding: '14px 20px 28px', ...TYPE.caption, fontFamily: FONT,
          color: T.fgFaint, lineHeight: 1.5 }}>
          New fields live with this tracker. Promote to global from
          <span style={{ color: T.fg }}> Settings → Tags & labels → Log fields</span>.
        </div>
      </div>
    </AppShell>
  );
}

// ─── Settings · Manage Log Fields ────────────────────────────

function ManageLogFields({ T }) {
  const globals = [
    { id: 'severity',  name: 'Severity',         type: 'scale',    usage: 3,  config: { min: 1, max: 10 } },
    { id: 'mood',      name: 'Mood',             type: 'scale',    usage: 2,  config: { min: 1, max: 5 }  },
    { id: 'dose',      name: 'Dose',             type: 'number',   usage: 5,  config: { unit: 'mg' } },
    { id: 'notes',     name: 'Notes',            type: 'text',     usage: 8,  config: {} },
    { id: 'duration',  name: 'Duration',         type: 'number',   usage: 1,  config: { unit: 'min' } },
    { id: 'withfood',  name: 'Taken with food',  type: 'yesno',    usage: 2,  config: {} },
    { id: 'triggers',  name: 'Triggers',         type: 'multitag', usage: 1,  config: {} },
  ];
  const itemScoped = [
    { id: 'aura',       name: 'Aura',       type: 'yesno', origin: 'Migraine' },
    { id: 'fasting',    name: 'Fasting',    type: 'yesno', origin: 'Blood test' },
  ];

  return (
    <AppShell T={T} fab={false} tabs={false}>
      <div style={{ padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 12,
        borderBottom: `1px solid ${T.border}`, background: T.surface }}>
        <Glyph T={T} color={T.fgSubtle} size={20}>‹</Glyph>
        <div style={{ ...TYPE.h2, fontFamily: FONT, color: T.fg, flex: 1 }}>Log fields</div>
        <Glyph T={T} color={T.fgSubtle} size={18}>+</Glyph>
      </div>

      <div style={{ overflow: 'auto', height: 'calc(100% - 49px)' }}>
        <div style={{ padding: '14px 20px 8px', background: T.surface,
          borderBottom: `1px solid ${T.border}` }}>
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, lineHeight: 1.5 }}>
            Reusable fields you've defined. Anything here shows up in
            the picker when you build a new tracker.
          </div>
        </div>

        <SectionHead T={T} label="Global · reusable" count={globals.length} />
        <div style={{ background: T.surface,
          borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}` }}>
          {globals.map((f, i) => (
            <div key={f.id} style={{
              padding: '12px 20px', display: 'flex', alignItems: 'center', gap: 10,
              borderBottom: i === globals.length - 1 ? 'none' : `1px solid ${T.divider}`,
            }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg }}>{f.name}</div>
                <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginTop: 2 }}>
                  used by {f.usage} {f.usage === 1 ? 'tracker' : 'trackers'}
                </div>
              </div>
              <TypeHint T={T} type={f.type} />
              <Glyph T={T} color={T.fgFaint} size={16}>›</Glyph>
            </div>
          ))}
        </div>

        <SectionHead T={T} label="Tracker-scoped" count={itemScoped.length} />
        <div style={{ background: T.surface,
          borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}` }}>
          {itemScoped.map((f, i) => (
            <div key={f.id} style={{
              padding: '12px 20px', display: 'flex', alignItems: 'center', gap: 10,
              borderBottom: i === itemScoped.length - 1 ? 'none' : `1px solid ${T.divider}`,
            }}>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg }}>{f.name}</div>
                <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginTop: 2 }}>
                  only on <span style={{ color: T.fg }}>{f.origin}</span>
                </div>
              </div>
              <TypeHint T={T} type={f.type} />
              <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.teal,
                fontSize: 12, padding: '2px 8px', borderRadius: R.pill,
                border: `1px solid ${T.teal}` }}>Promote</span>
            </div>
          ))}
        </div>

        <div style={{ padding: '14px 20px 24px', ...TYPE.caption, fontFamily: FONT,
          color: T.fgFaint, lineHeight: 1.5 }}>
          Editing a global field updates every tracker using it.
          Promoting a tracker-scoped field makes it reusable.
        </div>
      </div>
    </AppShell>
  );
}

Object.assign(window, {
  TypeHint, FieldRowSimple, AddFieldRow, EmptyStateSimple, BuilderHeaderSimple,
  BuilderQuiet,
  AddFieldQuickSheet, FieldDetailQuiet,
  ManageLogFields,
});
