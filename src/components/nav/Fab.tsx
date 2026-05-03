import { Pressable, StyleSheet, Text } from 'react-native';
import { colors, radius, shadow, spacing, type as typeStyles } from '../../theme/tokens';

interface Props {
  label: string;
  glyph?: string;
  onPress: () => void;
}

const T = colors.light;

// Bottom-right primary action. Per docs/design/ Direction C — context-aware
// label set by whichever screen mounts NavShell.
export function Fab({ label, glyph = '+', onPress }: Props) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => [styles.fab, pressed && { opacity: 0.85 }]}
    >
      <Text style={styles.glyph}>{glyph}</Text>
      <Text style={[typeStyles.body, styles.label]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    right: spacing[4],
    bottom: spacing[4],
    backgroundColor: T.teal,
    borderRadius: radius.pill,
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    ...shadow.md,
  },
  glyph: {
    color: '#ffffff',
    fontSize: 18,
    lineHeight: 18,
    fontWeight: '600',
  },
  label: {
    color: '#ffffff',
    fontWeight: '600',
  },
});
