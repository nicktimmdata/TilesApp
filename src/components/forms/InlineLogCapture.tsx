// Expand-under-row per-log-fields capture for ItemDetail surface.
// Per dec-0026 Amendment 2026-05-25 hybrid entry: ItemDetail tap → inline (this);
// non-detail surfaces → full-screen LogCaptureScreen.
//
// Log button hue = slate (per-log-fields behavior hue, dec-0017).

import { Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import {
  LogCaptureRenderer,
  useLogCaptureValues,
} from './LogCaptureRenderer';
import {
  colors,
  radius,
  spacing,
  type as typeStyles,
} from '../../theme/tokens';
import type { LogFieldDef, RecordActionFieldInput } from '../../types';

interface Props {
  fields: LogFieldDef[];
  onSubmit: (rows: RecordActionFieldInput[]) => void;
  onCancel: () => void;
}

export function InlineLogCapture({ fields, onSubmit, onCancel }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const { values, setValue, canSubmit, buildRows } = useLogCaptureValues(fields);

  return (
    <View
      style={[
        styles.root,
        { backgroundColor: T.surface2, borderColor: T.border },
      ]}
    >
      <LogCaptureRenderer fields={fields} values={values} setValue={setValue} />
      <View style={styles.actions}>
        <Pressable onPress={onCancel} hitSlop={8}>
          <Text style={[typeStyles.body, { color: T.fgMuted }]}>Cancel</Text>
        </Pressable>
        <Pressable
          onPress={canSubmit ? () => onSubmit(buildRows()) : undefined}
          disabled={!canSubmit}
          hitSlop={8}
        >
          <Text
            style={[
              typeStyles.body,
              {
                color: canSubmit ? T.slate : T.fgFaint,
                fontWeight: '600',
              },
            ]}
          >
            Log
          </Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    padding: spacing[4],
    borderRadius: radius.md,
    borderWidth: 1,
    marginTop: spacing[2],
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing[3],
  },
});
