// Form header — Cancel left, optional hue-chip + title center, optional Save right.
// dec-0026 lock 3: Cancel · hue-chip + title · Save (hue-tinted on dirty).
//
// When no `onSave` is passed, the right slot renders an invisible spacer to keep
// the title centered. CreateItem (Create flow) uses the bottom SaveBar instead;
// EditItem mounts this header directly with onSave provided.

import {
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';
import {
  colors,
  fontFamily,
  radius,
  spacing,
  type as typeStyles,
  type ColorKey,
} from '../../theme/tokens';

interface Props {
  title: string;
  hue?: ColorKey;
  glyph?: string;
  showChip?: boolean;
  canSave?: boolean;
  saveLabel?: string;
  onCancel: () => void;
  onSave?: () => void;
}

const STATUS_BAR_HEIGHT =
  Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;

export function FormHeader({
  title,
  hue,
  glyph,
  showChip = true,
  canSave = false,
  saveLabel = 'Save',
  onCancel,
  onSave,
}: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const hueColor = hue ? T[hue] : T.fg;
  const hueSoftKey = hue ? ((hue + 'Soft') as keyof typeof T) : null;
  const hueSoftColor = hueSoftKey ? (T[hueSoftKey] as string) : T.surface2;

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
        {showChip && hue && (
          <View style={[styles.chip, { backgroundColor: hueSoftColor }]}>
            {glyph && (
              <Text
                style={[
                  styles.glyphText,
                  { color: hueColor, fontFamily: fontFamily.ui },
                ]}
              >
                {glyph}
              </Text>
            )}
          </View>
        )}
        <Text
          style={[typeStyles.body, { color: T.fg, fontWeight: '600' }]}
          numberOfLines={1}
        >
          {title}
        </Text>
      </View>
      {onSave ? (
        <Pressable
          onPress={canSave ? onSave : undefined}
          disabled={!canSave}
          accessibilityRole="button"
          hitSlop={8}
        >
          <Text
            style={[
              typeStyles.body,
              { color: canSave ? hueColor : T.fgFaint, fontWeight: '700' },
            ]}
          >
            {saveLabel}
          </Text>
        </Pressable>
      ) : (
        <View style={styles.spacer} />
      )}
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
    justifyContent: 'space-between',
    gap: spacing[3],
    borderBottomWidth: 1,
    minHeight: 52,
  },
  center: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    justifyContent: 'center',
  },
  chip: {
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
