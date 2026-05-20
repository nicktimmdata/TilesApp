// AddFieldSheet — Flow B sheet for "Build log template" CTA per
// docs/design/project/Build-a-Tracker.html v2. Shows a type grid (5 types)
// and a "Custom field…" CTA. Picking a type or custom routes to
// FieldDetailSheet for naming + config.

import { Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { BottomSheet } from '../BottomSheet';
import { colors, spacing, type as typeStyles } from '../../theme/tokens';
import type { CustomFieldType } from '../../types';

interface Props {
  visible: boolean;
  onCancel: () => void;
  onPickType: (t: CustomFieldType) => void;
}

const TYPE_TILES: Array<{ type: CustomFieldType; label: string; hint: string }> = [
  { type: 'scale',    label: 'Scale',     hint: '1–5 or 1–10 rating' },
  { type: 'number',   label: 'Number',    hint: 'Count, measurement' },
  { type: 'text',     label: 'Text',      hint: 'Short note' },
  { type: 'multitag', label: 'Multi-tag', hint: 'Pick from a list' },
  { type: 'yesno',    label: 'Yes / No',  hint: 'Toggle' },
];

export function AddFieldSheet({ visible, onCancel, onPickType }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  return (
    <BottomSheet visible={visible} onClose={onCancel}>
      <View style={[styles.body, { backgroundColor: T.bg }]}>
        <Text style={[typeStyles.h2, { color: T.fg, marginBottom: spacing[2] }]}>Add field</Text>
        <Text style={[typeStyles.caption, { color: T.fgSubtle, marginBottom: spacing[4] }]}>
          Pick a type
        </Text>
        <View style={styles.grid}>
          {TYPE_TILES.map(tile => (
            <Pressable
              key={tile.type}
              onPress={() => onPickType(tile.type)}
              style={({ pressed }) => [
                styles.tile,
                { backgroundColor: T.surface, borderColor: T.border },
                pressed && { backgroundColor: T.surface2 },
              ]}
            >
              <Text style={[typeStyles.body, { color: T.fg, fontWeight: '600' }]}>
                {tile.label}
              </Text>
              <Text style={[typeStyles.caption, { color: T.fgSubtle, marginTop: 4 }]}>
                {tile.hint}
              </Text>
            </Pressable>
          ))}
        </View>
        <Pressable onPress={onCancel} accessibilityRole="button" hitSlop={8} style={{ alignSelf: 'flex-end', marginTop: spacing[4] }}>
          <Text style={[typeStyles.body, { color: T.fgMuted }]}>Cancel</Text>
        </Pressable>
      </View>
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: spacing[5], paddingVertical: spacing[5] },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[3] },
  tile: {
    width: '47%',
    padding: spacing[4],
    borderWidth: 1,
    borderRadius: 8,
  },
});
