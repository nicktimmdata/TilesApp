// Drawer footer — ⚙ Settings row + greyed "Browse modules" (noop in M1).
// Source: docs/design/project/drawer-variants.jsx:77-94 (DrawerRefined footer).
// "Browse modules" greyed per docs/sessions/M1-S6.12-prep.md locked answer #6.

import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, spacing, type as typeStyles } from '../../theme/tokens';

interface Props {
  onSettings: () => void;
}

export function FooterGearRow({ onSettings }: Props) {
  const T = colors.light;
  return (
    <View style={[styles.footer, { borderTopColor: T.border }]}>
      <Pressable
        onPress={onSettings}
        style={({ pressed }) => [
          styles.row,
          { backgroundColor: pressed ? T.surface2 : 'transparent' },
        ]}
      >
        <Text style={[styles.glyph, { color: T.fgMuted }]}>⚙</Text>
        <Text style={[typeStyles.body, styles.label, { color: T.fg }]}>
          Settings
        </Text>
        <Text style={[styles.chevron, { color: T.fgFaint }]}>›</Text>
      </Pressable>
      <View style={[styles.row, styles.disabled]}>
        <Text style={[styles.glyph, { color: T.fgSubtle }]}>＋</Text>
        <Text style={[typeStyles.body, styles.label, { color: T.fgMuted }]}>
          Browse modules
        </Text>
        <Text style={[styles.chevron, { color: T.fgFaint }]}>›</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  footer: {
    borderTopWidth: 1,
    paddingVertical: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
  },
  disabled: { opacity: 0.6 },
  glyph: {
    width: 22,
    fontSize: 16,
    textAlign: 'center',
  },
  label: { flex: 1 },
  chevron: { fontSize: 18 },
});
