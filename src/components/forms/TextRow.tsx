// Single-line text input row. Port of TextField (single variant) from
// docs/design/project/create-screens.jsx.

import { StyleSheet, TextInput, useColorScheme } from 'react-native';
import {
  colors,
  fontFamily,
  radius,
  type as typeStyles,
} from '../../theme/tokens';

interface Props {
  value: string;
  onChangeText: (v: string) => void;
  placeholder?: string;
  autoFocus?: boolean;
  mono?: boolean;
  large?: boolean;
}

export function TextRow({
  value,
  onChangeText,
  placeholder,
  autoFocus,
  mono,
  large,
}: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const focusBorder = T.teal;

  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={T.fgFaint}
      autoFocus={autoFocus}
      returnKeyType="done"
      style={[
        styles.input,
        {
          ...typeStyles.body,
          fontFamily: mono ? fontFamily.mono : fontFamily.ui,
          fontSize: large ? 18 : 15,
          fontWeight: large ? '600' : '500',
          color: T.fg,
          backgroundColor: T.surface,
          borderColor: autoFocus ? focusBorder : T.border,
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    width: '100%',
    height: 44,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: radius.md,
  },
});
