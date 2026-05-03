// Navigation chrome for TilesApp — Direction C (drawer).
// Hamburger / left-edge swipe → drawer. Drawer is MODULE-LED:
// top-level rows are modules; tap to expand and reveal that module's views.
// The module containing the active view is expanded by default.
// Global ⚙ lives in the drawer header. ⌕ search and ⋯ context stay in the app header.

const { useState: useStateNV } = React;

const ACTIVE_VIEW_META = (id) => VIEW_LIST.find(v => v.id === id) || VIEW_LIST[0];

// ── Direction C: Drawer ────────────────────────────────────────
function DirC({ T, initial='today' }) {
  const [view, setView] = useStateNV(initial);
  const [open, setOpen] = useStateNV(null); // 'drawer' | 'context' | 'global'
  const [settingsMenu, setSettingsMenu] = useStateNV(null);
  const v = ACTIVE_VIEW_META(view);
  const isModule = v.isModule;

  return (
    <div style={{ position: 'relative', height: '100%', background: T.bg, color: T.fg,
      fontFamily: FONT, display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '12px 8px', display: 'flex', alignItems: 'center', gap: 4,
        borderBottom: `1px solid ${T.border}`, background: T.surface }}>
        <HeaderIcon T={T} glyph="☰" onClick={() => setOpen('drawer')} />
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', gap: 8, paddingLeft: 4 }}>
          <div style={{ width: 8, height: 8, borderRadius: 4, background: T[v.hue] }} />
          <div style={{ ...TYPE.h2, fontFamily: FONT, color: T.fg }}>{v.name}</div>
          {isModule && <span style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgFaint }}>MODULE</span>}
        </div>
        <HeaderIcon T={T} glyph="⌕" />
        <HeaderIcon T={T} glyph="⋯" active={open === 'context'} onClick={() => setOpen('context')} />
      </div>

      <div style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
        <MenuBody T={T} view={view} moduleHome={isModule} />
        <ContextFab T={T} view={view} />
      </div>

      {open === 'context' && (
        <Popover T={T} anchor="top-right" width={280} onClose={() => setOpen(null)}>
          <ContextMenu T={T} ctx={view} onSettings={(m) => { setOpen(null); setSettingsMenu(m); }} />
        </Popover>
      )}
      {open === 'global' && (
        <Popover T={T} anchor="top-right" width={280} onClose={() => setOpen(null)}>
          <GlobalMenu T={T} />
        </Popover>
      )}
      {settingsMenu && (
        <ContextSettingsPane T={T} menu={settingsMenu} onBack={() => setSettingsMenu(null)} />
      )}
      {open === 'drawer' && (
        <Drawer T={T} onClose={() => setOpen(null)}>
          <div style={{ padding: '20px 16px 12px', borderBottom: `1px solid ${T.border}`,
            display: 'flex', alignItems: 'flex-start', gap: 8 }}>
            <div style={{ flex: 1 }}>
              <div style={{ ...TYPE.title, fontFamily: FONT, color: T.fg, fontSize: 20 }}>TilesApp</div>
              <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle }}>local · v0.1</div>
            </div>
            <HeaderIcon T={T} glyph="⚙" />
          </div>
          <div style={{ flex: 1, overflow: 'auto' }}>
            <MenuLabel T={T}>Modules</MenuLabel>
            <ModuleNav T={T} active={view} onPick={(id) => { setView(id); setOpen(null); }} />
          </div>
          <div style={{ borderTop: `1px solid ${T.border}`, padding: '8px 0' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px', cursor: 'pointer' }}>
              <span style={{ color: T.fgSubtle, fontSize: 16, width: 22, textAlign: 'center' }}>＋</span>
              <span style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14, flex: 1 }}>Browse modules</span>
              <span style={{ color: T.fgFaint, fontSize: 18 }}>›</span>
            </div>
          </div>
        </Drawer>
      )}
    </div>
  );
}

// Pre-opened variant for stable artboards (don't depend on click state).
function DirCOpen({ T, pane, view='today' }) {
  return (
    <div style={{ position: 'relative', height: '100%' }}>
      <DirC T={T} initial={view} />
      <ForcedC T={T} pane={pane} view={view} />
    </div>
  );
}

function ForcedC({ T, pane, view }) {
  if (pane === 'global')  return <Popover T={T} anchor="top-right" width={280}><GlobalMenu T={T} /></Popover>;
  if (pane === 'context') return <Popover T={T} anchor="top-right" width={280}><ContextMenu T={T} ctx={view} /></Popover>;
  if (pane === 'context-settings') {
    const menu = CONTEXT_MENUS[view] || CONTEXT_MENUS.today;
    return <ContextSettingsPane T={T} menu={menu} />;
  }
  if (pane === 'drawer') return (
    <Drawer T={T}>
      <div style={{ padding: '20px 16px 12px', borderBottom: `1px solid ${T.border}`,
        display: 'flex', alignItems: 'flex-start', gap: 8 }}>
        <div style={{ flex: 1 }}>
          <div style={{ ...TYPE.title, fontFamily: FONT, color: T.fg, fontSize: 20 }}>TilesApp</div>
          <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle }}>local · v0.1</div>
        </div>
        <div style={{ width: 36, height: 36, borderRadius: 999,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: T.fgSubtle, fontSize: 18 }}>⚙</div>
      </div>
      <div style={{ flex: 1, overflow: 'auto' }}>
        <MenuLabel T={T}>Modules</MenuLabel>
        <ModuleNav T={T} active={view} />
      </div>
      <div style={{ borderTop: `1px solid ${T.border}`, padding: '8px 0' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 16px' }}>
          <span style={{ color: T.fgSubtle, fontSize: 16, width: 22, textAlign: 'center' }}>＋</span>
          <span style={{ fontFamily: FONT, color: T.fg, fontSize: 14, flex: 1 }}>Browse modules</span>
          <span style={{ color: T.fgFaint, fontSize: 18 }}>›</span>
        </div>
      </div>
    </Drawer>
  );
  return null;
}

// ── Module nav (drawer body) ───────────────────────────────────
// Modules at top, expandable to show their views.
function ModuleNav({ T, active, onPick }) {
  const [expanded, setExpanded] = useStateNV(() => {
    const containing = MODULES.find(m => m.views.includes(active));
    return new Set([containing ? containing.id : 'core']);
  });
  const toggle = (id) => {
    const next = new Set(expanded);
    next.has(id) ? next.delete(id) : next.add(id);
    setExpanded(next);
  };
  return (
    <div>
      {MODULES.map(m => {
        const isOpen = expanded.has(m.id);
        const moduleHue = T[m.hue] || T.slate;
        const containsActive = m.views.includes(active);
        return (
          <div key={m.id}>
            <div onClick={() => toggle(m.id)} style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '12px 16px', cursor: 'pointer',
              background: containsActive && !isOpen ? T.surface2 : 'transparent',
            }}>
              <div style={{ width: 22, height: 22, borderRadius: R.sm,
                background: moduleHue + '22', color: moduleHue,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 13, flexShrink: 0 }}>{m.glyph}</div>
              <div style={{ flex: 1, ...TYPE.body, fontFamily: FONT, color: T.fg,
                fontSize: 14, fontWeight: 600 }}>{m.name}</div>
              <span style={{ color: T.fgFaint, fontSize: 12, transition: 'transform 0.15s',
                transform: isOpen ? 'rotate(90deg)' : 'rotate(0deg)' }}>›</span>
            </div>
            {isOpen && m.views.map(vid => {
              const vw = VIEW_LIST.find(x => x.id === vid);
              if (!vw) return null;
              const isActive = vid === active;
              const hue = T[vw.hue] || T.slate;
              return (
                <div key={vid} onClick={() => onPick?.(vid)} style={{
                  display: 'flex', alignItems: 'center', gap: 10,
                  padding: '9px 16px 9px 50px', cursor: 'pointer',
                  background: isActive ? T.surface2 : 'transparent',
                }}>
                  <div style={{ width: 14, color: hue, fontSize: 12, textAlign: 'center' }}>{vw.glyph}</div>
                  <div style={{ flex: 1, ...TYPE.body, fontFamily: FONT,
                    color: T.fg, fontSize: 13.5,
                    fontWeight: isActive ? 600 : 500 }}>{vw.name}</div>
                  {vw.hint && <span style={{ ...TYPE.caption, fontFamily: FONT,
                    color: T.fgFaint, fontSize: 11 }}>{vw.hint}</span>}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

Object.assign(window, { DirC, DirCOpen, ModuleNav });
