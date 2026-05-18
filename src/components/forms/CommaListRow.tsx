// Multi-line list input — one item per line. Used by To-Do's pd-checklist and
// Habit's optional log-fields list. Splits on newlines and trims blanks.
//
// Internally a TextAreaRow + helper hint; the comma-list shape is the Xa-Xc
// primitive that Xc will write into pd-checklist (json_array) per dec-0024.

import { useState } from 'react';
import { StyleSheet, Text, View, useColorScheme } from 'react-native';
import { colors, type as typeStyles } from '../../theme/tokens';
import { TextAreaRow } from './TextAreaRow';

interface Props {
  value: string[];
  onChange: (items: string[]) => void;
  placeholder?: string;
}

// Stores the raw text locally so trailing newlines survive (`value.join('\n')`
// would strip them on every keystroke, blocking the user from starting a new
// line). Parent receives only the trimmed/non-empty items.
export function CommaListRow({
  value,
  onChange,
  placeholder = 'One per line',
}: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const [text, setText] = useState(() => value.join('\n'));

  function handleChange(next: string) {
    setText(next);
    const items = next
      .split('\n')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);
    onChange(items);
  }

  return (
    <View>
      <TextAreaRow
        value={text}
        onChangeText={handleChange}
        placeholder={placeholder}
      />
      <Text
        style={[
          typeStyles.caption,
          styles.hint,
          { color: T.fgFaint },
        ]}
      >
        {value.length} {value.length === 1 ? 'item' : 'items'}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  hint: {
    marginTop: 4,
    fontSize: 12,
  },
});
