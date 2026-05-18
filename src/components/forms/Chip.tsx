// Pill chip — pressable, with selected (on=true) state cued by hue or teal.
// Port of Chip from docs/design/project/create-screens.jsx.

import {
  Pressable,
  StyleSheet,
  Text,
  useColorScheme,
} from 'react-native';
import {
  colors,
  radius,
  type as typeStyles,
} from '../../theme/tokens';
import type { ColorKey } from '../../theme/tokens';

interface Props {
  on?: boolean;
  hue?: ColorKey;
  onPress?: () => void;
  children: string;
}

export function Chip({ on = false, hue, onPress, children }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const hueKey = hue ?? 'teal';
  const h = T[hueKey];
  const hueSoftKey = (hueKey + 'Soft') as keyof typeof T;
  const hs = T[hueSoftKey];

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      style={[
        styles.chip,
        {
          backgroundColor: on ? hs : T.surface,
          borderColor: on ? h : T.border,
        },
      ]}
    >
      <Text
        style={[
          typeStyles.caption,
          {
            color: on ? h : T.fgMuted,
            fontSize: 13,
            fontWeight: '500',
          },
        ]}
      >
        {children}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
});
