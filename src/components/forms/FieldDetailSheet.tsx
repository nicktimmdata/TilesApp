// FieldDetailSheet — second step after AddFieldSheet's type pick. Captures
// the field name + type-specific config (min/max for scale, unit for number,
// options for multitag) + required toggle. Save returns a CustomFieldConfig
// + name; caller (LogFieldsBuilder) writes a property_defs row via
// propertyDefsDao.createScoped.

import { useEffect, useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { BottomSheet } from '../BottomSheet';
import { TextRow } from './TextRow';
import { NumRow } from './NumRow';
import { CommaListRow } from './CommaListRow';
import { RadioRow } from './RadioRow';
import { FieldLabel } from './FieldLabel';
import { colors, spacing, type as typeStyles } from '../../theme/tokens';
import type { CustomFieldConfig, CustomFieldType } from '../../types';

interface Props {
  visible: boolean;
  fieldType: CustomFieldType;
  onCancel: () => void;
  onSave: (input: { name: string; config: CustomFieldConfig; required: boolean }) => void;
}

export function FieldDetailSheet({ visible, fieldType, onCancel, onSave }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const [name, setName] = useState('');
  const [required, setRequired] = useState(false);
  const [scaleMin, setScaleMin] = useState<number | null>(1);
  const [scaleMax, setScaleMax] = useState<number | null>(5);
  const [unit, setUnit] = useState<string>('');
  const [tagOptions, setTagOptions] = useState<string[]>([]);

  useEffect(() => {
    if (visible) {
      setName('');
      setRequired(false);
      setScaleMin(1);
      setScaleMax(5);
      setUnit('');
      setTagOptions([]);
    }
  }, [visible]);

  const config: CustomFieldConfig | null = useMemo(() => {
    switch (fieldType) {
      case 'scale':
        if (scaleMin == null || scaleMax == null || scaleMax <= scaleMin) return null;
        return { type: 'scale', min: scaleMin, max: scaleMax };
      case 'number':
        return { type: 'number', unit: unit.trim() || undefined };
      case 'text':
        return { type: 'text' };
      case 'multitag':
        if (tagOptions.length === 0) return null;
        return { type: 'multitag', options: tagOptions };
      case 'yesno':
        return { type: 'yesno' };
    }
  }, [fieldType, scaleMin, scaleMax, unit, tagOptions]);

  const canSave = name.trim().length > 0 && config != null;

  function handleSave() {
    if (!canSave || !config) return;
    onSave({ name: name.trim(), config, required });
  }

  return (
    <BottomSheet visible={visible} onClose={onCancel}>
      <View style={[styles.body, { backgroundColor: T.bg }]}>
        <Text style={[typeStyles.h2, { color: T.fg, marginBottom: spacing[2] }]}>
          {TITLE[fieldType]}
        </Text>

        <FieldLabel>Name</FieldLabel>
        <TextRow value={name} onChangeText={setName} placeholder="Field name" autoFocus />

        {fieldType === 'scale' && (
          <>
            <FieldLabel>Min</FieldLabel>
            <NumRow value={scaleMin} onChange={setScaleMin} min={0} max={99} />
            <FieldLabel>Max</FieldLabel>
            <NumRow value={scaleMax} onChange={setScaleMax} min={1} max={100} />
          </>
        )}
        {fieldType === 'number' && (
          <>
            <FieldLabel optional>Unit</FieldLabel>
            <TextRow value={unit} onChangeText={setUnit} placeholder="e.g. psi, kg" />
          </>
        )}
        {fieldType === 'multitag' && (
          <>
            <FieldLabel>Options</FieldLabel>
            <CommaListRow value={tagOptions} onChange={setTagOptions} placeholder="One per line" />
          </>
        )}

        <FieldLabel optional>Required</FieldLabel>
        <RadioRow
          options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }]}
          selected={required ? 'yes' : 'no'}
          onSelect={v => setRequired(v === 'yes')}
        />

        <View style={styles.actions}>
          <Pressable onPress={onCancel} accessibilityRole="button" hitSlop={8}>
            <Text style={[typeStyles.body, { color: T.fgMuted }]}>Cancel</Text>
          </Pressable>
          <Pressable
            onPress={handleSave}
            disabled={!canSave}
            accessibilityRole="button"
            hitSlop={8}
          >
            <Text style={[typeStyles.body, { color: canSave ? T.teal : T.fgFaint, fontWeight: '600' }]}>
              Save field
            </Text>
          </Pressable>
        </View>
      </View>
    </BottomSheet>
  );
}

const TITLE: Record<CustomFieldType, string> = {
  scale: 'New scale field',
  number: 'New number field',
  text: 'New text field',
  multitag: 'New multi-tag field',
  yesno: 'New yes/no field',
};

const styles = StyleSheet.create({
  body: { paddingHorizontal: spacing[5], paddingVertical: spacing[5] },
  actions: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: spacing[5] },
});
