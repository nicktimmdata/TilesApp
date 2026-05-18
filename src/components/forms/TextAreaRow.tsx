// Multi-line text input row. Port of TextField (multiline variant) from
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
  mono?: boolean;
  minHeight?: number;
}

export function TextAreaRow({
  value,
  onChangeText,
  placeholder,
  mono,
  minHeight = 120,
}: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;

  return (
    <TextInput
      value={value}
      onChangeText={onChangeText}
      placeholder={placeholder}
      placeholderTextColor={T.fgFaint}
      multiline
      textAlignVertical="top"
      style={[
        styles.input,
        {
          ...typeStyles.body,
          fontFamily: mono ? fontFamily.mono : fontFamily.ui,
          fontSize: 15,
          color: T.fg,
          backgroundColor: T.surface,
          borderColor: T.border,
          minHeight,
        },
      ]}
    />
  );
}

const styles = StyleSheet.create({
  input: {
    width: '100%',
    paddingHorizontal: 12,
    paddingVertical: 12,
    borderWidth: 1,
    borderRadius: radius.md,
  },
});
