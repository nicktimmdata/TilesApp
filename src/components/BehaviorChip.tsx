import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { BehaviorName } from '../types';
import {
  behaviorHue,
  behaviorMeta,
  behaviorSoftHue,
  colors,
  radius,
  spacing,
  type as typeStyles,
} from '../theme/tokens';

interface Props {
  behavior: BehaviorName;
  selected?: boolean;
  onPress?: () => void;
}

// Soft-bg pill with hue text. Tap toggles selection when onPress is provided.
// When deselected (used in selectors), renders muted with a dashed-border feel.
export function BehaviorChip({ behavior, selected = true, onPress }: Props) {
  const T = colors.light;
  const meta = behaviorMeta[behavior];
  const hue = T[behaviorHue[behavior]];
  const soft = T[behaviorSoftHue[behavior]];

  const body = (
    <View
      style={[
        styles.chip,
        selected
          ? { backgroundColor: soft, borderColor: 'transparent' }
          : { backgroundColor: 'transparent', borderColor: T.border },
      ]}
    >
      <Text
        style={[
          styles.glyph,
          { color: selected ? hue : T.fgSubtle },
        ]}
      >
        {meta.glyph}
      </Text>
      <Text
        style={[
          typeStyles.micro,
          styles.label,
          { color: selected ? hue : T.fgSubtle },
        ]}
      >
        {meta.label.toUpperCase()}
      </Text>
    </View>
  );

  if (onPress) {
    return (
      <Pressable onPress={onPress} accessibilityRole="button">
        {body}
      </Pressable>
    );
  }
  return body;
}

const styles = StyleSheet.create({
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: radius.sm,
    borderWidth: 1,
  },
  glyph: {
    fontSize: 12,
    lineHeight: 14,
  },
  label: {
    // micro is already 11/13 600 with letterSpacing 0.4
  },
});
