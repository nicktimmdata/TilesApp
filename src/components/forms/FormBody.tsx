// Scrollable body of a create form. Leaves padding-bottom for the SaveBar.
// Port of FormBody from docs/design/project/create-screens.jsx.

import { type ReactNode } from 'react';
import { ScrollView, StyleSheet, useColorScheme } from 'react-native';
import { colors } from '../../theme/tokens';

interface Props {
  children: ReactNode;
}

export function FormBody({ children }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  return (
    <ScrollView
      style={[styles.root, { backgroundColor: T.bg }]}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {children}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  content: {
    paddingHorizontal: 14,
    paddingBottom: 96,
  },
});
