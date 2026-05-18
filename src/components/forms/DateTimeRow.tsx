// Date + time picker surface. Xa primitive: the display tile + press target;
// the picker UI (calendar wheel, time slot HH:MM) is deferred to Xb per
// dec-0024 key_lock #3. For now `onPress` opens whatever the caller wires up
// (a stub Alert in Xa, the real picker in Xb).
//
// Visual port of the Reminder "When" surface from
// docs/design/project/create-screens.jsx — single tile, two-line label/value.

import { Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import {
  colors,
  fontFamily,
  radius,
  type as typeStyles,
} from '../../theme/tokens';

interface Props {
  label?: string;
  valueLabel?: string | null;
  placeholder?: string;
  onPress?: () => void;
}

export function DateTimeRow({
  label = 'Date · time',
  valueLabel,
  placeholder = 'Pick a time',
  onPress,
}: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const filled = !!valueLabel;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={[
        styles.row,
        {
          backgroundColor: T.surface,
          borderColor: T.border,
        },
      ]}
    >
      <View style={styles.col}>
        <Text
          style={[
            typeStyles.caption,
            { color: T.fgSubtle, fontSize: 12 },
          ]}
        >
          {label}
        </Text>
        <Text
          style={[
            typeStyles.body,
            {
              fontFamily: fontFamily.mono,
              fontSize: 15,
              fontWeight: '500',
              marginTop: 2,
              color: filled ? T.fg : T.fgFaint,
            },
          ]}
        >
          {filled ? valueLabel : placeholder}
        </Text>
      </View>
      <Text style={[styles.chevron, { color: T.fgSubtle }]}>›</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  col: {
    flex: 1,
  },
  chevron: {
    fontSize: 16,
  },
});
