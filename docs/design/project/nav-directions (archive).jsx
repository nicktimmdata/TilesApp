// Three navigation directions for TilesApp menus.
// Each direction is a self-contained phone screen that wires the same
// MenuBody + menu surfaces in a different chrome.

const { useState: useStateND } = React;

const ACTIVE_VIEW_META = (id) => VIEW_LIST.find(v => v.id === id) || VIEW_LIST[0];

// ── Direction A: Header dropdown ───────────────────────────────
// Tap current view name to open a dropdown of views.
// Gear at top-right → global popover. ⋯ → context popover.
// Pros: classic Android, low chrome, view name doubles as title.
function DirA({ T, initial='today', stateKey='today' }) {
  const [view, setView] = useStateND(initial);
  const [open, setOpen] = useStateND(null); // 'views' | 'global' | 'context'
  const [settingsMenu, setSettingsMenu] = useStateND(null);
  const v = ACTIVE_VIEW_META(view);
  const isModule = v.isModule;

  return (
    <div style={{ position: 'relative', height: '100%', background: T.bg, color: T.fg,
      fontFamily: FONT, display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '12px 8px', display: 'flex', alignItems: 'center', gap: 4,
        borderBottom: `1px solid ${T.border}`, background: T.surface }}>
        <div onClick={() => setOpen('views')} style={{
          flex: 1, display: 'flex', alignItems: 'center', gap: 8,
          padding: '6px 10px', borderRadius: R.md, cursor: 'pointer',
          background: open === 'views' ? T.surface2 : 'transparent',
        }}>
          <div style={{ width: 8, height: 8, borderRadius: 4, background: T[v.hue] }} />
          <div style={{ ...TYPE.h2, fontFamily: FONT, color: T.fg }}>{v.name}</div>
          <span style={{ color: T.fgSubtle, fontSize: 14 }}>▾</span>
        </div>
        <HeaderIcon T={T} glyph="⌕" />
        <HeaderIcon T={T} glyph="⋯" active={open === 'context'} onClick={() => setOpen('context')} />
        <HeaderIcon T={T} glyph="⚙" active={open === 'global'} onClick={() => setOpen('global')} />
      </div>

      <div style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
        <MenuBody T={T} view={view} moduleHome={isModule} />
        <ContextFab T={T} view={view} />
      </div>

      {open === 'views' && (
        <Popover T={T} anchor="top-left" width={300} onClose={() => setOpen(null)}>
          <ViewPicker T={T} active={view} onItem={(x) => { setView(x.id); setOpen(null); }} />
        </Popover>
      )}
      {open === 'global' && (
        <Popover T={T} anchor="top-right" width={280} onClose={() => setOpen(null)}>
          <GlobalMenu T={T} />
        </Popover>
      )}
      {open === 'context' && (
        <Popover T={T} anchor="top-right" width={280} onClose={() => setOpen(null)}>
          <ContextMenu T={T} ctx={view} onSettings={(m) => { setOpen(null); setSettingsMenu(m); }} />
        </Popover>
      )}
      {settingsMenu && (
        <ContextSettingsPane T={T} menu={settingsMenu} onBack={() => setSettingsMenu(null)} />
      )}
    </div>
  );
}

// ── Direction B: Chip strip ────────────────────────────────────
// Horizontal scrolling chips at top — switching views is one tap.
// Long-press a chip → edit/pin. Header has gear + ⋯ as icons.
// Pros: fastest switching, view always visible, no drilling.
// Cons: limited horizontal real estate; "⋯ More" chip pulls overflow.
function DirB({ T, initial='today' }) {
  const [view, setView] = useStateND(initial);
  const [open, setOpen] = useStateND(null); // 'global' | 'context' | 'morechips'
  const [settingsMenu, setSettingsMenu] = useStateND(null);
  const v = ACTIVE_VIEW_META(view);
  const isModule = v.isModule;
  const chips = VIEW_LIST.filter(x => x.pinned);

  return (
    <div style={{ position: 'relative', height: '100%', background: T.bg, color: T.fg,
      fontFamily: FONT, display: 'flex', flexDirection: 'column' }}>
      <div style={{ background: T.surface, borderBottom: `1px solid ${T.border}` }}>
        <div style={{ padding: '12px 8px 4px', display: 'flex', alignItems: 'center', gap: 4 }}>
          <div style={{ ...TYPE.title, fontFamily: FONT, color: T.fg, fontSize: 20, flex: 1, paddingLeft: 8 }}>
            TilesApp
          </div>
          <HeaderIcon T={T} glyph="⌕" />
          <HeaderIcon T={T} glyph="⋯" active={open === 'context'} onClick={() => setOpen('context')} />
          <HeaderIcon T={T} glyph="⚙" active={open === 'global'} onClick={() => setOpen('global')} />
        </div>
        <div style={{ display: 'flex', gap: 6, padding: '6px 12px 10px', overflowX: 'auto' }}>
          {chips.map(c => {
            const on = c.id === view;
            return (
              <div key={c.id} onClick={() => setView(c.id)} style={{
                padding: '7px 12px', borderRadius: R.pill, cursor: 'pointer',
                background: on ? T.fg : T.surface2,
                color: on ? T.surface : T.fgMuted,
                border: `1px solid ${on ? T.fg : T.border}`,
                ...TYPE.caption, fontFamily: FONT, fontSize: 13, fontWeight: 600,
                whiteSpace: 'nowrap', display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0,
              }}>
                <div style={{ width: 6, height: 6, borderRadius: 3, background: on ? T[c.hue] : T[c.hue] }} />
                {c.name}
              </div>
            );
          })}
          <div onClick={() => setOpen('morechips')} style={{
            padding: '7px 12px', borderRadius: R.pill, cursor: 'pointer',
            background: T.surface2, color: T.fgSubtle, border: `1px solid ${T.border}`,
            ...TYPE.caption, fontFamily: FONT, fontSize: 13, fontWeight: 600,
            whiteSpace: 'nowrap', flexShrink: 0,
          }}>＋ More</div>
        </div>
      </div>

      <div style={{ flex: 1, overflow: 'hidden', position: 'relative' }}>
        <MenuBody T={T} view={view} moduleHome={isModule} />
        <ContextFab T={T} view={view} />
      </div>

      {open === 'global' && (
        <Popover T={T} anchor="top-right" width={280} onClose={() => setOpen(null)}>
          <GlobalMenu T={T} />
        </Popover>
      )}
      {open === 'context' && (
        <Popover T={T} anchor="top-right" width={280} onClose={() => setOpen(null)}>
          <ContextMenu T={T} ctx={view} onSettings={(m) => { setOpen(null); setSettingsMenu(m); }} />
        </Popover>
      )}
      {open === 'morechips' && (
        <BottomSheet T={T} title="All views" onClose={() => setOpen(null)}>
          <ViewPicker T={T} active={view} onItem={(x) => { setView(x.id); setOpen(null); }} />
        </BottomSheet>
      )}
      {settingsMenu && (
        <ContextSettingsPane T={T} menu={settingsMenu} onBack={() => setSettingsMenu(null)} />
      )}
    </div>
  );
}

// ── Direction C: Drawer ────────────────────────────────────────
// Hamburger / left-edge swipe → drawer.
// Drawer is MODULE-LED: top-level rows are modules; tap to expand
// and reveal that module's views. The default module (TilesApp core)
// expands by default. Best for the modules growth story.
function DirC({ T, initial='today' }) {
  const [view, setView] = useStateND(initial);
  const [open, setOpen] = useStateND(null); // 'drawer' | 'context' | 'global'
  const [settingsMenu, setSettingsMenu] = useStateND(null);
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

// ── Module nav (drawer body) ───────────────────────────────────
// Modules at top, expandable to show their views.
function ModuleNav({ T, active, onPick }) {
  // Default expanded: the module that contains the active view, plus 'core'.
  const [expanded, setExpanded] = useStateND(() => {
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

// ── A standalone "menu surfaces" reference card — shows the
// three primitive menus side by side at full size, regardless of which
// direction wraps them.
function MenuPrimitivesRef({ T }) {
  return (
    <div style={{ background: T.bg, height: '100%', overflow: 'auto', padding: 16,
      fontFamily: FONT, color: T.fg, boxSizing: 'border-box' }}>
      <div style={{ ...TYPE.title, fontFamily: FONT, fontSize: 22 }}>Menu primitives</div>
      <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginBottom: 14 }}>
        Three reusable surfaces. Directions differ only in how they're presented.
      </div>

      <RefCard T={T} label="View picker" hint="Top-level navigation. Saved filter+display configs (CONTEXT.md §4 views).">
        <ViewPicker T={T} active="today" />
      </RefCard>

      <RefCard T={T} label="Global menu (⚙)" hint="App-wide. Same regardless of view. Grows by appending sections.">
        <GlobalMenu T={T} />
      </RefCard>

      <RefCard T={T} label="Context menu (⋯)" hint="Tied to current view. Items adapt; structure does not.">
        <ContextMenu T={T} ctx="today" />
      </RefCard>
    </div>
  );
}

function RefCard({ T, label, hint, children }) {
  return (
    <div style={{ marginBottom: 16 }}>
      <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle, marginBottom: 4 }}>
        {label.toUpperCase()}
      </div>
      <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginBottom: 8 }}>{hint}</div>
      <div style={{ background: T.surface, border: `1px solid ${T.border}`,
        borderRadius: R.md, overflow: 'hidden' }}>
        {children}
      </div>
    </div>
  );
}

Object.assign(window, { DirA, DirB, DirC, MenuPrimitivesRef, ModuleNav });
