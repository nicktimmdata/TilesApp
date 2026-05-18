// Small-caps section label above a field. Port of FieldLabel from
// docs/design/project/create-screens.jsx.

import { StyleSheet, Text, View, useColorScheme } from 'react-native';
import {
  colors,
  type as typeStyles,
} from '../../theme/tokens';

interface Props {
  children: string;
  optional?: boolean;
}

export function FieldLabel({ children, optional }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  return (
    <View style={styles.row}>
      <Text
        style={[
          typeStyles.micro,
          { color: T.fgSubtle, letterSpacing: 0.6 },
        ]}
      >
        {children.toUpperCase()}
      </Text>
      {optional && (
        <Text
          style={[
            typeStyles.micro,
            { color: T.fgFaint, letterSpacing: 0, textTransform: 'none', fontWeight: '400' },
          ]}
        >
          · optional
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    marginTop: 14,
    marginBottom: 6,
  },
});
