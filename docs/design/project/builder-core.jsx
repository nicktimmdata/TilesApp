// Build-a-Tracker · core primitives
//
// The vocabulary for the Log Template Builder. Field-type catalog,
// the field-row in three visual flavors (Dense / Card / Token), the
// scope-badge in three variants (chip / icon / section), preview-pane,
// builder top bar, add-field CTA.
//
// All built on top of tokens.js. New: field-type chips are
// intentionally MONOCHROME — the 6-hue behavior palette stays sacred.
// Only the reuse-scope visual carries hue (teal for item-scoped to
// echo tracker hue; subtle slate for global).

const FIELD_TYPES = {
  number:   { id: 'number',   label: 'Number',     glyph: '123',  short: '123' },
  scale:    { id: 'scale',    label: 'Scale',      glyph: '1—N',  short: '1—N' },
  text:     { id: 'text',     label: 'Text',       glyph: 'Aa',   short: 'Aa'  },
  date:     { id: 'date',     label: 'Date',       glyph: 'm/d',  short: 'm/d' },
  tag:      { id: 'tag',      label: 'Tag',        glyph: '▾',    short: '▾'   },
  multitag: { id: 'multitag', label: 'Multi-tag',  glyph: '▾▾',   short: '▾▾'  },
  yesno:    { id: 'yesno',    label: 'Yes/No',     glyph: 'Y/N',  short: 'Y/N' },
};

// Pre-shipped catalog the picker offers (kept small per handoff).
const SEED_FIELDS = [
  { id: 'severity',  name: 'Severity',         type: 'scale',    config: { min: 1, max: 10 }, hint: '1–10 slider' },
  { id: 'dose',      name: 'Dose',             type: 'number',   config: { unit: 'mg' },      hint: 'Number + unit' },
  { id: 'notes',     name: 'Notes',            type: 'text',     config: {},                  hint: 'Free text' },
  { id: 'mood',      name: 'Mood',             type: 'scale',    config: { min: 1, max: 5 },  hint: '1–5 slider' },
  { id: 'duration',  name: 'Duration',         type: 'number',   config: { unit: 'min' },     hint: 'Minutes' },
  { id: 'withfood',  name: 'Taken with food',  type: 'yesno',    config: {},                  hint: 'Yes / No' },
  { id: 'quantity',  name: 'Quantity',         type: 'number',   config: {},                  hint: 'Plain number' },
];

// End-state migraine tracker: 4 fields, one scoped to this tracker.
const MIGRAINE_FIELDS = [
  { id: 'f1', name: 'Severity',   type: 'scale',    scope: 'global', config: { min: 1, max: 10 }, required: true,  default: 5 },
  { id: 'f2', name: 'Triggers',   type: 'multitag', scope: 'global', config: { options: ['Wine', 'Stress', 'Skipped meal', 'Bad sleep', 'Bright light', 'Weather'] }, required: false },
  { id: 'f3', name: 'Rescue med', type: 'text',     scope: 'global', config: {}, required: false },
  { id: 'f4', name: 'Aura',       type: 'yesno',    scope: 'item',   config: {}, required: false, default: 0 },
];

// 1-field state: just severity.
const ONE_FIELD = [ MIGRAINE_FIELDS[0] ];

// ─────────────────────────────────────────────────────────────
// Field-type chip (monochrome — preserves behavior-hue palette)

function FieldTypeChip({ T, type, size = 'sm' }) {
  const meta = FIELD_TYPES[type];
  if (!meta) return null;
  const padY = size === 'sm' ? 1 : 3;
  const padX = size === 'sm' ? 6 : 8;
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 4,
      padding: `${padY}px ${padX}px`, borderRadius: R.sm,
      background: T.surface2, color: T.fgMuted,
      ...TYPE.micro, fontFamily: MONO, letterSpacing: 0.2,
      border: `1px solid ${T.border}`,
    }}>
      <span style={{ color: T.fgSubtle }}>{meta.short}</span>
      <span style={{ color: T.fgMuted, fontFamily: FONT, letterSpacing: 0.4 }}>{meta.label.toUpperCase()}</span>
    </span>
  );
}

// ─────────────────────────────────────────────────────────────
// Scope badge — 3 visual variants for design exploration

function ScopeBadge({ T, scope, variant = 'chip' }) {
  if (variant === 'chip') {
    const isItem = scope === 'item';
    return (
      <span style={{
        display: 'inline-flex', alignItems: 'center', gap: 4,
        padding: '1px 6px', borderRadius: R.pill,
        background: isItem ? T.tealSoft : T.surface2,
        color:      isItem ? T.teal     : T.fgSubtle,
        ...TYPE.micro, fontFamily: FONT, letterSpacing: 0.4,
      }}>
        {isItem ? '◉' : '◯'} {isItem ? 'JUST HERE' : 'GLOBAL'}
      </span>
    );
  }
  if (variant === 'icon') {
    const isItem = scope === 'item';
    return (
      <span title={isItem ? 'Scoped to this tracker' : 'Global — reusable'}
        style={{
          width: 18, height: 18, borderRadius: 9,
          background: isItem ? T.tealSoft : 'transparent',
          color: isItem ? T.teal : T.fgFaint,
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 11, fontFamily: MONO,
        }}>{isItem ? '◉' : '◯'}</span>
    );
  }
  // 'section' — no per-row chip, just a marker dot
  return null;
}

// ─────────────────────────────────────────────────────────────
// Required marker

function RequiredDot({ T }) {
  return <span style={{ color: T.amber, fontFamily: MONO, ...TYPE.body }}>*</span>;
}

// ─────────────────────────────────────────────────────────────
// Drag handle (only shown in reorder mode)

function DragHandle({ T }) {
  return (
    <div style={{ width: 28, display: 'flex', flexDirection: 'column',
      alignItems: 'center', gap: 2, color: T.fgFaint, cursor: 'grab' }}>
      <div style={{ width: 14, height: 1.5, background: T.fgFaint, borderRadius: 1 }} />
      <div style={{ width: 14, height: 1.5, background: T.fgFaint, borderRadius: 1 }} />
      <div style={{ width: 14, height: 1.5, background: T.fgFaint, borderRadius: 1 }} />
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// V1 · Dense row — matches existing TilesApp RowField vocabulary

function FieldRowDense({ T, field, scopeVariant = 'chip', reordering = false, onTap, onRemove }) {
  return (
    <div style={{
      background: T.surface,
      display: 'flex', alignItems: 'center', gap: 10,
      padding: '12px 16px 12px 20px',
      borderBottom: `1px solid ${T.divider}`,
      minHeight: 56,
    }}>
      {reordering && <DragHandle T={T} />}
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fg }}>
            {field.name}
          </span>
          {field.required && <RequiredDot T={T} />}
        </div>
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}>
          <FieldTypeChip T={T} type={field.type} />
          {scopeVariant !== 'section' && <ScopeBadge T={T} scope={field.scope} variant={scopeVariant} />}
        </div>
      </div>
      {reordering
        ? <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.danger }}>Remove</span>
        : <Glyph T={T} color={T.fgFaint} size={18}>›</Glyph>}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// V2 · Expanded card — shows a small live preview of the input

function FieldCard({ T, field, scopeVariant = 'chip', reordering = false }) {
  return (
    <div style={{
      background: T.surface, borderRadius: R.md,
      border: `1px solid ${T.border}`,
      padding: '14px 14px 12px',
      marginBottom: 10,
      position: 'relative',
    }}>
      {/* header row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
        {reordering && <DragHandle T={T} />}
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fg }}>{field.name}</span>
            {field.required && <RequiredDot T={T} />}
          </div>
        </div>
        <FieldTypeChip T={T} type={field.type} />
        {scopeVariant !== 'section' && <ScopeBadge T={T} scope={field.scope} variant={scopeVariant} />}
      </div>

      {/* live preview of the input control */}
      <div style={{ marginTop: 10, paddingTop: 10, borderTop: `1px dashed ${T.divider}` }}>
        <FieldInputPreview T={T} field={field} />
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// V3 · Token — used in the WYSIWYG / form-as-preview builder

function FieldToken({ T, field, active }) {
  return (
    <div style={{
      display: 'inline-flex', alignItems: 'center', gap: 6,
      padding: '6px 10px', borderRadius: R.pill,
      background: active ? T.fg : T.surface,
      color:      active ? T.surface : T.fg,
      border: `1px solid ${active ? T.fg : T.borderStrong}`,
      ...TYPE.caption, fontFamily: FONT,
      marginRight: 6, marginBottom: 6,
    }}>
      <span style={{
        ...TYPE.micro, fontFamily: MONO,
        color: active ? 'rgba(255,255,255,0.55)' : T.fgFaint,
        letterSpacing: 0.4,
      }}>{FIELD_TYPES[field.type].short}</span>
      <span>{field.name}</span>
      {field.scope === 'item' && (
        <span style={{ width: 4, height: 4, borderRadius: 2,
          background: active ? T.teal : T.teal }} />
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Per-type input preview — used in V2 cards + preview pane.

function FieldInputPreview({ T, field, compact = false }) {
  if (field.type === 'scale') {
    const min = field.config?.min ?? 1;
    const max = field.config?.max ?? 10;
    const val = field.default ?? Math.round((min + max) / 2);
    const pct = ((val - min) / (max - min)) * 100;
    return (
      <div>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
          <span style={{ ...TYPE.monoBig, fontFamily: MONO, color: T.teal, fontSize: 22, lineHeight: 1 }}>{val}</span>
          <span style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgSubtle }}>/ {max}</span>
        </div>
        <div style={{ marginTop: 8, height: 4, background: T.divider, borderRadius: 2, position: 'relative' }}>
          <div style={{ width: `${pct}%`, height: '100%', background: T.teal, borderRadius: 2 }} />
          <div style={{ position: 'absolute', left: `calc(${pct}% - 7px)`, top: -5,
            width: 14, height: 14, borderRadius: 7, background: T.surface,
            border: `2px solid ${T.teal}` }} />
        </div>
      </div>
    );
  }
  if (field.type === 'number') {
    const unit = field.config?.unit;
    return (
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
        <div style={{
          display: 'inline-flex', alignItems: 'baseline', gap: 4,
          background: T.surface2, borderRadius: R.sm,
          padding: '6px 12px', border: `1px solid ${T.border}`,
        }}>
          <span style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgFaint, fontSize: 14 }}>0</span>
          {unit && <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle }}>{unit}</span>}
        </div>
      </div>
    );
  }
  if (field.type === 'text') {
    return (
      <div style={{
        background: T.surface2, borderRadius: R.sm,
        padding: '6px 10px', border: `1px solid ${T.border}`,
        ...TYPE.caption, fontFamily: FONT, color: T.fgFaint,
      }}>Tap to type…</div>
    );
  }
  if (field.type === 'date') {
    return (
      <div style={{
        display: 'inline-flex', alignItems: 'center', gap: 8,
        background: T.surface2, borderRadius: R.sm,
        padding: '6px 10px', border: `1px solid ${T.border}`,
        ...TYPE.mono, fontFamily: MONO, color: T.fgMuted, fontSize: 13,
      }}>
        <span>◷</span>
        <span>2026-05-14 · 09:15</span>
      </div>
    );
  }
  if (field.type === 'yesno') {
    return (
      <div style={{ display: 'inline-flex', gap: 6 }}>
        <div style={{
          padding: '5px 14px', borderRadius: R.pill,
          background: field.default === 1 ? T.teal : T.surface,
          color: field.default === 1 ? '#fff' : T.fgMuted,
          border: `1px solid ${field.default === 1 ? T.teal : T.borderStrong}`,
          ...TYPE.caption, fontFamily: FONT,
        }}>Yes</div>
        <div style={{
          padding: '5px 14px', borderRadius: R.pill,
          background: field.default === 0 ? T.fg : T.surface,
          color: field.default === 0 ? T.surface : T.fgMuted,
          border: `1px solid ${field.default === 0 ? T.fg : T.borderStrong}`,
          ...TYPE.caption, fontFamily: FONT,
        }}>No</div>
      </div>
    );
  }
  if (field.type === 'tag' || field.type === 'multitag') {
    const opts = field.config?.options ?? ['Option A', 'Option B', 'Option C'];
    const shown = compact ? opts.slice(0, 3) : opts.slice(0, 5);
    const overflow = opts.length - shown.length;
    return (
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {shown.map((o, i) => (
          <span key={o} style={{
            display: 'inline-flex', alignItems: 'center',
            padding: '3px 9px', borderRadius: R.pill,
            background: i === 0 && field.type === 'tag' ? T.tealSoft : T.surface,
            color:      i === 0 && field.type === 'tag' ? T.teal     : T.fgMuted,
            border: `1px solid ${i === 0 && field.type === 'tag' ? T.teal : T.border}`,
            ...TYPE.caption, fontFamily: FONT, fontSize: 12,
          }}>{o}</span>
        ))}
        {overflow > 0 && (
          <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgFaint,
            alignSelf: 'center' }}>+{overflow}</span>
        )}
      </div>
    );
  }
  return null;
}

// ─────────────────────────────────────────────────────────────
// Preview pane — sticky at the bottom of the builder. Shows the
// log-time form the user will see when they tap-to-log this item.

function PreviewPane({ T, fields, item = { name: 'Migraine', hue: 'teal' }, collapsed = false }) {
  const hue = T[item.hue];
  return (
    <div style={{
      borderTop: `1px solid ${T.borderStrong}`,
      background: T.surface2,
      flexShrink: 0,
    }}>
      <div style={{ padding: '8px 16px 0', display: 'flex', alignItems: 'center', gap: 8 }}>
        <span style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle, letterSpacing: 0.6 }}>
          LOG-TIME PREVIEW
        </span>
        <div style={{ flex: 1, height: 1, background: T.divider }} />
        <span style={{ ...TYPE.micro, fontFamily: MONO, color: T.fgFaint }}>
          {fields.length} {fields.length === 1 ? 'FIELD' : 'FIELDS'}
        </span>
      </div>

      {/* mock log-time card */}
      <div style={{ margin: '8px 12px 12px', padding: 12,
        background: T.surface, borderRadius: R.md,
        border: `1px solid ${T.border}`, position: 'relative' }}>
        <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0,
          width: 3, background: hue, borderTopLeftRadius: R.md, borderBottomLeftRadius: R.md }} />
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, paddingLeft: 4 }}>
          <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fg }}>{item.name}</span>
          <span style={{ ...TYPE.micro, fontFamily: MONO, color: T.fgFaint }}>logging now</span>
        </div>

        {fields.length === 0 ? (
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgFaint,
            paddingLeft: 4, marginTop: 6 }}>
            No fields — tap will log silently (only timestamp captured).
          </div>
        ) : (
          <div style={{ marginTop: 10, display: 'grid', gap: 10 }}>
            {fields.map(f => (
              <div key={f.id}>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
                  <span style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgMuted }}>{f.name}</span>
                  {f.required && <RequiredDot T={T} />}
                </div>
                <div style={{ marginTop: 4 }}>
                  <FieldInputPreview T={T} field={f} compact />
                </div>
              </div>
            ))}
            <div style={{
              padding: '10px 0', borderRadius: R.md,
              background: hue, color: '#fff', textAlign: 'center',
              ...TYPE.body, fontFamily: FONT, fontWeight: 600, marginTop: 4,
            }}>Log · now</div>
          </div>
        )}
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Builder top bar

function BuilderTopBar({ T, title, subtitle, onCancel, onSave, reordering, onToggleReorder, saveable = true }) {
  return (
    <div style={{ borderBottom: `1px solid ${T.border}`, background: T.surface }}>
      <div style={{ padding: '12px 16px 8px', display: 'flex', alignItems: 'center', gap: 12 }}>
        <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fgSubtle }}>
          {reordering ? '' : 'Cancel'}
        </span>
        <div style={{ ...TYPE.h2, fontFamily: FONT, color: T.fg, flex: 1, textAlign: 'center' }}>
          {reordering ? 'Reorder' : title}
        </div>
        {reordering ? (
          <span style={{ ...TYPE.body, fontFamily: FONT, color: T.teal, fontWeight: 600 }}>Done</span>
        ) : (
          <span style={{ ...TYPE.body, fontFamily: FONT,
            color: saveable ? T.teal : T.fgFaint, fontWeight: 600 }}>Save</span>
        )}
      </div>
      {subtitle && !reordering && (
        <div style={{ padding: '0 16px 10px', ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle }}>
          {subtitle}
        </div>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Builder header — Item context + reorder toggle

function BuilderHeader({ T, itemName, hue = 'teal', count, onReorder, reordering }) {
  return (
    <div style={{ padding: '14px 16px', background: T.surface,
      borderBottom: `1px solid ${T.border}`, display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ width: 4, alignSelf: 'stretch', background: T[hue], borderRadius: 2 }} />
      <div style={{ flex: 1 }}>
        <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle, letterSpacing: 0.6 }}>
          LOG FIELDS · {(count ?? 0)} {count === 1 ? 'FIELD' : 'FIELDS'}
        </div>
        <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, marginTop: 2 }}>{itemName}</div>
      </div>
      {(count ?? 0) >= 2 && (
        <span onClick={onReorder} style={{
          ...TYPE.caption, fontFamily: FONT,
          color: reordering ? T.teal : T.fgMuted,
          padding: '4px 10px', borderRadius: R.pill,
          border: `1px solid ${reordering ? T.teal : T.border}`,
          background: reordering ? T.tealSoft : 'transparent',
        }}>{reordering ? '✓ Reordering' : '⇅ Reorder'}</span>
      )}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Add-field CTA (variants for each builder direction)

function AddFieldCTA({ T, variant = 'inline', onTap }) {
  if (variant === 'inline') {
    return (
      <div style={{
        margin: '12px 16px', padding: '12px 14px',
        borderRadius: R.md, border: `1px dashed ${T.borderStrong}`,
        background: 'transparent',
        display: 'flex', alignItems: 'center', gap: 10,
        color: T.fgMuted,
      }}>
        <div style={{
          width: 28, height: 28, borderRadius: R.pill,
          border: `1.5px solid ${T.borderStrong}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: T.fgMuted, fontSize: 18, lineHeight: 1,
        }}>+</div>
        <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fgMuted }}>Add field</span>
      </div>
    );
  }
  if (variant === 'row') {
    return (
      <div style={{
        background: T.surface, padding: '14px 20px',
        borderBottom: `1px solid ${T.divider}`,
        display: 'flex', alignItems: 'center', gap: 10,
      }}>
        <div style={{
          width: 24, height: 24, borderRadius: R.pill,
          border: `1.5px dashed ${T.borderStrong}`, color: T.fgSubtle,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 14, lineHeight: 1,
        }}>+</div>
        <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fgSubtle }}>Add field</span>
      </div>
    );
  }
  if (variant === 'token') {
    return (
      <div style={{
        display: 'inline-flex', alignItems: 'center', gap: 4,
        padding: '6px 12px', borderRadius: R.pill,
        background: 'transparent',
        border: `1px dashed ${T.borderStrong}`,
        color: T.fgMuted, ...TYPE.caption, fontFamily: FONT,
        marginRight: 6, marginBottom: 6,
      }}>+ Add field</div>
    );
  }
  return null;
}

// ─────────────────────────────────────────────────────────────
// Empty state copy block — sits inside the builder when 0 fields.

function EmptyState({ T, variant = 'default' }) {
  return (
    <div style={{ padding: '36px 24px', textAlign: 'center' }}>
      <div style={{ width: 56, height: 56, borderRadius: R.lg,
        background: T.surface2, color: T.fgSubtle,
        border: `1px dashed ${T.borderStrong}`,
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
        ...TYPE.mono, fontFamily: MONO, fontSize: 22, marginBottom: 14,
      }}>123<br/></div>
      <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 16 }}>
        Decide what to capture
      </div>
      <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
        marginTop: 6, maxWidth: 280, marginLeft: 'auto', marginRight: 'auto',
        lineHeight: 1.5 }}>
        Add a field for each thing you want to record on every log —
        severity, dose, mood, triggers. Skip to log just the timestamp.
      </div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────
// Section header (when scopeVariant === 'section')

function ScopeSectionHead({ T, label, count, accent }) {
  return (
    <div style={{ padding: '14px 20px 6px', background: T.bg,
      display: 'flex', alignItems: 'baseline', gap: 8 }}>
      <span style={{ ...TYPE.micro, fontFamily: FONT, color: accent || T.fgSubtle, letterSpacing: 0.6 }}>
        {label.toUpperCase()}
      </span>
      <span style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgFaint, fontSize: 11 }}>{count}</span>
      <div style={{ flex: 1, height: 1, background: T.divider }} />
    </div>
  );
}

Object.assign(window, {
  FIELD_TYPES, SEED_FIELDS, MIGRAINE_FIELDS, ONE_FIELD,
  FieldTypeChip, ScopeBadge, RequiredDot, DragHandle,
  FieldRowDense, FieldCard, FieldToken, FieldInputPreview,
  PreviewPane, BuilderTopBar, BuilderHeader,
  AddFieldCTA, EmptyState, ScopeSectionHead,
});
