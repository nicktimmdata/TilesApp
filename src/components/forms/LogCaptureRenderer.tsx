// Shared field-stack body for per-log-fields capture per dec-0026
// Amendment 2026-05-25. Used by both LogCaptureScreen (full-screen) and
// InlineLogCapture (ItemDetail row expand).
//
// `useLogCaptureValues` owns the value state + canSubmit derivation + row
// builder; `LogCaptureRenderer` renders the input stack stateless.

import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { StyleSheet, Text, View, useColorScheme } from 'react-native';
import { NumRow } from './NumRow';
import { TextAreaRow } from './TextAreaRow';
import { TextRow } from './TextRow';
import { RadioRow } from './RadioRow';
import { ChipRow } from './ChipRow';
import { Chip } from './Chip';
import { FieldLabel } from './FieldLabel';
import { customFieldValueToRow } from '../../lib/customFieldTypes';
import {
  colors,
  spacing,
  type as typeStyles,
  type ColorTokens,
} from '../../theme/tokens';
import type { LogFieldDef, RecordActionFieldInput } from '../../types';

export function useLogCaptureValues(
  fields: LogFieldDef[],
  initial?: Record<string, unknown>
) {
  const [values, setValues] = useState<Record<string, unknown>>(initial ?? {});

  useEffect(() => {
    if (initial) setValues(initial);
  }, [initial]);

  const canSubmit = useMemo(
    () => fields.every((f) => !f.required || values[f.property_def_id] != null),
    [fields, values]
  );

  function setValue(pdId: string, v: unknown) {
    setValues((prev) => ({ ...prev, [pdId]: v }));
  }

  function buildRows(): RecordActionFieldInput[] {
    const rows: RecordActionFieldInput[] = [];
    for (const f of fields) {
      const v = values[f.property_def_id];
      if (v == null && !f.required) continue;
      const row = customFieldValueToRow(f.config, v);
      rows.push({ property_def_id: f.property_def_id, ...row });
    }
    return rows;
  }

  return { values, setValue, canSubmit, buildRows };
}

interface RendererProps {
  fields: LogFieldDef[];
  values: Record<string, unknown>;
  setValue: (pdId: string, v: unknown) => void;
}

export function LogCaptureRenderer({ fields, values, setValue }: RendererProps) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;

  return (
    <View>
      {fields.map((f) => (
        <View key={f.property_def_id} style={styles.fieldBlock}>
          <FieldLabel optional={!f.required}>{f.name}</FieldLabel>
          {renderInput(f, values[f.property_def_id], (v) => setValue(f.property_def_id, v), T)}
        </View>
      ))}
    </View>
  );
}

function renderInput(
  f: LogFieldDef,
  value: unknown,
  onChange: (v: unknown) => void,
  T: ColorTokens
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
          {unit && <Text style={[typeStyles.caption, { color: T.fgMuted }]}>{unit}</Text>}
        </View>
      );
    }
    case 'text':
      return f.config.multiline ? (
        <TextAreaRow
          value={typeof value === 'string' ? value : ''}
          onChangeText={onChange}
          placeholder="…"
        />
      ) : (
        <TextRow
          value={typeof value === 'string' ? value : ''}
          onChangeText={onChange}
          placeholder="…"
        />
      );
    case 'multitag': {
      const selected = Array.isArray(value) ? (value as string[]) : [];
      return (
        <ChipRow>
          {f.config.options.map((opt) => (
            <Chip
              key={opt}
              on={selected.includes(opt)}
              onPress={() => {
                const next = selected.includes(opt)
                  ? selected.filter((x) => x !== opt)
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
          options={[
            { value: 'yes', label: 'Yes' },
            { value: 'no', label: 'No' },
          ]}
          selected={value === true ? 'yes' : value === false ? 'no' : null}
          onSelect={(s) => onChange(s === 'yes')}
        />
      );
  }
}

const styles = StyleSheet.create({
  fieldBlock: { marginBottom: spacing[4] },
});
