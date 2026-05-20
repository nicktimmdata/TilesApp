// PerLogFieldsSheet — post-tap capture sheet rendered when a tap lands on a
// per-log-fields item with non-empty tracked_properties. Per dec-0024
// key_lock #7. Mounted by App.tsx's tap handler via the promptForFields hook
// in tapLog.ts.

import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { BottomSheet } from '../BottomSheet';
import { NumRow } from './NumRow';
import { TextAreaRow } from './TextAreaRow';
import { TextRow } from './TextRow';
import { RadioRow } from './RadioRow';
import { ChipRow } from './ChipRow';
import { Chip } from './Chip';
import { FieldLabel } from './FieldLabel';
import { customFieldValueToRow } from '../../lib/customFieldTypes';
import { colors, spacing, type as typeStyles } from '../../theme/tokens';
import type { LogFieldDef, RecordActionFieldInput } from '../../types';

interface Props {
  visible: boolean;
  itemName: string;
  fields: LogFieldDef[];
  onCancel: () => void;
  onSubmit: (values: RecordActionFieldInput[]) => void;
}

export function PerLogFieldsSheet({ visible, itemName, fields, onCancel, onSubmit }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const [values, setValues] = useState<Record<string, unknown>>({});

  useEffect(() => {
    if (visible) setValues({});
  }, [visible]);

  const canSubmit = useMemo(() => {
    return fields.every(f => !f.required || values[f.property_def_id] != null);
  }, [fields, values]);

  function setValue(pdId: string, v: unknown) {
    setValues(prev => ({ ...prev, [pdId]: v }));
  }

  function handleSubmit() {
    const rows: RecordActionFieldInput[] = [];
    for (const f of fields) {
      const v = values[f.property_def_id];
      if (v == null && !f.required) continue;
      const row = customFieldValueToRow(f.config, v);
      rows.push({ property_def_id: f.property_def_id, ...row });
    }
    onSubmit(rows);
  }

  return (
    <BottomSheet visible={visible} onClose={onCancel}>
      <View style={[styles.body, { backgroundColor: T.bg }]}>
        <Text style={[typeStyles.h2, { color: T.fg, marginBottom: spacing[2] }]}>
          Log {itemName}
        </Text>
        <Text style={[typeStyles.caption, { color: T.fgSubtle, marginBottom: spacing[4] }]}>
          {fields.length} field{fields.length === 1 ? '' : 's'} to capture
        </Text>

        <ScrollView style={styles.scroll}>
          {fields.map(f => (
            <View key={f.property_def_id} style={styles.fieldBlock}>
              <FieldLabel optional={!f.required}>{f.name}</FieldLabel>
              {renderInput(f, values[f.property_def_id], v => setValue(f.property_def_id, v))}
            </View>
          ))}
        </ScrollView>

        <View style={styles.actions}>
          <Pressable onPress={onCancel} accessibilityRole="button" hitSlop={8}>
            <Text style={[typeStyles.body, { color: T.fgMuted }]}>Cancel</Text>
          </Pressable>
          <Pressable
            onPress={canSubmit ? handleSubmit : undefined}
            disabled={!canSubmit}
            accessibilityRole="button"
            hitSlop={8}
          >
            <Text style={[typeStyles.body, { color: canSubmit ? T.teal : T.fgFaint, fontWeight: '600' }]}>
              Log
            </Text>
          </Pressable>
        </View>
      </View>
    </BottomSheet>
  );
}

function renderInput(
  f: LogFieldDef,
  value: unknown,
  onChange: (v: unknown) => void,
): ReactNode {
  switch (f.config.type) {
    case 'scale': {
      const { min, max } = f.config;
      return (
        <NumRow
          value={typeof value === 'number' ? value : null}
          onChange={onChange}
          min={min}
          max={max}
        />
      );
    }
    case 'number': {
      const unit = f.config.unit;
      return (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <View style={{ flex: 1 }}>
            <NumRow value={typeof value === 'number' ? value : null} onChange={onChange} />
          </View>
          {unit && <Text style={typeStyles.caption}>{unit}</Text>}
        </View>
      );
    }
    case 'text':
      return f.config.multiline
        ? <TextAreaRow value={typeof value === 'string' ? value : ''} onChangeText={onChange} placeholder="…" />
        : <TextRow value={typeof value === 'string' ? value : ''} onChangeText={onChange} placeholder="…" />;
    case 'multitag': {
      const selected = Array.isArray(value) ? (value as string[]) : [];
      return (
        <ChipRow>
          {f.config.options.map(opt => (
            <Chip
              key={opt}
              on={selected.includes(opt)}
              onPress={() => {
                const next = selected.includes(opt)
                  ? selected.filter(x => x !== opt)
                  : [...selected, opt];
                onChange(next);
              }}
            >
              {opt}
            </Chip>
          ))}
        </ChipRow>
      );
    }
    case 'yesno':
      return (
        <RadioRow
          options={[{ value: 'yes', label: 'Yes' }, { value: 'no', label: 'No' }]}
          selected={value === true ? 'yes' : value === false ? 'no' : null}
          onSelect={s => onChange(s === 'yes')}
        />
      );
  }
}

const styles = StyleSheet.create({
  body: { paddingHorizontal: spacing[5], paddingVertical: spacing[5], maxHeight: '80%' },
  scroll: { maxHeight: 400 },
  fieldBlock: { marginBottom: spacing[4] },
  actions: { flexDirection: 'row', justifyContent: 'space-between', paddingTop: spacing[4] },
});
