// Tappable row that opens a picker. Label (mono caps) + value (or placeholder)
// + chevron. Used for date/time/reminder/list/goal/cadence pickers in the
// full-screen Create flow per handoff README L110-118.

import { Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import {
  colors,
  fontFamily,
  radius,
  spacing,
  type as typeStyles,
} from '../../theme/tokens';

interface Props {
  label: string;
  value: string | null;
  placeholder?: string;
  icon?: string;
  onPress: () => void;
}

export function EDRowField({
  label,
  value,
  placeholder = '—',
  icon,
  onPress,
}: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [
        styles.root,
        {
          backgroundColor: T.surface,
          borderColor: T.border,
          opacity: pressed ? 0.7 : 1,
        },
      ]}
    >
      {icon && <Text style={[styles.icon, { color: T.fgSubtle }]}>{icon}</Text>}
      <View style={styles.body}>
        <Text
          style={[
            styles.label,
            { color: T.fgFaint, fontFamily: fontFamily.mono },
          ]}
        >
          {label}
        </Text>
        <Text
          style={[
            typeStyles.body,
            { color: value ? T.fg : T.fgFaint, marginTop: 2 },
          ]}
        >
          {value || placeholder}
        </Text>
      </View>
      <Text style={[styles.chevron, { color: T.fgFaint }]}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[3],
    borderRadius: radius.md,
    borderWidth: 1,
    minHeight: 46,
  },
  icon: {
    fontSize: 16,
    width: 18,
    textAlign: 'center',
  },
  body: {
    flex: 1,
  },
  label: {
    fontSize: 10,
    letterSpacing: 0.5,
    textTransform: 'uppercase',
  },
  chevron: {
    fontSize: 14,
  },
});
