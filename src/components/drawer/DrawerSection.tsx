// Labeled section wrapper for drawer body.
// Source: docs/design/project/drawer-variants.jsx#DrawerSection.

import { type ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { colors, spacing, type as typeStyles } from '../../theme/tokens';

interface Props {
  label: string;
  children: ReactNode;
}

export function DrawerSection({ label, children }: Props) {
  const T = colors.light;
  return (
    <View style={styles.section}>
      <Text style={[typeStyles.micro, styles.label, { color: T.fgSubtle }]}>
        {label.toUpperCase()}
      </Text>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { paddingTop: 6 },
  label: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[3],
    paddingBottom: 6,
    letterSpacing: 0.6,
  },
});
