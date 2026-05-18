// Settings · all sub-surfaces
//
// Reached from Drawer → ⚙. Fullscreen push (treated as a "virtual
// module"). Back goes to the underlying screen, not the drawer.
//
// Includes: Settings TOP (two variants: list + chip-preview cards),
// Labels axis index, per-axis lists (Tags/Priority/Status),
// Add/Edit label forms, Delete-in-use confirm, NFC Manage + edit,
// Data Export, Display, About.

// ─── Helper: phone-shell wrapper ─────────────────────────────

function SettingsShell({ T, title, back = '‹ Settings', save, primary, children }) {
  return (
    <AppShell T={T} fab={false} tabs={false}>
      <SettingsTopBar T={T} title={title} back={back} save={save} primary={primary} />
      <div style={{ overflow: 'auto', height: 'calc(100% - 49px)' }}>
        {children}
      </div>
    </AppShell>
  );
}

// ─── Settings TOP · LIST variant (default) ───────────────────

function SettingsTopList({ T }) {
  return (
    <SettingsShell T={T} title="Settings" back="‹">
      <SettingsGroup T={T} label="Labels">
        <SettingsRow T={T} glyph="#" glyphColor={LABEL_BY_ID.sky.hex} glyphBg={LABEL_BY_ID.sky.hex + '22'}
          label="Tags" value="6 values" />
        <SettingsRow T={T} glyph="↕" glyphColor={LABEL_BY_ID.crimson.hex} glyphBg={LABEL_BY_ID.crimson.hex + '22'}
          label="Priority" value="3 levels" />
        <SettingsRow T={T} glyph="◐" glyphColor={LABEL_BY_ID.moss.hex} glyphBg={LABEL_BY_ID.moss.hex + '22'}
          label="Status" value="5 values" last />
      </SettingsGroup>

      <SettingsGroup T={T} label="Data">
        <SettingsRow T={T} glyph="◉" glyphColor={T.teal} glyphBg={T.tealSoft}
          label="NFC tags" value="3 bound · last scan 2h" />
        <SettingsRow T={T} glyph="↗" glyphColor={T.fgMuted}
          label="Import / export" value="Last export · never" />
        <SettingsRow T={T} glyph="▤" glyphColor={T.fgMuted}
          label="Log fields" value="7 reusable · 2 scoped" last />
      </SettingsGroup>

      <SettingsGroup T={T} label="App">
        <SettingsRow T={T} glyph="◐" glyphColor={T.fgMuted}
          label="Display" value="System theme · Standard density" />
        <SettingsRow T={T} glyph="◷" glyphColor={T.fgMuted}
          label="Notifications" value="Quiet hours 22:00–07:00" />
        <SettingsRow T={T} glyph="▦" glyphColor={T.fgMuted}
          label="Modules" value="2 enabled" last />
      </SettingsGroup>

      <SettingsGroup T={T} label="About">
        <SettingsRow T={T} glyph="?" glyphColor={T.fgMuted} label="Help" trailing="›" />
        <SettingsRow T={T} glyph="◇" glyphColor={T.fgMuted} label="About TilesApp" value="v0.1 · local-only" last />
      </SettingsGroup>

      <SettingsHint T={T}>
        Changes apply across every module. Per-module preferences live
        in <span style={{ color: T.fg }}>⋯ → ⚙</span> from inside that module.
      </SettingsHint>
    </SettingsShell>
  );
}

// ─── Settings TOP · CARDS variant (with chip-cluster preview) ─

function SettingsTopCards({ T }) {
  return (
    <SettingsShell T={T} title="Settings" back="‹">
      <SettingsGroup T={T} label="Labels">
        <AxisCard T={T} name="Tags"     hint={`${TAGS.length} values · for filtering`}
          values={TAGS.slice(0, 4)} />
        <AxisCard T={T} name="Priority" hint={`${PRIORITIES.length} levels · ordered`}
          values={PRIORITIES} />
        <AxisCard T={T} name="Status"   hint={`${STATUSES.length} values · workflow`}
          values={STATUSES.slice(0, 4)} isLast />
      </SettingsGroup>

      <SettingsGroup T={T} label="Data">
        <SettingsRow T={T} glyph="◉" glyphColor={T.teal} glyphBg={T.tealSoft}
          label="NFC tags" value="3 bound · last scan 2h" />
        <SettingsRow T={T} glyph="↗" glyphColor={T.fgMuted}
          label="Import / export" value="Last export · never" last />
      </SettingsGroup>

      <SettingsGroup T={T} label="App">
        <SettingsRow T={T} glyph="◐" glyphColor={T.fgMuted}
          label="Display" value="System theme · Standard density" />
        <SettingsRow T={T} glyph="◷" glyphColor={T.fgMuted}
          label="Notifications" value="Quiet hours 22:00–07:00" last />
      </SettingsGroup>

      <SettingsGroup T={T} label="About">
        <SettingsRow T={T} glyph="◇" glyphColor={T.fgMuted}
          label="About TilesApp" value="v0.1 · local-only" last />
      </SettingsGroup>
    </SettingsShell>
  );
}

// ─── Labels axis index ───────────────────────────────────────

function LabelsAxisIndex({ T }) {
  return (
    <SettingsShell T={T} title="Labels" back="‹ Settings">
      <SettingsHint T={T}>
        Three independent axes — filter by any combination.
      </SettingsHint>
      <SettingsGroup T={T} label={null}>
        <AxisCard T={T} name="Tags"
          hint="Free-form. Use for any grouping that doesn't fit Priority or Status."
          values={TAGS} />
        <AxisCard T={T} name="Priority"
          hint="Ordered. Affects sort order in priority-grouped views."
          values={PRIORITIES} />
        <AxisCard T={T} name="Status"
          hint="State of an item — done, in-progress, idea, etc."
          values={STATUSES} isLast />
      </SettingsGroup>
      <SettingsHint T={T}>
        Naming is design-led — the word "label" never appears in the UI
        per <span style={{ fontFamily: MONO }}>dec-0001</span>. These read as three distinct features.
      </SettingsHint>
    </SettingsShell>
  );
}

// ─── Per-axis lists ──────────────────────────────────────────

function LabelValuesList({ T, title, values, ordered = false, accentLabel = 'value' }) {
  return (
    <SettingsShell T={T} title={title} back="‹ Labels"
      save="+ Add" primary>
      <SettingsHint T={T}>
        {ordered
          ? 'Drag to reorder — order determines sort weight in views grouped by priority.'
          : `${values.length} ${accentLabel}s · long-press a row to drag, tap to edit.`}
      </SettingsHint>
      <div style={{ background: T.surface,
        borderTop: `1px solid ${T.border}`, borderBottom: `1px solid ${T.border}` }}>
        {values.map((v, i) => (
          <div key={v.id} style={{ padding: '14px 18px',
            borderBottom: i === values.length - 1 ? 'none' : `1px solid ${T.divider}`,
            display: 'flex', alignItems: 'center', gap: 12 }}>
            {ordered && (
              <span style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgFaint, fontSize: 12, width: 16 }}>
                {i + 1}
              </span>
            )}
            <LabelDot T={T} color={v.color} size={18} />
            <div style={{ flex: 1 }}>
              <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 15 }}>{v.name}</div>
              <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginTop: 2, fontSize: 12 }}>
                used by {v.count} {v.count === 1 ? 'item' : 'items'}
              </div>
            </div>
            {ordered && (
              <div style={{ width: 22, color: T.fgFaint, fontSize: 14,
                display: 'flex', flexDirection: 'column', gap: 3, alignItems: 'center' }}>
                <div style={{ width: 14, height: 1.5, background: T.fgFaint, borderRadius: 1 }} />
                <div style={{ width: 14, height: 1.5, background: T.fgFaint, borderRadius: 1 }} />
                <div style={{ width: 14, height: 1.5, background: T.fgFaint, borderRadius: 1 }} />
              </div>
            )}
            <span style={{ color: T.fgFaint, fontSize: 18 }}>›</span>
          </div>
        ))}
      </div>

      {/* live preview of what these look like inline */}
      <div style={{ padding: '20px 20px 6px' }}>
        <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle, letterSpacing: 0.6 }}>
          PREVIEW · ALL CHIPS
        </div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 10 }}>
          {values.map(v => <LabelChip key={v.id} T={T} label={v} />)}
        </div>
      </div>
    </SettingsShell>
  );
}

// ─── Add / Edit label subform ────────────────────────────────

function LabelForm({ T, mode = 'new', axis = 'Tags', name = '', color = 'crimson', usage = 0 }) {
  const c = LABEL_BY_ID[color];
  const hint = mode === 'new'
    ? `Show up in any picker for ${axis}.`
    : `${usage} item${usage === 1 ? '' : 's'} using this ${axis.toLowerCase().replace(/s$/, '')}.`;
  return (
    <SettingsShell T={T}
      title={mode === 'edit' ? `Edit ${axis.toLowerCase().replace(/s$/, '')}` : `New ${axis.toLowerCase().replace(/s$/, '')}`}
      back={mode === 'edit' ? `‹ ${axis}` : 'Cancel'}
      save="Save" primary>

      {/* preview chip — what they're building */}
      <div style={{ background: T.surface, padding: '20px 20px 18px',
        borderBottom: `1px solid ${T.border}`, textAlign: 'center' }}>
        <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle, letterSpacing: 0.6, marginBottom: 14 }}>
          PREVIEW
        </div>
        <div style={{ display: 'inline-flex' }}>
          <LabelChip T={T} label={{ name: name || 'Untitled', color }} size="lg" />
        </div>
      </div>

      {/* name field */}
      <SettingsGroup T={T} label="Name">
        <div style={{ background: T.surface, padding: '14px 20px' }}>
          <div style={{
            ...TYPE.body, fontFamily: FONT,
            color: name ? T.fg : T.fgFaint, fontSize: 18,
            borderBottom: `1.5px solid ${T.borderStrong}`,
            paddingBottom: 6,
          }}>{name || 'e.g. Health'}</div>
        </div>
      </SettingsGroup>

      {/* color picker */}
      <SettingsGroup T={T} label="Color">
        <div style={{ background: T.surface, padding: '16px 20px' }}>
          <ColorPicker T={T} selected={color} />
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
            marginTop: 12, fontSize: 12.5 }}>
            Selected · <span style={{ color: c.hex, fontWeight: 600 }}>{c.name}</span>
          </div>
        </div>
      </SettingsGroup>

      {/* edit-only: usage + delete */}
      {mode === 'edit' && (
        <>
          <SettingsGroup T={T} label="Usage">
            <SettingsRow T={T} label={hint} trailing="›"
              value="See items using this" last />
          </SettingsGroup>
          <SettingsGroup T={T} label={null}>
            <SettingsRow T={T} label="Delete" danger trailing="" last />
          </SettingsGroup>
        </>
      )}

      <SettingsHint T={T}>
        Color is just a label tint — it doesn't affect filtering or
        priority order.
      </SettingsHint>
    </SettingsShell>
  );
}

// ─── Delete-in-use confirm sheet ─────────────────────────────

function DeleteInUseSheet({ T, name = 'Health', count = 8 }) {
  const c = LABEL_BY_ID.crimson;
  return (
    <AppShell T={T} fab={false} tabs={false}>
      {/* dimmed edit form behind */}
      <div style={{ position: 'relative', height: '100%', overflow: 'hidden' }}>
        <div style={{ opacity: 0.4, pointerEvents: 'none' }}>
          <LabelForm T={T} mode="edit" axis="Tags" name={name} color="crimson" usage={count} />
        </div>
        <div style={{ position: 'absolute', inset: 0, background: T.overlay }} />

        <div style={{
          position: 'absolute', left: 0, right: 0, bottom: 0,
          background: T.surface,
          borderTopLeftRadius: R.lg, borderTopRightRadius: R.lg,
          boxShadow: SHADOW.lg, padding: '14px 20px 24px',
        }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 14 }}>
            <div style={{ width: 36, height: 4, borderRadius: 2, background: T.borderStrong }} />
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 12 }}>
            <div style={{ width: 36, height: 36, borderRadius: R.sm,
              background: T.danger + '22', color: T.danger,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 18, fontWeight: 600 }}>!</div>
            <div style={{ flex: 1 }}>
              <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 16 }}>
                Delete <LabelChip T={T} label={{ name, color: 'crimson' }} /> ?
              </div>
            </div>
          </div>

          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgMuted, lineHeight: 1.5, marginBottom: 14 }}>
            <span style={{ color: T.fg, fontWeight: 600 }}>{count} items</span> currently use this tag.
            Deleting will remove the tag from those items — the items
            themselves stay.
          </div>

          {/* peek at affected items */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4,
            background: T.bg, borderRadius: R.sm, padding: '8px 10px', marginBottom: 14,
            border: `1px solid ${T.border}` }}>
            {['Amoxicillin', 'Vitamin D', 'Sumatriptan', 'Topiramate'].map(n => (
              <div key={n} style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgMuted, fontSize: 12.5 }}>
                <span style={{ color: T.fgFaint }}>·</span> {n}
              </div>
            ))}
            <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgFaint, fontSize: 12.5, marginTop: 2 }}>
              + {count - 4} more
            </div>
          </div>

          <div style={{ display: 'flex', gap: 10 }}>
            <div style={{ flex: 1,
              padding: '12px 14px', borderRadius: R.md,
              background: T.surface, border: `1px solid ${T.borderStrong}`,
              textAlign: 'center', ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14 }}>
              Cancel
            </div>
            <div style={{ flex: 1,
              padding: '12px 14px', borderRadius: R.md,
              background: T.danger, color: '#fff',
              textAlign: 'center', ...TYPE.body, fontFamily: FONT, fontWeight: 600, fontSize: 14 }}>
              Delete anyway
            </div>
          </div>
        </div>
      </div>
    </AppShell>
  );
}

// ─── NFC Manage ──────────────────────────────────────────────

function NFCManage({ T }) {
  return (
    <SettingsShell T={T} title="NFC tags" back="‹ Settings" save="+ Add" primary>
      <SettingsHint T={T}>
        Tap-to-log via physical NFC stickers. Bind a sticker to any item.
      </SettingsHint>
      <SettingsGroup T={T} label={`${NFC_TAGS.length} bound`}>
        {NFC_TAGS.map((tag, i) => (
          <div key={tag.id} style={{ padding: '14px 18px',
            borderBottom: i === NFC_TAGS.length - 1 ? 'none' : `1px solid ${T.divider}`,
            display: 'flex', alignItems: 'center', gap: 12 }}>
            <div style={{
              width: 36, height: 36, borderRadius: R.sm,
              background: T.tealSoft, color: T.teal,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 16,
            }}>◉</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14 }}>{tag.item}</div>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 2 }}>
                <span style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgSubtle, fontSize: 11 }}>
                  {tag.uid}
                </span>
              </div>
              <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgFaint,
                marginTop: 2, fontSize: 12 }}>
                last scan {tag.lastSeen} · {tag.surface}
              </div>
            </div>
            <span style={{ color: T.fgFaint, fontSize: 18 }}>›</span>
          </div>
        ))}
      </SettingsGroup>

      <SettingsHint T={T}>
        Lost or unrecognized scans alert you to register.
      </SettingsHint>
    </SettingsShell>
  );
}

// ─── NFC Edit binding ────────────────────────────────────────

function NFCEdit({ T }) {
  return (
    <SettingsShell T={T} title="NFC binding" back="‹ NFC tags" save="Save" primary>
      <SettingsGroup T={T} label="Tag">
        <div style={{ background: T.surface, padding: '14px 20px' }}>
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
            letterSpacing: 0.6, marginBottom: 6 }}>UID</div>
          <div style={{ ...TYPE.mono, fontFamily: MONO, color: T.fg, fontSize: 15 }}>
            04:1A:7B:C2:F9:80
          </div>
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgFaint, marginTop: 4, fontSize: 12 }}>
            Detected when sticker was first scanned. Read-only.
          </div>
        </div>
      </SettingsGroup>

      <SettingsGroup T={T} label="Bound to">
        <SettingsRow T={T}
          glyph="◐" glyphColor={T.amber} glyphBg={T.amberSoft}
          label="Amoxicillin"
          value="Routine + Alertable · 500mg twice daily" trailing="› change" last />
      </SettingsGroup>

      <SettingsGroup T={T} label="Notes">
        <div style={{ background: T.surface, padding: '14px 20px' }}>
          <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14,
            borderBottom: `1.5px solid ${T.borderStrong}`, paddingBottom: 6 }}>
            Pillbox lid
          </div>
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgFaint, marginTop: 4, fontSize: 12 }}>
            Optional. Helps you remember where the sticker lives.
          </div>
        </div>
      </SettingsGroup>

      <SettingsGroup T={T} label={null}>
        <SettingsRow T={T} label="Unbind" danger trailing="" last />
      </SettingsGroup>

      <SettingsHint T={T}>
        Unbinding leaves the sticker physically intact — future scans
        prompt to register it again.
      </SettingsHint>
    </SettingsShell>
  );
}

// ─── Data → Export ───────────────────────────────────────────

function DataExport({ T }) {
  return (
    <SettingsShell T={T} title="Import / export" back="‹ Settings">
      <div style={{ background: T.surface, padding: '24px 20px 20px',
        borderBottom: `1px solid ${T.border}`, textAlign: 'center' }}>
        <div style={{
          width: 64, height: 64, borderRadius: R.lg,
          background: T.tealSoft, color: T.teal,
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 28, marginBottom: 14,
        }}>↗</div>
        <div style={{ ...TYPE.title, fontFamily: FONT, color: T.fg, fontSize: 20 }}>Export all data</div>
        <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle,
          marginTop: 6, lineHeight: 1.5, maxWidth: 300, marginLeft: 'auto', marginRight: 'auto' }}>
          A JSON snapshot of every item, log, label and binding.
          Save it anywhere — text editor, drive, future sync.
        </div>
        <div style={{
          marginTop: 18, padding: '12px 16px', borderRadius: R.md,
          background: T.teal, color: '#fff', display: 'inline-block',
          ...TYPE.body, fontFamily: FONT, fontWeight: 600, fontSize: 15,
        }}>Export now</div>
      </div>

      <SettingsGroup T={T} label="History">
        <SettingsRow T={T} glyph="◷" glyphColor={T.fgMuted}
          label="Last export" value="Never · this is your first" trailing="" />
        <SettingsRow T={T} glyph="#" glyphColor={T.fgMuted}
          label="Size estimate" value="~24 KB · 23 items · 142 logs" trailing="" last />
      </SettingsGroup>

      <SettingsGroup T={T} label="Import">
        <SettingsRow T={T} glyph="↙" glyphColor={T.fgMuted}
          label="Import from JSON" value="Restore a prior export" />
        <SettingsRow T={T} glyph="!" glyphColor={T.amber} glyphBg={T.amberSoft}
          label="Replace local data" value="Wipes current state. Backups first." danger last />
      </SettingsGroup>

      <SettingsHint T={T}>
        Sync to cloud is on the post-M1 roadmap. The export format
        is forward-compatible.
      </SettingsHint>
    </SettingsShell>
  );
}

// ─── Display ─────────────────────────────────────────────────

function DisplaySettings({ T, mode = 'system' }) {
  const themePreview = (bg, fg) => (
    <div style={{ width: 36, height: 24, borderRadius: R.sm,
      background: bg, border: `1px solid ${T.borderStrong}`,
      display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ width: 14, height: 3, background: fg, borderRadius: 1 }} />
    </div>
  );

  return (
    <SettingsShell T={T} title="Display" back="‹ Settings">
      <SettingsGroup T={T} label="Theme">
        <RadioGroup T={T} value={mode} options={[
          { value: 'system', label: 'System', hint: 'Follows phone setting',
            preview: themePreview('linear-gradient(90deg, #f6f8fa 50%, #16202c 50%)', '#888') },
          { value: 'light',  label: 'Light',  hint: 'Paper white',
            preview: themePreview('#f6f8fa', '#0e1a26') },
          { value: 'dark',   label: 'Dark',   hint: 'Slate',
            preview: themePreview('#0e1620', '#e8eef5') },
        ]} />
      </SettingsGroup>

      <SettingsGroup T={T} label="Density">
        <RadioGroup T={T} value="standard" options={[
          { value: 'compact',     label: 'Compact',     hint: '44px rows' },
          { value: 'standard',    label: 'Standard',    hint: '56px rows' },
          { value: 'comfortable', label: 'Comfortable', hint: '68px rows' },
        ]} />
      </SettingsGroup>

      <SettingsGroup T={T} label="Display mode">
        <RadioGroup T={T} value="phone" options={[
          { value: 'phone',   label: 'Phone',         hint: 'Default' },
          { value: 'family',  label: 'Family kiosk',  hint: 'M2 · no-chrome wall display' },
        ]} />
      </SettingsGroup>

      <SettingsHint T={T}>
        Density is per-device, not per-account. Set independently
        on the kitchen tablet.
      </SettingsHint>
    </SettingsShell>
  );
}

// ─── About ───────────────────────────────────────────────────

function AboutScreen({ T }) {
  return (
    <SettingsShell T={T} title="About" back="‹ Settings">
      <div style={{ background: T.surface, padding: '28px 20px 22px',
        borderBottom: `1px solid ${T.border}`, textAlign: 'center' }}>
        <div style={{
          width: 72, height: 72, borderRadius: R.lg,
          background: T.teal, color: '#fff',
          display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
          fontSize: 36, fontFamily: FONT, fontWeight: 600, marginBottom: 14,
        }}>◇</div>
        <div style={{ ...TYPE.title, fontFamily: FONT, color: T.fg, fontSize: 22 }}>TilesApp</div>
        <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginTop: 4 }}>
          Local-first item tracker · M1 preview
        </div>
        <div style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgFaint,
          marginTop: 10, fontSize: 11 }}>
          v0.1.0 · build 2026-05-14 · main · debug
        </div>
      </div>

      <SettingsGroup T={T} label="Resources">
        <SettingsRow T={T} glyph="?" glyphColor={T.fgMuted}
          label="Help" value="Docs · tips · keyboard shortcuts" />
        <SettingsRow T={T} glyph="✉" glyphColor={T.fgMuted}
          label="Send feedback" value="Email the maintainer" />
        <SettingsRow T={T} glyph="◇" glyphColor={T.fgMuted}
          label="Open-source attribution" value="React · SQLite · 17 others" last />
      </SettingsGroup>

      <SettingsGroup T={T} label="Developer">
        <SettingsRow T={T} glyph="▤" glyphColor={T.fgMuted}
          label="Architecture decisions" value="42 ADRs · open in browser" />
        <SettingsRow T={T} glyph="◷" glyphColor={T.fgMuted}
          label="Diagnostic logs" value="Last 7 days" />
        <SettingsRow T={T} glyph="!" glyphColor={T.fgMuted}
          label="Reset preferences" value="Theme, density, drawer state" last />
      </SettingsGroup>

      <SettingsHint T={T}>
        Source on the local handoff. Bug reports welcome.
      </SettingsHint>
    </SettingsShell>
  );
}

Object.assign(window, {
  SettingsShell,
  SettingsTopList, SettingsTopCards,
  LabelsAxisIndex, LabelValuesList,
  LabelForm, DeleteInUseSheet,
  NFCManage, NFCEdit,
  DataExport, DisplaySettings, AboutScreen,
});
