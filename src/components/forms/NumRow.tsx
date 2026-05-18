// −/value/+ integer stepper. Port of the Habit "Target per day" row from
// docs/design/project/create-screens.jsx.

import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';
import {
  colors,
  fontFamily,
  radius,
  type as typeStyles,
} from '../../theme/tokens';

interface Props {
  value: number | null;
  onChange: (v: number) => void;
  min?: number;
  max?: number;
  step?: number;
}

export function NumRow({
  value,
  onChange,
  min = 0,
  max = 999,
  step = 1,
}: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const current = value ?? 0;
  const canDec = current > min;
  const canInc = current < max;

  function dec() {
    if (!canDec) return;
    onChange(Math.max(min, current - step));
  }
  function inc() {
    if (!canInc) return;
    onChange(Math.min(max, current + step));
  }

  return (
    <View
      style={[
        styles.row,
        {
          backgroundColor: T.surface,
          borderColor: T.border,
        },
      ]}
    >
      <Pressable
        onPress={dec}
        disabled={!canDec}
        accessibilityRole="button"
        accessibilityLabel="Decrement"
        style={[
          styles.btn,
          {
            backgroundColor: T.surface2,
            opacity: canDec ? 1 : 0.4,
          },
        ]}
      >
        <Text style={[styles.btnText, { color: T.fgSubtle }]}>−</Text>
      </Pressable>
      <Text
        style={[
          typeStyles.body,
          styles.value,
          {
            fontFamily: fontFamily.mono,
            color: value === null ? T.fgFaint : T.fg,
          },
        ]}
      >
        {value === null ? '—' : String(value)}
      </Text>
      <Pressable
        onPress={inc}
        disabled={!canInc}
        accessibilityRole="button"
        accessibilityLabel="Increment"
        style={[
          styles.btn,
          {
            backgroundColor: T.tealSoft,
            opacity: canInc ? 1 : 0.4,
          },
        ]}
      >
        <Text style={[styles.btnText, { color: T.teal }]}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
    borderRadius: radius.md,
  },
  btn: {
    width: 32,
    height: 32,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  btnText: {
    fontSize: 18,
    fontWeight: '600',
  },
  value: {
    flex: 1,
    textAlign: 'center',
    fontSize: 22,
    fontWeight: '600',
  },
});
