// Form chrome wrapper — composes FormHeader + FormBody + SaveBar.
// Per-entry layout lives in CreateItem; this is just the frame.

import { type ReactNode } from 'react';
import { StyleSheet, View, useColorScheme } from 'react-native';
import { colors } from '../../theme/tokens';
import { pickerEntry, type EntryId } from '../picker/PickerEntries';
import { FormHeader } from './FormHeader';
import { FormBody } from './FormBody';
import { SaveBar } from './SaveBar';

interface Props {
  entryId: EntryId;
  canSave: boolean;
  saveLabel?: string;
  addAnother?: boolean | null;
  onToggleAddAnother?: () => void;
  onCancel: () => void;
  onSave: () => void;
  children: ReactNode;
}

export function FormShell({
  entryId,
  canSave,
  saveLabel,
  addAnother = null,
  onToggleAddAnother,
  onCancel,
  onSave,
  children,
}: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const entry = pickerEntry(entryId);

  return (
    <View style={[styles.root, { backgroundColor: T.bg }]}>
      <FormHeader
        title={`New ${entry.name}`}
        hue={entry.hue}
        glyph={entry.glyph}
        showChip={entry.id !== 'note'}
        onCancel={onCancel}
      />
      <FormBody>{children}</FormBody>
      <SaveBar
        hue={entry.hue}
        enabled={canSave}
        label={saveLabel}
        addAnother={addAnother}
        onToggleAddAnother={onToggleAddAnother}
        onSave={onSave}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
});
