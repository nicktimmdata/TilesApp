// Build-a-Tracker · add-field picker + field-detail subforms +
// edit-field + entry points.
//
// Flow B (one-step bottom-sheet) is the locked picker direction
// (2026-05-18, conversation-design-rework-plan). Flow A two-step
// fullscreen list was considered + rejected.

// ────────────────────────────────────────────────────────────
// FLOW B · One-step bottom sheet — type grid + seeded chips

function PickerBottomSheet({ T }) {
  // we render a mock builder dimmed behind, then the sheet on top
  return (
    <AppShell T={T} fab={false} tabs={false}>
      <BuilderTopBar T={T} title="Log fields" saveable={false} />
      <div style={{ position: 'relative', height: 'calc(100% - 49px)', overflow: 'hidden' }}>
        {/* dimmed background */}
        <div style={{ opacity: 0.4, pointerEvents: 'none' }}>
          <BuilderHeader T={T} itemName="Migraine" hue="teal" count={1} />
          <div style={{ background: T.surface, borderTop: `1px solid ${T.border}` }}>
            <FieldRowDense T={T} field={MIGRAINE_FIELDS[0]} />
          </div>
        </div>
        <div style={{ position: 'absolute', inset: 0, background: T.overlay }} />

        {/* bottom sheet */}
        <div style={{
          position: 'absolute', left: 0, right: 0, bottom: 0,
          background: T.surface,
          borderTopLeftRadius: R.lg, borderTopRightRadius: R.lg,
          boxShadow: SHADOW.lg,
          maxHeight: '78%', overflow: 'auto',
        }}>
          <div style={{ display: 'flex', justifyContent: 'center', padding: '8px 0 4px' }}>
            <div style={{ width: 36, height: 4, borderRadius: 2, background: T.borderStrong }} />
          </div>

          <div style={{ padding: '4px 20px 6px' }}>
            <div style={{ ...TYPE.h2, fontFamily: FONT, color: T.fg }}>Add field</div>
            <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginTop: 2 }}>
              Pick a type, or grab a ready-made one below.
            </div>
          </div>

          {/* search */}
          <div style={{ padding: '6px 20px 12px' }}>
            <div style={{
              display: 'flex', alignItems: 'center', gap: 8,
              background: T.surface2, borderRadius: R.md, padding: '8px 12px',
              border: `1px solid ${T.border}`,
            }}>
              <span style={{ color: T.fgSubtle, fontSize: 14 }}>⌕</span>
              <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fgFaint }}>
                Search…
              </span>
            </div>
          </div>

          {/* type grid */}
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
            letterSpacing: 0.6, padding: '0 20px 6px' }}>NEW · BY TYPE</div>
          <div style={{ padding: '0 16px 14px',
            display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
            {Object.values(FIELD_TYPES).map(t => (
              <div key={t.id} style={{
                background: T.surface2, borderRadius: R.md,
                border: `1px solid ${T.border}`,
                padding: '12px 4px 10px', textAlign: 'center',
              }}>
                <div style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgMuted,
                  fontSize: 14, marginBottom: 4 }}>{t.short}</div>
                <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
                  letterSpacing: 0.3 }}>{t.label.toUpperCase()}</div>
              </div>
            ))}
          </div>

          {/* seeded picks */}
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
            letterSpacing: 0.6, padding: '6px 20px 6px' }}>PRE-SHIPPED · TAP TO ADD</div>
          <div style={{ padding: '0 14px 14px',
            display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {SEED_FIELDS.map(f => (
              <div key={f.id} style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                padding: '6px 10px', borderRadius: R.pill,
                background: T.surface, border: `1px solid ${T.borderStrong}`,
                ...TYPE.caption, fontFamily: FONT, color: T.fg,
              }}>
                <span style={{ ...TYPE.micro, fontFamily: MONO, color: T.fgFaint,
                  letterSpacing: 0.4 }}>{FIELD_TYPES[f.type].short}</span>
                {f.name}
                <span style={{ color: T.fgFaint, fontSize: 14, lineHeight: 1 }}>+</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </AppShell>
  );
}

// ────────────────────────────────────────────────────────────
// Field-detail subform · shared chrome + type-specific config

function FieldDetailScreen({ T, title = 'New field', name = '', type = 'scale', config = {}, scope = 'global', required = false, defaultVal = null, mode = 'new', usage = null }) {
  return (
    <AppShell T={T} fab={false} tabs={false}>
      <div style={{ padding: '12px 16px 8px', display: 'flex', alignItems: 'center', gap: 12,
        borderBottom: `1px solid ${T.border}`, background: T.surface }}>
        <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fgSubtle }}>{mode === 'edit' ? '‹ Back' : 'Cancel'}</span>
        <div style={{ ...TYPE.h2, fontFamily: FONT, color: T.fg, flex: 1, textAlign: 'center' }}>
          {title}
        </div>
        <span style={{ ...TYPE.body, fontFamily: FONT, color: T.teal, fontWeight: 600 }}>Save</span>
      </div>

      <div style={{ overflow: 'auto', height: 'calc(100% - 49px)' }}>
        {/* warning banner when editing a global field that's used elsewhere */}
        {mode === 'edit' && usage && (
          <div style={{ background: T.amberSoft, color: T.amber,
            padding: '10px 16px', borderBottom: `1px solid ${T.amber}33` }}>
            <div style={{ ...TYPE.caption, fontFamily: FONT, fontWeight: 600 }}>
              In use on {usage} other items
            </div>
            <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.amber,
              marginTop: 2, opacity: 0.85 }}>
              Changes affect every tracker using this field. Scope to just
              this tracker to keep the change local.
            </div>
          </div>
        )}

        {/* name */}
        <div style={{ padding: '16px 20px', background: T.surface,
          borderBottom: `1px solid ${T.border}` }}>
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle, letterSpacing: 0.6 }}>FIELD NAME</div>
          <div style={{
            ...TYPE.title, fontFamily: FONT, color: name ? T.fg : T.fgFaint,
            fontSize: 22, padding: '4px 0 0',
            borderBottom: `1.5px solid ${T.borderStrong}`,
            paddingBottom: 6,
          }}>{name || 'e.g. Severity'}</div>
        </div>

        {/* type selector */}
        <SectionHead T={T} label="Type" />
        <div style={{ padding: '0 14px',
          display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
          {Object.values(FIELD_TYPES).map(t => {
            const on = t.id === type;
            return (
              <div key={t.id} style={{
                background: on ? T.surface : 'transparent',
                border: `1px solid ${on ? T.borderStrong : T.border}`,
                borderRadius: R.md,
                padding: '10px 4px 8px', textAlign: 'center',
              }}>
                <div style={{ ...TYPE.mono, fontFamily: MONO,
                  color: on ? T.fg : T.fgMuted,
                  fontSize: 13, marginBottom: 2 }}>{t.short}</div>
                <div style={{ ...TYPE.micro, fontFamily: FONT,
                  color: on ? T.fg : T.fgSubtle, letterSpacing: 0.3 }}>
                  {t.label.toUpperCase()}
                </div>
              </div>
            );
          })}
        </div>

        {/* type-specific config */}
        <SectionHead T={T} label="Configuration" />
        <TypeConfig T={T} type={type} config={config} defaultVal={defaultVal} />

        {/* required */}
        <SectionHead T={T} label="At log time" />
        <ToggleRow T={T} label="Required" hint="Must be filled before the log can save" value={required} />

        {/* reuse scope */}
        <SectionHead T={T} label="Reuse scope" />
        <ScopeChooser T={T} scope={scope} />

        {/* live preview */}
        <SectionHead T={T} label="Preview" />
        <div style={{ background: T.surface, padding: '14px 20px',
          borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}` }}>
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginBottom: 6 }}>
            {name || 'Severity'} {required && <span style={{ color: T.amber, fontFamily: MONO }}>*</span>}
          </div>
          <FieldInputPreview T={T} field={{ id: 'preview', name, type, config, default: defaultVal }} />
        </div>

        <div style={{ padding: '14px 20px 24px', ...TYPE.caption, fontFamily: FONT,
          color: T.fgFaint, lineHeight: 1.5 }}>
          Stored under the typed columns in <span style={{ fontFamily: MONO }}>action_logs</span>.
          Existing logs keep their original values if the type changes.
        </div>
      </div>
    </AppShell>
  );
}

function TypeConfig({ T, type, config = {}, defaultVal }) {
  if (type === 'scale') {
    return (
      <div style={{ background: T.surface, padding: '14px 20px',
        borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}` }}>
        <ConfigRow T={T} label="Range">
          <NumberPill T={T}>{config.min ?? 1}</NumberPill>
          <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fgSubtle, padding: '0 4px' }}>to</span>
          <NumberPill T={T}>{config.max ?? 10}</NumberPill>
        </ConfigRow>
        <ConfigRow T={T} label="Default" hint="Where the slider sits when the log form opens">
          <NumberPill T={T} muted>{defaultVal ?? Math.round(((config.min ?? 1) + (config.max ?? 10)) / 2)}</NumberPill>
        </ConfigRow>
        <ConfigRow T={T} label="Show as" last>
          <ChipChoice T={T} active="Slider" options={['Slider', 'Chips']} />
        </ConfigRow>
      </div>
    );
  }
  if (type === 'number') {
    return (
      <div style={{ background: T.surface, padding: '14px 20px',
        borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}` }}>
        <ConfigRow T={T} label="Unit" hint="Shown after the number; optional">
          <NumberPill T={T}>{config.unit || '—'}</NumberPill>
        </ConfigRow>
        <ConfigRow T={T} label="Decimals">
          <ChipChoice T={T} active="0" options={['0', '1', '2']} />
        </ConfigRow>
        <ConfigRow T={T} label="Default" last>
          <NumberPill T={T} muted>{defaultVal ?? '—'}</NumberPill>
        </ConfigRow>
      </div>
    );
  }
  if (type === 'text') {
    return (
      <div style={{ background: T.surface, padding: '14px 20px',
        borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}` }}>
        <ConfigRow T={T} label="Length">
          <ChipChoice T={T} active="Single line" options={['Single line', 'Multi-line']} />
        </ConfigRow>
        <ConfigRow T={T} label="Placeholder" last>
          <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgFaint }}>
            e.g. "what triggered it"
          </span>
        </ConfigRow>
      </div>
    );
  }
  if (type === 'date') {
    return (
      <div style={{ background: T.surface, padding: '14px 20px',
        borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}` }}>
        <ConfigRow T={T} label="Include time">
          <ChipChoice T={T} active="Yes" options={['Yes', 'No']} />
        </ConfigRow>
        <ConfigRow T={T} label="Default" last>
          <ChipChoice T={T} active="Now" options={['Now', 'Empty']} />
        </ConfigRow>
      </div>
    );
  }
  if (type === 'tag' || type === 'multitag') {
    const opts = config.options || ['Option A', 'Option B'];
    return (
      <div style={{ background: T.surface, padding: '14px 20px',
        borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}` }}>
        <ConfigRow T={T} label="Options" hint={type === 'multitag' ? 'Multiple can be picked' : 'One can be picked'}>
          <span />
        </ConfigRow>
        <div style={{ padding: '4px 0' }}>
          {opts.map((o, i) => (
            <div key={o} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '8px 0',
              borderBottom: i === opts.length - 1 ? 'none' : `1px solid ${T.divider}` }}>
              <DragHandle T={T} />
              <div style={{ flex: 1, ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14 }}>{o}</div>
              <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.danger }}>Remove</span>
            </div>
          ))}
          <div style={{
            margin: '8px 0 0', padding: '8px 10px', borderRadius: R.sm,
            border: `1px dashed ${T.borderStrong}`,
            display: 'flex', alignItems: 'center', gap: 8,
          }}>
            <span style={{ color: T.fgSubtle, fontSize: 14 }}>+</span>
            <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle }}>Add option</span>
          </div>
        </div>
      </div>
    );
  }
  if (type === 'yesno') {
    return (
      <div style={{ background: T.surface, padding: '14px 20px',
        borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}` }}>
        <ConfigRow T={T} label="Labels">
          <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgMuted }}>Yes / No</span>
        </ConfigRow>
        <ConfigRow T={T} label="Default" last>
          <ChipChoice T={T} active="Empty" options={['Yes', 'No', 'Empty']} />
        </ConfigRow>
      </div>
    );
  }
  return null;
}

function ConfigRow({ T, label, hint, last, children }) {
  return (
    <div style={{ padding: '10px 0', display: 'flex', alignItems: 'center', gap: 10,
      borderBottom: last ? 'none' : `1px solid ${T.divider}` }}>
      <div style={{ flex: 1 }}>
        <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14 }}>{label}</div>
        {hint && <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginTop: 2, fontSize: 12 }}>{hint}</div>}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>{children}</div>
    </div>
  );
}

function NumberPill({ T, children, muted }) {
  return (
    <div style={{
      minWidth: 36, padding: '4px 12px', borderRadius: R.sm,
      background: muted ? T.surface2 : T.surface,
      border: `1px solid ${T.borderStrong}`,
      ...TYPE.mono, fontFamily: MONO, color: muted ? T.fgSubtle : T.fg,
      fontSize: 14, textAlign: 'center',
    }}>{children}</div>
  );
}

function ChipChoice({ T, active, options }) {
  return (
    <div style={{ display: 'inline-flex', background: T.surface2,
      borderRadius: R.md, border: `1px solid ${T.border}`, padding: 2 }}>
      {options.map(o => {
        const on = o === active;
        return (
          <div key={o} style={{
            padding: '4px 10px', borderRadius: R.sm,
            background: on ? T.surface : 'transparent',
            color: on ? T.fg : T.fgSubtle,
            border: `1px solid ${on ? T.borderStrong : 'transparent'}`,
            ...TYPE.caption, fontFamily: FONT, fontSize: 12,
          }}>{o}</div>
        );
      })}
    </div>
  );
}

function ToggleRow({ T, label, hint, value }) {
  return (
    <div style={{ background: T.surface, padding: '14px 20px',
      borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}`,
      display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ flex: 1 }}>
        <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14 }}>{label}</div>
        {hint && <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginTop: 2 }}>{hint}</div>}
      </div>
      <div style={{
        width: 44, height: 24, borderRadius: 12,
        background: value ? T.teal : T.borderStrong,
        position: 'relative', flexShrink: 0,
      }}>
        <div style={{
          position: 'absolute', top: 2, left: value ? 22 : 2,
          width: 20, height: 20, borderRadius: 10, background: '#fff',
          boxShadow: SHADOW.sm,
        }} />
      </div>
    </div>
  );
}

function ScopeChooser({ T, scope }) {
  const Opt = ({ id, name, hint, hue }) => {
    const on = id === scope;
    return (
      <div style={{
        background: T.surface, padding: '14px 20px',
        borderBottom: `1px solid ${T.divider}`,
        display: 'flex', alignItems: 'center', gap: 12,
      }}>
        <div style={{
          width: 22, height: 22, borderRadius: 11,
          border: `1.5px solid ${on ? hue : T.borderStrong}`,
          background: on ? hue : 'transparent',
          color: '#fff', flexShrink: 0,
          display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 12,
        }}>{on ? '✓' : ''}</div>
        <div style={{ flex: 1 }}>
          <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14 }}>{name}</div>
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginTop: 2, fontSize: 12 }}>{hint}</div>
        </div>
      </div>
    );
  };
  return (
    <div style={{ background: T.surface,
      borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}` }}>
      <Opt id="global" name="Global · reusable" hue={T.fgMuted}
        hint="Available in any tracker's picker. Best for things like severity, mood, dose." />
      <Opt id="item"   name="Just for this tracker" hue={T.teal}
        hint="Only shows up here. Keeps the global picker uncluttered." />
    </div>
  );
}

Object.assign(window, {
  PickerBottomSheet,
  FieldDetailScreen, TypeConfig, ConfigRow,
  NumberPill, ChipChoice, ToggleRow, ScopeChooser,
});
