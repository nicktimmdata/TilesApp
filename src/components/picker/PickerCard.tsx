// One card in the 2-column picker grid. RN port of PickerCardV2 from
// docs/design/project/picker-v2.jsx — same layout, same hue-chip + name + blurb
// rhythm, same `highlighted` / `dimmed` states the auto-pick heuristic drives.

import { Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import {
  colors,
  radius,
  type as typeStyles,
  fontFamily,
} from '../../theme/tokens';
import type { PickerEntry } from './PickerEntries';

interface Props {
  entry: PickerEntry;
  highlighted: boolean;
  dimmed: boolean;
  onPress: () => void;
}

export function PickerCard({ entry, highlighted, dimmed, onPress }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const hue = T[entry.hue];
  const hueSoftKey = (entry.hue + 'Soft') as keyof typeof T;
  const hueSoft = T[hueSoftKey];

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`Create ${entry.name}`}
      style={[
        styles.card,
        {
          backgroundColor: highlighted ? hueSoft : T.surface,
          borderColor: highlighted ? hue : T.border,
          opacity: dimmed ? 0.55 : 1,
        },
      ]}
    >
      <View style={styles.headRow}>
        <View
          style={[
            styles.glyph,
            { backgroundColor: hueSoft },
          ]}
        >
          <Text style={[styles.glyphText, { color: hue }]}>{entry.glyph}</Text>
        </View>
        <Text style={[styles.name, { color: T.fg }]}>{entry.name}</Text>
      </View>
      <Text style={[styles.blurb, { color: T.fgSubtle }]}>{entry.blurb}</Text>

      {highlighted && (
        <Text style={[styles.autoBadge, { color: hue }]}>AUTO</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    flexDirection: 'column',
    gap: 6,
    paddingHorizontal: 12,
    paddingTop: 12,
    paddingBottom: 13,
    borderWidth: 1,
    borderRadius: radius.md,
    position: 'relative',
  },
  headRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  glyph: {
    width: 22,
    height: 22,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyphText: {
    fontSize: 13,
    fontWeight: '600',
    fontFamily: fontFamily.ui,
  },
  name: {
    ...typeStyles.body,
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.1,
  },
  blurb: {
    ...typeStyles.caption,
    fontFamily: fontFamily.mono,
    fontSize: 11.5,
    fontWeight: '400',
    letterSpacing: 0.1,
  },
  autoBadge: {
    position: 'absolute',
    top: 8,
    right: 8,
    ...typeStyles.micro,
    fontFamily: fontFamily.mono,
    fontSize: 9,
    fontWeight: '600',
    letterSpacing: 0.6,
  },
});
