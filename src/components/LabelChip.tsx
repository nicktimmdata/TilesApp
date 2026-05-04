import { Pressable, StyleSheet, Text, View } from 'react-native';
import type { Label } from '../types';
import { colors, radius, spacing, type as typeStyles } from '../theme/tokens';

interface Props {
  label: Label;
  selected?: boolean;
  onPress?: () => void;
}

// Companion to BehaviorChip but driven by Label.color (user-tunable, not
// from the design palette). Selected = soft hue fill + colored text;
// deselected = outline with muted text. Names are user vocabulary, so we
// render them as-given (no UPPERCASE transform like BehaviorChip).
export function LabelChip({ label, selected = true, onPress }: Props) {
  const T = colors.light;
  const color = label.color ?? T.fgMuted;
  // 8-char hex with '22' alpha (~13%) gives a soft fill against any base color.
  // Skipped when color is null because colorWithAlpha would produce a bad value.
  const softBg = label.color ? label.color + '22' : T.surface2;

  const body = (
    <View
      style={[
        styles.chip,
        selected
          ? { backgroundColor: softBg, borderColor: 'transparent' }
          : { backgroundColor: 'transparent', borderColor: T.border },
      ]}
    >
      <Text
        style={[
          typeStyles.caption,
          styles.label,
          { color: selected ? color : T.fgSubtle },
        ]}
        numberOfLines={1}
      >
        {label.name}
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
    paddingHorizontal: spacing[2],
    paddingVertical: 2,
    borderRadius: radius.sm,
    borderWidth: 1,
  },
  label: {
    fontWeight: '600',
  },
});
