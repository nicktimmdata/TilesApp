// Shared screens for the three nav directions.
// Each direction differs only in HEADER + how the ViewPicker is presented.
// Body content (the dashboard rows) is the same.

const { useState: useStateMS } = React;

// A simple body that mimics a dashboard view. Intentionally minimal
// so we can focus eyes on the chrome.
function MenuBody({ T, view='today', moduleHome=false }) {
  const ids = view === 'meds'   ? ['i2','i3']
            : view === 'habits' ? ['i1','i2','i3','i4']
            : view === 'all'    ? ['i1','i2','i3','i5','i6','i7','i12']
            :                     TODAY_IDS;
  if (moduleHome) return <ModuleHomeBody T={T} />;
  return (
    <div style={{ padding: 12, overflow: 'auto', height: '100%', boxSizing: 'border-box' }}>
      <div style={{ background: T.surface, borderRadius: R.md, border: `1px solid ${T.border}`, overflow: 'hidden' }}>
        {ids.slice(0,7).map(id => {
          const item = findItem(id);
          if (!item) return null;
          return <Row key={id} T={T} item={item} />;
        })}
      </div>
    </div>
  );
}

// Module home (e.g. Meal Planning) — different content than a list view,
// to demonstrate that "modules" feel like their own section.
function ModuleHomeBody({ T }) {
  const hue = T.olive;
  return (
    <div style={{ padding: 12, overflow: 'auto', height: '100%', boxSizing: 'border-box' }}>
      <div style={{ background: T.surface, borderRadius: R.md, border: `1px solid ${T.border}`,
        padding: 14, marginBottom: 10 }}>
        <div style={{ ...TYPE.micro, fontFamily: FONT, color: hue }}>THIS WEEK</div>
        <div style={{ ...TYPE.title, fontFamily: FONT, color: T.fg, fontSize: 22, marginTop: 2 }}>Meal plan</div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', gap: 4, marginTop: 12 }}>
          {['M','T','W','T','F','S','S'].map((d, i) => (
            <div key={i} style={{ aspectRatio: '1/1.4', background: i < 3 ? hue + '22' : T.surface2,
              borderRadius: R.sm, padding: 6, ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle }}>
              {d}
            </div>
          ))}
        </div>
      </div>
      <div style={{ background: T.surface, borderRadius: R.md, border: `1px solid ${T.border}`, overflow: 'hidden' }}>
        <ModuleRow T={T} title="Upload recipe"  hint="Drag, paste URL, or scan" hue={hue} glyph="↑" />
        <ModuleRow T={T} title="Shopping list"  hint="14 items"                 hue={hue} glyph="☰" />
        <ModuleRow T={T} title="Saved recipes"  hint="32"                       hue={hue} glyph="◇" />
      </div>
    </div>
  );
}

function ModuleRow({ T, title, hint, hue, glyph }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12,
      padding: '14px 14px', borderBottom: `1px solid ${T.divider}` }}>
      <div style={{ width: 28, height: 28, borderRadius: R.sm, background: hue + '22', color: hue,
        display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14 }}>{glyph}</div>
      <div style={{ flex: 1 }}>
        <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14 }}>{title}</div>
        <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12 }}>{hint}</div>
      </div>
      <span style={{ color: T.fgFaint, fontSize: 18 }}>›</span>
    </div>
  );
}

// Common header utilities — gear, overflow, FAB
function HeaderIcon({ T, glyph, onClick, active }) {
  return (
    <div onClick={onClick} style={{
      width: 36, height: 36, borderRadius: R.pill, cursor: 'pointer',
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: active ? T.surface2 : 'transparent',
      color: T.fgSubtle, fontSize: 18,
    }}>{glyph}</div>
  );
}

// FAB whose primary action depends on view context.
// "Today" / dashboard → +Item is primary, but "Add NFC" + "Scan" available if expanded.
// In a list view → +Add to list is primary.
// In a module home → primary is module-specific.
function ContextFab({ T, view='today' }) {
  const map = {
    today:  { glyph: '+', label: 'New item',          hue: T.teal },
    all:    { glyph: '+', label: 'New item',          hue: T.teal },
    meds:   { glyph: '+', label: 'Add to list',       hue: T.indigo },
    habits: { glyph: '+', label: 'New habit',         hue: T.teal },
    meals:  { glyph: '↑', label: 'Upload recipe',     hue: T.olive },
  };
  const c = map[view] || map.today;
  return (
    <div style={{ position: 'absolute', right: 16, bottom: 16, display: 'flex', alignItems: 'center', gap: 8 }}>
      <div style={{
        background: c.hue, color: '#fff', borderRadius: R.pill,
        padding: '12px 18px', boxShadow: SHADOW.md,
        ...TYPE.body, fontFamily: FONT, fontSize: 14, fontWeight: 600,
        display: 'flex', alignItems: 'center', gap: 8,
      }}>
        <span style={{ fontSize: 18, lineHeight: 1 }}>{c.glyph}</span>
        {c.label}
      </div>
    </div>
  );
}

Object.assign(window, { MenuBody, ModuleHomeBody, HeaderIcon, ContextFab });
