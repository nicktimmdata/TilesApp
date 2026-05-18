// "My dashboards" drawer section — single hardcoded "Home" row in M1.
// Per docs/sessions/M1-S6.12-prep.md §3 Option C: no create/save/switch in M1.
// Multi-dashboard machinery lands in S10+ via dec-0020 (objects + object_settings).

import { Pressable, StyleSheet, Text, View } from 'react-native';
import { colors, spacing, type as typeStyles } from '../../theme/tokens';
import { DrawerSection } from './DrawerSection';

interface Props {
  active: boolean;
  onPickHome: () => void;
}

const HOME_GLYPH = '◇';

export function MyDashboardsSection({ active, onPickHome }: Props) {
  const T = colors.light;
  return (
    <DrawerSection label="My dashboards">
      <Pressable
        onPress={onPickHome}
        style={({ pressed }) => [
          styles.row,
          { backgroundColor: active || pressed ? T.surface2 : 'transparent' },
        ]}
      >
        <Text style={[styles.glyph, { color: T.slate }]}>{HOME_GLYPH}</Text>
        <View style={styles.body}>
          <Text
            style={[
              typeStyles.body,
              { color: T.fg, fontWeight: active ? '600' : '500' },
            ]}
          >
            Home
          </Text>
          <Text style={[typeStyles.caption, { color: T.fgSubtle }]}>
            6 tiles · pinned + today + cal + inbox + notes + lists
          </Text>
        </View>
      </Pressable>
    </DrawerSection>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
  },
  glyph: {
    width: 14,
    fontSize: 13,
    textAlign: 'center',
  },
  body: { flex: 1, minWidth: 0 },
});
