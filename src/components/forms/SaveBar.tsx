// Sticky bottom save bar with optional "Add another" toggle.
// Port of SaveBar from docs/design/project/create-screens.jsx.

import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';
import {
  colors,
  radius,
  shadow,
  type as typeStyles,
  fontFamily,
} from '../../theme/tokens';
import type { ColorKey } from '../../theme/tokens';

interface Props {
  hue?: ColorKey;
  enabled: boolean;
  label?: string;
  addAnother?: boolean | null;
  onToggleAddAnother?: () => void;
  onSave: () => void;
}

export function SaveBar({
  hue = 'teal',
  enabled,
  label = 'Save',
  addAnother = null,
  onToggleAddAnother,
  onSave,
}: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const h = T[hue];

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: T.surface, borderTopColor: T.border },
      ]}
    >
      {addAnother !== null && (
        <Pressable
          onPress={onToggleAddAnother}
          style={styles.addAnotherRow}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: !!addAnother }}
        >
          <View
            style={[
              styles.checkbox,
              {
                borderColor: T.borderStrong,
                backgroundColor: addAnother ? T.teal : 'transparent',
              },
            ]}
          >
            {addAnother && <Text style={styles.checkmark}>✓</Text>}
          </View>
          <Text
            style={[
              typeStyles.caption,
              { color: T.fgSubtle, fontFamily: fontFamily.ui },
            ]}
          >
            Add another
          </Text>
        </Pressable>
      )}
      <View style={styles.spacer} />
      <Pressable
        onPress={enabled ? onSave : undefined}
        disabled={!enabled}
        accessibilityRole="button"
        style={[
          styles.button,
          enabled ? shadow.sm : null,
          {
            backgroundColor: enabled ? h : T.surface2,
          },
        ]}
      >
        <Text
          style={[
            styles.buttonText,
            { color: enabled ? '#fff' : T.fgFaint },
          ]}
        >
          {label}
        </Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    borderTopWidth: 1,
    paddingHorizontal: 14,
    paddingTop: 12,
    paddingBottom: 14,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  addAnotherRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  checkbox: {
    width: 16,
    height: 16,
    borderRadius: 4,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkmark: {
    color: '#fff',
    fontSize: 11,
    fontWeight: '600',
  },
  spacer: {
    flex: 1,
  },
  button: {
    paddingHorizontal: 24,
    paddingVertical: 10,
    borderRadius: radius.pill,
  },
  buttonText: {
    ...typeStyles.body,
    fontSize: 14,
    fontWeight: '600',
  },
});
