// Disclosure toggle that flips a form's "advanced" section open.
// Port of MoreOptions from docs/design/project/create-screens.jsx.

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
  type as typeStyles,
} from '../../theme/tokens';

interface Props {
  open: boolean;
  count?: string;
  onToggle: () => void;
}

export function MoreOptions({ open, count, onToggle }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  return (
    <Pressable
      onPress={onToggle}
      accessibilityRole="button"
      accessibilityState={{ expanded: open }}
      style={[styles.row, { borderTopColor: T.border }]}
    >
      <View
        style={[
          styles.chev,
          {
            backgroundColor: T.surface2,
            transform: [{ rotate: open ? '180deg' : '0deg' }],
          },
        ]}
      >
        <Text style={[styles.chevText, { color: T.fg }]}>⌄</Text>
      </View>
      <Text
        style={[
          typeStyles.caption,
          { color: open ? T.fg : T.fgSubtle, fontWeight: '500' },
        ]}
      >
        {open ? 'Fewer options' : 'More options'}
      </Text>
      {!open && count && (
        <Text
          style={[
            typeStyles.caption,
            { color: T.fgFaint, fontWeight: '400' },
          ]}
        >
          · {count}
        </Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    marginTop: 18,
    marginBottom: 4,
    paddingTop: 14,
    borderTopWidth: 1,
    borderStyle: 'dashed',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  chev: {
    width: 18,
    height: 18,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  chevText: {
    fontSize: 11,
  },
});
