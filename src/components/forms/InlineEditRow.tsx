// Edit-in-place primitive per dec-0026 lock 5. The row gets a 1.5px hue ring +
// hue caret while editing. Owner wires the trigger gesture (long-press default).

import { useRef, useEffect, type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, useColorScheme } from 'react-native';
import {
  colors,
  fontFamily,
  radius,
  spacing,
  type as typeStyles,
  type ColorKey,
} from '../../theme/tokens';

interface Props {
  editing: boolean;
  value: string;
  hue?: ColorKey;
  placeholder?: string;
  leading?: ReactNode;
  onChangeText: (v: string) => void;
  onCommit: () => void;
  onCancel: () => void;
  onLongPress?: () => void;
}

export function InlineEditRow({
  editing,
  value,
  hue = 'slate',
  placeholder,
  leading,
  onChangeText,
  onCommit,
  onCancel,
  onLongPress,
}: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const inputRef = useRef<TextInput | null>(null);
  const ring = editing ? T[hue] : T.border;
  const ringWidth = editing ? 1.5 : 1;

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  return (
    <Pressable
      onLongPress={onLongPress}
      style={[
        styles.row,
        {
          backgroundColor: T.surface,
          borderColor: ring,
          borderWidth: ringWidth,
        },
      ]}
    >
      {leading}
      <View style={styles.body}>
        {editing ? (
          <TextInput
            ref={inputRef}
            value={value}
            onChangeText={onChangeText}
            placeholder={placeholder}
            placeholderTextColor={T.fgFaint}
            onSubmitEditing={onCommit}
            onBlur={onCancel}
            returnKeyType="done"
            selectionColor={T[hue]}
            style={[typeStyles.body, { color: T.fg, padding: 0, margin: 0 }]}
          />
        ) : (
          <Text style={[typeStyles.body, { color: value ? T.fg : T.fgFaint }]}>
            {value || placeholder}
          </Text>
        )}
      </View>
      {editing && (
        <Text style={[styles.hint, { color: T.fgFaint, fontFamily: fontFamily.mono }]}>↵</Text>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[3],
    borderRadius: radius.md,
    minHeight: 48,
  },
  body: {
    flex: 1,
  },
  hint: {
    fontSize: 10,
    letterSpacing: 0.4,
  },
});
