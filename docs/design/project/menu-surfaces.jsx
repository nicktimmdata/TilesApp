// Menu surfaces, shared across all three navigation directions.
// Built to be ADDITIVE to existing tiles-components — does not replace anything.
//
// Three primitive surfaces:
//   <ViewPicker>   list of views (saved filter+display configs from §4)
//   <GlobalMenu>   the gear (⚙) — app-wide utilities
//   <ContextMenu>  the overflow (⋯) — actions for what you're looking at
//
// Each is a "pane" — the directions chose how to present it
// (dropdown, sheet, drawer). Internals are the same.

const VIEW_LIST = [
  { id: 'today',     name: 'Today',         hint: 'Overdue + due today',  hue: 'amber',  pinned: true,  glyph: '◐' },
  { id: 'all',       name: 'All items',     hint: '23 items',             hue: 'slate',  pinned: true,  glyph: '☰' },
  { id: 'habits',    name: 'Habits',        hint: 'recurring_habit',      hue: 'teal',   pinned: true,  glyph: '↻' },
  { id: 'meds',      name: 'Medications',   hint: 'list · 4 items',       hue: 'indigo', pinned: true,  glyph: '☰' },
  { id: 'overdue',   name: 'Overdue',       hint: 'alertable past due',   hue: 'amber',  pinned: false, glyph: '!' },
  { id: 'meals',     name: 'Meal planning', hint: 'module',               hue: 'olive',  pinned: false, glyph: '◇', isModule: true },
  { id: 'chores',    name: 'Chores',        hint: 'module',               hue: 'plum',   pinned: false, glyph: '◇', isModule: true },
];

// Module-led drawer structure. Each module has a home view + nested
// view-list. Drawer opens to modules; tapping a module expands its views.
// "TilesApp core" is the implicit module that holds all top-level views.
const MODULES = [
  { id: 'core',   name: 'TilesApp',      hue: 'slate',  glyph: '◇', views: ['today','all','habits','meds','overdue'] },
  { id: 'meals',  name: 'Meal planning', hue: 'olive',  glyph: '◇', isModule: true, views: ['meals'] },
  { id: 'chores', name: 'Chores',        hue: 'plum',   glyph: '◇', isModule: true, views: ['chores'] },
];

const GLOBAL_GROUPS = [
  { label: 'App', items: [
    { id: 'theme',    name: 'Appearance',     hint: 'Light · density · fonts', glyph: '◐' },
    { id: 'notif',    name: 'Notifications',  hint: 'Quiet hours, channels',   glyph: '◷' },
    { id: 'modules',  name: 'Modules',        hint: 'Enable / disable',        glyph: '▤' },
  ]},
  { label: 'Data', items: [
    { id: 'nfc',      name: 'NFC tags',        hint: '3 registered',           glyph: '◉' },
    { id: 'tags',     name: 'Tags & labels',   hint: 'Folders, priority',      glyph: '#' },
    { id: 'export',   name: 'Import / export', hint: 'JSON snapshot',          glyph: '↗' },
  ]},
  { label: 'About', items: [
    { id: 'help',     name: 'Help',            hint: '',                        glyph: '?' },
    { id: 'about',    name: 'About TilesApp',  hint: 'v0.1 · local',            glyph: '◇' },
  ]},
];

// Context menu varies by what view you're looking at — these are examples
// the directions cycle through to show how it adapts.
const CONTEXT_MENUS = {
  today: {
    title: 'Today',
    sections: [
      { label: 'View', items: [
        { id: 'sort',    name: 'Sort',         hint: 'Recency',     glyph: '⇅' },
        { id: 'group',   name: 'Group by',     hint: 'None',        glyph: '⊞' },
        { id: 'density', name: 'Density',      hint: 'Standard',    glyph: '☰' },
        { id: 'filter',  name: 'Filter',       hint: '2 active',    glyph: '⌽' },
      ]},
      { label: 'This view', items: [
        { id: 'save',    name: 'Save as new view', glyph: '☆' },
        { id: 'share',   name: 'Export view',      glyph: '↗' },
      ]},
    ],
  },
  meds: {
    title: 'Medications',
    sections: [
      { label: 'View', items: [
        { id: 'sort',    name: 'Sort',         hint: 'Manual',      glyph: '⇅' },
        { id: 'density', name: 'Density',      hint: 'Comfortable', glyph: '☰' },
      ]},
      { label: 'This list', items: [
        { id: 'add',     name: 'Add items to list', glyph: '+' },
        { id: 'reorder', name: 'Reorder',           glyph: '⇕' },
        { id: 'edit',    name: 'Edit list',         glyph: '✎' },
        { id: 'archive', name: 'Archive list',      glyph: '⊘' },
      ]},
    ],
  },
  meals: {
    title: 'Meal planning',
    settingsTarget: 'Meal planning settings',
    sections: [
      { label: 'View', items: [
        { id: 'week',    name: 'Week view',     hint: 'On',          glyph: '▦' },
        { id: 'people',  name: 'Filter people', hint: 'All',         glyph: '◎' },
      ]},
      { label: 'Meal planning', items: [
        { id: 'recipe',  name: 'Upload recipe',  glyph: '↑' },
        { id: 'plan',    name: 'Plan next week', glyph: '◐' },
        { id: 'shop',    name: 'Shopping list',  glyph: '☰' },
      ]},
    ],
  },
};

// ── ViewPicker ─────────────────────────────────────────────────
function ViewPicker({ T, active='today', compact=false, onItem }) {
  const pinned = VIEW_LIST.filter(v => v.pinned);
  const more   = VIEW_LIST.filter(v => !v.pinned);
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
      <MenuLabel T={T}>Pinned views</MenuLabel>
      {pinned.map(v => <ViewRow key={v.id} T={T} v={v} active={v.id === active} onClick={() => onItem?.(v)} />)}
      <MenuLabel T={T}>More</MenuLabel>
      {more.map(v => <ViewRow key={v.id} T={T} v={v} active={v.id === active} onClick={() => onItem?.(v)} />)}
      <MenuFooter T={T}>
        <span>＋ New view from current</span>
        <span style={{ color: T.fgFaint }}>Manage…</span>
      </MenuFooter>
    </div>
  );
}

function ViewRow({ T, v, active, onClick }) {
  const hue = T[v.hue] || T.slate;
  return (
    <div onClick={onClick} style={{
      display: 'flex', alignItems: 'center', gap: 12,
      padding: '11px 16px', cursor: 'pointer',
      background: active ? T.surface2 : 'transparent',
    }}>
      <div style={{ width: 22, height: 22, borderRadius: R.sm,
        background: hue + '22', color: hue,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        fontSize: 13, fontWeight: 500, flexShrink: 0 }}>{v.glyph}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14,
          fontWeight: active ? 600 : 500 }}>{v.name}</div>
        {v.hint && <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12 }}>{v.hint}</div>}
      </div>
      {v.isModule && <span style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgFaint }}>MODULE</span>}
      {active && <div style={{ width: 6, height: 6, borderRadius: 3, background: hue }} />}
    </div>
  );
}

// ── GlobalMenu (the gear) ──────────────────────────────────────
function GlobalMenu({ T }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      {GLOBAL_GROUPS.map(g => (
        <React.Fragment key={g.label}>
          <MenuLabel T={T}>{g.label}</MenuLabel>
          {g.items.map(it => (
            <div key={it.id} style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '12px 16px', borderBottom: `1px solid ${T.divider}`,
            }}>
              <div style={{ width: 22, height: 22, borderRadius: R.sm,
                background: T.surface2, color: T.fgSubtle,
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 13, flexShrink: 0 }}>{it.glyph}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14 }}>{it.name}</div>
                {it.hint && <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12 }}>{it.hint}</div>}
              </div>
              <span style={{ color: T.fgFaint, fontSize: 18 }}>›</span>
            </div>
          ))}
        </React.Fragment>
      ))}
    </div>
  );
}

// ── ContextMenu (the overflow) ─────────────────────────────────
// Has its own settings ⚙ icon when the context is module-scoped. The host
// (a direction) is responsible for handling onSettings — typically by
// closing the popover and pushing a fullscreen settings page.
function ContextMenu({ T, ctx='today', onSettings }) {
  const menu = CONTEXT_MENUS[ctx] || CONTEXT_MENUS.today;
  return (
    <div style={{ display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '12px 16px 6px', display: 'flex', alignItems: 'flex-start', gap: 8 }}>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgFaint }}>OPTIONS FOR</div>
          <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 15, fontWeight: 600 }}>{menu.title}</div>
        </div>
        {menu.settingsTarget && (
          <div onClick={() => onSettings?.(menu)} style={{
            width: 28, height: 28, borderRadius: R.pill, cursor: 'pointer',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
            background: T.surface2, color: T.fgSubtle, fontSize: 14, flexShrink: 0,
          }} title={menu.settingsTarget}>⚙</div>
        )}
      </div>
      {menu.sections.map((sec, i) => (
        <React.Fragment key={i}>
          <MenuLabel T={T}>{sec.label}</MenuLabel>
          {sec.items.map(it => (
            <div key={it.id} style={{
              display: 'flex', alignItems: 'center', gap: 12,
              padding: '11px 16px', borderBottom: `1px solid ${T.divider}`,
            }}>
              <div style={{ width: 22, color: T.fgSubtle, fontSize: 14, textAlign: 'center', flexShrink: 0 }}>{it.glyph}</div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14 }}>{it.name}</div>
              </div>
              {it.hint && <span style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgFaint, fontSize: 12 }}>{it.hint}</span>}
            </div>
          ))}
        </React.Fragment>
      ))}
    </div>
  );
}

function MenuLabel({ T, children }) {
  return (
    <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgFaint,
      padding: '14px 16px 6px', letterSpacing: 0.6 }}>
      {String(children).toUpperCase()}
    </div>
  );
}

// Fullscreen page rendered as an overlay on top of the phone screen.
// Reached from a module ⋯ menu's ⚙ icon. Top app bar has a back chevron and
// breadcrumb showing this page also lives under Global Settings.
function ContextSettingsPane({ T, menu, onBack }) {
  const groups = MODULE_SETTINGS[menu.title] || MODULE_SETTINGS._default;
  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 60,
      background: T.bg, display: 'flex', flexDirection: 'column' }}>
      <div style={{ padding: '10px 8px 12px', display: 'flex', alignItems: 'center', gap: 6,
        borderBottom: `1px solid ${T.border}`, background: T.surface }}>
        <div onClick={onBack} style={{
          width: 36, height: 36, borderRadius: R.pill, cursor: 'pointer',
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          color: T.fgSubtle, fontSize: 20,
        }}>‹</div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgFaint,
            display: 'flex', alignItems: 'center', gap: 4 }}>
            <span style={{ color: T.teal, cursor: 'pointer' }}>GLOBAL SETTINGS</span>
            <span style={{ color: T.fgFaint }}>›</span>
            <span style={{ color: T.fgSubtle }}>{menu.title.toUpperCase()}</span>
          </div>
        </div>
      </div>
      <div style={{ flex: 1, overflow: 'auto' }}>
        {groups.map((g, gi) => (
          <React.Fragment key={gi}>
            <MenuLabel T={T}>{g.label}</MenuLabel>
            <div style={{ background: T.surface, borderTop: `1px solid ${T.border}`,
              borderBottom: `1px solid ${T.border}` }}>
              {g.items.map(it => (
                <div key={it.id} style={{
                  display: 'flex', alignItems: 'center', gap: 12,
                  padding: '14px 16px', borderBottom: `1px solid ${T.divider}`,
                }}>
                  <div style={{ width: 24, height: 24, borderRadius: R.sm,
                    background: T.surface2, color: T.fgSubtle,
                    display: 'flex', alignItems: 'center', justifyContent: 'center',
                    fontSize: 13, flexShrink: 0 }}>{it.glyph}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg, fontSize: 14 }}>{it.name}</div>
                    {it.hint && <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, fontSize: 12 }}>{it.hint}</div>}
                  </div>
                  <span style={{ color: T.fgFaint, fontSize: 18 }}>›</span>
                </div>
              ))}
            </div>
          </React.Fragment>
        ))}
      </div>
    </div>
  );
}

const MODULE_SETTINGS = {
  'Meal planning': [
    { label: 'Plan', items: [
      { id: 'week',     name: 'Week starts on',     hint: 'Monday',     glyph: '▦' },
      { id: 'horizon',  name: 'Planning horizon',   hint: '2 weeks',    glyph: '◐' },
      { id: 'people',   name: 'Default diners',     hint: 'Everyone',   glyph: '◎' },
    ]},
    { label: 'Recipes', items: [
      { id: 'units',    name: 'Units',              hint: 'Metric',     glyph: '#' },
      { id: 'diet',     name: 'Dietary filters',    hint: 'None',       glyph: '⌽' },
      { id: 'sources',  name: 'Recipe sources',     hint: '3 sites',    glyph: '↗' },
    ]},
    { label: 'Shopping list', items: [
      { id: 'store',    name: 'Default store',      hint: 'Not set',    glyph: '☰' },
      { id: 'rollover', name: 'Roll over unbought', hint: 'On',         glyph: '↻' },
    ]},
  ],
  _default: [
    { label: 'Module', items: [
      { id: 'enabled', name: 'Enabled', hint: 'On', glyph: '◐' },
    ]},
  ],
};

function MenuFooter({ T, children }) {
  return (
    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center',
      padding: '14px 16px 16px', borderTop: `1px solid ${T.border}`,
      ...TYPE.body, fontFamily: FONT, color: T.teal, fontSize: 13, fontWeight: 600,
      marginTop: 8 }}>
      {children}
    </div>
  );
}

// ── Sheet / Popover chrome ─────────────────────────────────────
function BottomSheet({ T, title, onClose, children, height = 540 }) {
  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 50 }}>
      <div style={{ position: 'absolute', inset: 0, background: T.overlay }} onClick={onClose} />
      <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0,
        background: T.surface, borderTopLeftRadius: R.lg, borderTopRightRadius: R.lg,
        boxShadow: SHADOW.lg, maxHeight: height, display: 'flex', flexDirection: 'column' }}>
        <div style={{ padding: '8px 0 0', display: 'flex', justifyContent: 'center' }}>
          <div style={{ width: 36, height: 4, background: T.borderStrong, borderRadius: 2 }} />
        </div>
        {title && (
          <div style={{ padding: '10px 16px 4px', display: 'flex', alignItems: 'center' }}>
            <div style={{ ...TYPE.h2, fontFamily: FONT, color: T.fg, flex: 1 }}>{title}</div>
            <span onClick={onClose} style={{ color: T.fgSubtle, fontSize: 20, cursor: 'pointer' }}>×</span>
          </div>
        )}
        <div style={{ flex: 1, overflow: 'auto' }}>{children}</div>
      </div>
    </div>
  );
}

function Popover({ T, anchor='top-left', onClose, children, width = 280 }) {
  const pos = {
    'top-left':  { top: 56, left: 12 },
    'top-right': { top: 56, right: 12 },
  }[anchor] || { top: 56, left: 12 };
  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 50 }}>
      <div style={{ position: 'absolute', inset: 0 }} onClick={onClose} />
      <div style={{ position: 'absolute', ...pos, width,
        background: T.surface, borderRadius: R.md, boxShadow: SHADOW.lg,
        border: `1px solid ${T.border}`, overflow: 'hidden',
        maxHeight: 480, display: 'flex', flexDirection: 'column' }}>
        <div style={{ overflow: 'auto' }}>{children}</div>
      </div>
    </div>
  );
}

function Drawer({ T, onClose, children, width = 320 }) {
  return (
    <div style={{ position: 'absolute', inset: 0, zIndex: 50 }}>
      <div style={{ position: 'absolute', inset: 0, background: T.overlay }} onClick={onClose} />
      <div style={{ position: 'absolute', top: 0, bottom: 0, left: 0, width,
        background: T.surface, boxShadow: SHADOW.lg, display: 'flex', flexDirection: 'column' }}>
        {children}
      </div>
    </div>
  );
}

Object.assign(window, {
  ViewPicker, GlobalMenu, ContextMenu, ContextSettingsPane,
  BottomSheet, Popover, Drawer,
  MenuLabel, MenuFooter,
  VIEW_LIST, GLOBAL_GROUPS, CONTEXT_MENUS, MODULES,
});
