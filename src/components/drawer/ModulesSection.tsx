// Drawer "Modules" section — 6 entries from src/lib/moduleNav.ts.
// Source: docs/design/project/nav.jsx#ModuleNav (without inner views expansion;
// M1 ports the top-level module list only — module-internal views land S6.15+).

import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, type as typeStyles } from '../../theme/tokens';
import { MODULES, type ModuleId } from '../../lib/moduleNav';
import { DrawerSection } from './DrawerSection';

interface Props {
  activeId?: ModuleId;
  onPick: (id: ModuleId) => void;
}

export function ModulesSection({ activeId, onPick }: Props) {
  const T = colors.light;
  return (
    <DrawerSection label="Modules">
      {MODULES.map((m) => {
        const isActive = m.id === activeId;
        const hue = T[m.hue];
        return (
          <Pressable
            key={m.id}
            onPress={() => onPick(m.id)}
            style={({ pressed }) => [
              styles.row,
              { backgroundColor: isActive || pressed ? T.surface2 : 'transparent' },
            ]}
          >
            <View
              style={[
                styles.glyphBox,
                { backgroundColor: hue + '22' },
              ]}
            >
              <Text style={[styles.glyph, { color: hue }]}>{m.glyph}</Text>
            </View>
            <Text
              style={[
                typeStyles.body,
                styles.name,
                { color: T.fg, fontWeight: '600' },
              ]}
            >
              {m.name}
            </Text>
            <Text style={[styles.chevron, { color: T.fgFaint }]}>›</Text>
          </Pressable>
        );
      })}
    </DrawerSection>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
  },
  glyphBox: {
    width: 22,
    height: 22,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyph: { fontSize: 13 },
  name: { flex: 1 },
  chevron: { fontSize: 12 },
});
