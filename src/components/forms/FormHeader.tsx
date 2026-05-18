// Form header — Cancel left, hue chip + glyph + "New {name}" center.
// Port of FormHeader from docs/design/project/create-screens.jsx.

import { Platform, Pressable, StatusBar, StyleSheet, Text, View, useColorScheme } from 'react-native';
import {
  colors,
  fontFamily,
  radius,
  spacing,
  type as typeStyles,
} from '../../theme/tokens';
import { pickerEntry, type EntryId } from '../picker/PickerEntries';

interface Props {
  entryId: EntryId;
  onCancel: () => void;
}

const STATUS_BAR_HEIGHT =
  Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;

export function FormHeader({ entryId, onCancel }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const entry = pickerEntry(entryId);
  const hue = T[entry.hue];
  const hueSoftKey = (entry.hue + 'Soft') as keyof typeof T;
  const hueSoft = T[hueSoftKey];

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: T.surface, borderBottomColor: T.border },
      ]}
    >
      <Pressable onPress={onCancel} accessibilityRole="button" hitSlop={8}>
        <Text style={[typeStyles.body, { color: T.fgSubtle }]}>Cancel</Text>
      </Pressable>
      <View style={styles.center}>
        <View style={[styles.glyph, { backgroundColor: hueSoft }]}>
          <Text
            style={[
              styles.glyphText,
              { color: hue, fontFamily: fontFamily.ui },
            ]}
          >
            {entry.glyph}
          </Text>
        </View>
        <Text
          style={[typeStyles.body, { color: T.fg, fontWeight: '600' }]}
        >
          New {entry.name}
        </Text>
      </View>
      <View style={styles.spacer} />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    paddingTop: STATUS_BAR_HEIGHT + spacing[3],
    paddingHorizontal: spacing[3],
    paddingBottom: spacing[3],
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    borderBottomWidth: 1,
  },
  center: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    justifyContent: 'center',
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
  },
  spacer: {
    width: 48,
  },
});
