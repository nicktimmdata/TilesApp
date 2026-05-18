// Drawer header identity slot — hardcoded M1 single-user content.
// Per docs/sessions/M1-S6.12-prep.md §4: avatar glyph + "You" + "Local" + "v0.1".
// Locks slot dimensions so M2 multi-user content swap doesn't reflow chrome.

import { StyleSheet, Text, View } from 'react-native';
import { colors, radius, spacing, type as typeStyles } from '../../theme/tokens';

const AVATAR_GLYPH = '◐';
const NAME = 'You';
const SUBTITLE = 'Local · v0.1';

export function IdentitySlot() {
  const T = colors.light;
  return (
    <View style={[styles.row, { borderBottomColor: T.border }]}>
      <View
        style={[
          styles.avatar,
          { backgroundColor: T.surface2, borderColor: T.border },
        ]}
      >
        <Text style={[typeStyles.caption, { color: T.fgMuted }]}>
          {AVATAR_GLYPH}
        </Text>
      </View>
      <View style={styles.text}>
        <Text style={[typeStyles.body, { color: T.fg }]}>{NAME}</Text>
        <Text style={[typeStyles.caption, styles.subtitle, { color: T.fgSubtle }]}>
          {SUBTITLE}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: spacing[4],
    paddingTop: 18,
    paddingBottom: 14,
    borderBottomWidth: 1,
  },
  avatar: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: { flex: 1 },
  subtitle: { marginTop: 2 },
});
