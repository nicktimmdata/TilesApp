// Full-screen per-log-fields capture per dec-0026 Amendment 2026-05-25.
// Used for non-detail surfaces (Dashboard / Calendar / NFC / quick-action /
// list-detail). ItemDetail uses the inline-on-row InlineLogCapture instead.

import { ScrollView, StyleSheet, View, useColorScheme } from 'react-native';
import { FormHeader } from '../components/forms/FormHeader';
import {
  LogCaptureRenderer,
  useLogCaptureValues,
} from '../components/forms/LogCaptureRenderer';
import { colors, spacing } from '../theme/tokens';
import type { LogFieldDef, RecordActionFieldInput } from '../types';

interface Props {
  itemName: string;
  fields: LogFieldDef[];
  onSubmit: (rows: RecordActionFieldInput[]) => void;
  onCancel: () => void;
}

export function LogCaptureScreen({ itemName, fields, onSubmit, onCancel }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const { values, setValue, canSubmit, buildRows } = useLogCaptureValues(fields);

  return (
    <View style={[styles.root, { backgroundColor: T.bg }]}>
      <FormHeader
        title={`Log ${itemName}`}
        hue="slate"
        showChip
        canSave={canSubmit}
        saveLabel="Log"
        onCancel={onCancel}
        onSave={() => onSubmit(buildRows())}
      />
      <ScrollView contentContainerStyle={styles.body}>
        <LogCaptureRenderer fields={fields} values={values} setValue={setValue} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  body: { padding: spacing[5], paddingBottom: spacing[8] },
});
