// Foundation artboards — colors, type, behavior swatches.

function Foundations({ T, dark }) {
  return (
    <div style={{ background: T.bg, color: T.fg, fontFamily: FONT, padding: 20, height: '100%', overflow: 'auto', boxSizing: 'border-box' }}>
      <div style={{ ...TYPE.title, fontFamily: FONT, color: T.fg }}>TilesApp · Foundations</div>
      <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginBottom: 20 }}>
        {dark ? 'Dark' : 'Light'} mode tokens
      </div>

      {/* Surfaces */}
      <SectionTitle T={T}>Surfaces</SectionTitle>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
        {['bg','surface','surface2','divider','border','borderStrong'].map(k => (
          <Swatch key={k} T={T} value={T[k]} name={k} />
        ))}
      </div>

      {/* Text */}
      <SectionTitle T={T}>Text</SectionTitle>
      <div style={{ background: T.surface, padding: 12, borderRadius: R.md, border: `1px solid ${T.border}` }}>
        <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg }}>Primary fg — item names</div>
        <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fgMuted }}>Muted — body</div>
        <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle }}>Subtle — metadata</div>
        <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgFaint }}>Faint — hints</div>
      </div>

      {/* Behavior palette */}
      <SectionTitle T={T}>Behavior palette · 6</SectionTitle>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6 }}>
        {Object.keys(BEHAVIOR_HUE).map(b => {
          const k = BEHAVIOR_HUE[b];
          return (
            <div key={b} style={{ background: T[k+'Soft'], borderRadius: R.sm,
              padding: 10, border: `1px solid ${T.border}`, display: 'flex', alignItems: 'center', gap: 8 }}>
              <div style={{ width: 16, height: 16, borderRadius: R.sm, background: T[k] }} />
              <div>
                <div style={{ ...TYPE.caption, fontFamily: FONT, color: T[k] }}>{BEHAVIOR_META[b].label}</div>
                <div style={{ ...TYPE.micro, fontFamily: MONO, color: T.fgFaint }}>{b}</div>
              </div>
            </div>
          );
        })}
      </div>

      {/* People palette */}
      <SectionTitle T={T}>People · 5 slots</SectionTitle>
      <div style={{ display: 'flex', gap: 8 }}>
        {[0,1,2,3,4].map(i => <PersonDot key={i} T={T} idx={i} size={32} />)}
      </div>

      {/* Type */}
      <SectionTitle T={T}>Type</SectionTitle>
      <div style={{ background: T.surface, padding: 14, borderRadius: R.md, border: `1px solid ${T.border}` }}>
        <div style={{ ...TYPE.title, fontFamily: FONT, color: T.fg }}>Inter Tight · Title</div>
        <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fgMuted, marginTop: 4 }}>Inter Tight · Body 15/500</div>
        <div style={{ ...TYPE.mono, fontFamily: MONO, color: T.fgSubtle, marginTop: 4 }}>JetBrains Mono · 12d / 8 / 32h</div>
        <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle, marginTop: 4 }}>MICRO · 11/600/0.4</div>
      </div>

      {/* Tile recipe */}
      <SectionTitle T={T}>Tile recipe · 8px radius · 1px border · 3px hue bar</SectionTitle>
      <div style={{ width: 140 }}>
        <Tile T={T} item={MOCK_ITEMS[0]} />
      </div>
    </div>
  );
}

function Swatch({ T, value, name }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
      <div style={{ width: 28, height: 28, borderRadius: R.sm, background: value, border: `1px solid ${T.border}` }} />
      <div>
        <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fg }}>{name}</div>
        <div style={{ ...TYPE.micro, fontFamily: MONO, color: T.fgFaint }}>{value}</div>
      </div>
    </div>
  );
}

function SectionTitle({ T, children }) {
  return (
    <div style={{ ...TYPE.micro, fontFamily: FONT, color: T.fgSubtle,
      margin: '20px 0 8px', letterSpacing: 0.6 }}>{String(children).toUpperCase()}</div>
  );
}

// Interaction story — tap-to-log + long-press-to-flip.
function InteractionStory({ T }) {
  const item = MOCK_ITEMS[0]; // Water
  return (
    <div style={{ background: T.bg, padding: 20, height: '100%', boxSizing: 'border-box', overflow: 'auto', fontFamily: FONT, color: T.fg }}>
      <div style={{ ...TYPE.title, fontFamily: FONT }}>Tile interactions</div>
      <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginBottom: 20 }}>
        One gesture per intent — never modal.
      </div>

      <Step T={T} num="1" title="Resting" desc="Glanceable. Color = behavior. Mono = numbers.">
        <div style={{ width: 140 }}><Tile T={T} item={item} /></div>
      </Step>

      <Step T={T} num="2" title="Double-tap → log" desc="Writes to action_logs. Subtle pulse + count tick. Source = manual.">
        <div style={{ width: 140, position: 'relative' }}>
          <Tile T={T} item={{ ...item, count: 6 }} />
          <div style={{ position: 'absolute', top: -8, right: -8,
            background: T.teal, color: '#fff', padding: '2px 8px',
            borderRadius: R.pill, ...TYPE.micro, fontFamily: FONT }}>+1</div>
        </div>
      </Step>

      <Step T={T} num="3" title="Long-press → flip" desc="No nav cost. Stats on the back. Tap again to flip back.">
        <div style={{ width: 140 }}><Tile T={T} item={item} flipped /></div>
      </Step>

      <Step T={T} num="4" title="Tap → detail" desc="Single tap navigates to full item detail (history, NFC, lists, goals).">
        <div style={{ display: 'flex', gap: 8, alignItems: 'center', ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle }}>
          <div style={{ width: 60, height: 60, background: T.surface, border: `1px solid ${T.border}`, borderRadius: R.md }} />
          →
          <div style={{ width: 80, height: 60, background: T.surface, border: `1px solid ${T.border}`, borderRadius: R.md }} />
        </div>
      </Step>

      <Step T={T} num="5" title="NFC scan = double-tap" desc="Scan writes to the same action_logs with source='nfc'. Indistinguishable downstream.">
        <div style={{ display: 'inline-block', padding: '6px 10px', borderRadius: R.sm,
          background: T.tealSoft, color: T.teal, ...TYPE.caption, fontFamily: FONT }}>
          ◉ NFC tag → logAction(item, 'nfc')
        </div>
      </Step>
    </div>
  );
}

function Step({ T, num, title, desc, children }) {
  return (
    <div style={{ display: 'flex', gap: 14, marginBottom: 18, alignItems: 'flex-start' }}>
      <div style={{ width: 24, height: 24, borderRadius: 12, background: T.surface,
        border: `1px solid ${T.borderStrong}`, color: T.fg,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        ...TYPE.caption, fontFamily: MONO, flexShrink: 0 }}>{num}</div>
      <div style={{ flex: 1 }}>
        <div style={{ ...TYPE.body, fontFamily: FONT, color: T.fg }}>{title}</div>
        <div style={{ ...TYPE.caption, fontFamily: FONT, color: T.fgSubtle, marginBottom: 8 }}>{desc}</div>
        {children}
      </div>
    </div>
  );
}

Object.assign(window, { Foundations, InteractionStory });
