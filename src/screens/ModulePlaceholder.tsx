// Empty-state screen for Pinned / Calendar / Inbox / Notes modules in M1.
// Per docs/sessions/M1-S6.12-prep.md locked answer #2 (Option D).
// Real module implementations land S6.15+.

import { Platform, Pressable, StatusBar, StyleSheet, Text, View } from 'react-native';
import { colors, spacing, type as typeStyles } from '../theme/tokens';
import type { ModuleId } from '../lib/moduleNav';
import { MODULES } from '../lib/moduleNav';

interface Props {
  moduleId: ModuleId;
  onMenu: () => void;
  onBack: () => void;
}

const STATUS_BAR_HEIGHT =
  Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;

export function ModulePlaceholder({ moduleId, onMenu, onBack }: Props) {
  const T = colors.light;
  const m = MODULES.find((x) => x.id === moduleId);
  const name = m?.name ?? moduleId;
  const hue = m ? T[m.hue] : T.slate;

  return (
    <View style={[styles.root, { backgroundColor: T.bg }]}>
      <View style={[styles.header, { backgroundColor: T.surface, borderBottomColor: T.border }]}>
        <Pressable onPress={onMenu} hitSlop={10}>
          <Text style={[styles.iconBtn, { color: T.fg }]}>☰</Text>
        </Pressable>
        <View style={styles.title}>
          <View style={[styles.dot, { backgroundColor: hue }]} />
          <Text style={[typeStyles.h2, { color: T.fg }]}>{name}</Text>
          <Text style={[typeStyles.micro, { color: T.fgFaint }]}>MODULE</Text>
        </View>
        <Pressable onPress={onBack} hitSlop={10}>
          <Text style={[styles.iconBtn, { color: T.fgSubtle }]}>✕</Text>
        </Pressable>
      </View>
      <View style={styles.empty}>
        <Text style={[styles.glyph, { color: hue }]}>{m?.glyph ?? '◯'}</Text>
        <Text style={[typeStyles.title, { color: T.fg }]}>{name}</Text>
        <Text style={[typeStyles.body, styles.message, { color: T.fgSubtle }]}>
          Module coming in S6.15+
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingTop: STATUS_BAR_HEIGHT },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[3],
    borderBottomWidth: 1,
  },
  iconBtn: {
    fontSize: 20,
    paddingHorizontal: 6,
  },
  title: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    paddingLeft: 4,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[3],
    paddingHorizontal: spacing[6],
  },
  glyph: {
    fontSize: 48,
    marginBottom: spacing[2],
  },
  message: {
    textAlign: 'center',
  },
});
