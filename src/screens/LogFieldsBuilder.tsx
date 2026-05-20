// LogFieldsBuilder — manages an item's log-field template (the set of pds
// tracked in behavior_config['per-log-fields'].tracked_properties).
//
// Two modes (R3 dec-0025 + plan Resolutions block 2026-05-20):
//   'edit'       — item exists. Reads via resolveLogFields, writes directly
//                  via createScoped + recordAction (pd-tracked_properties).
//                  Mounted as a full-screen route (FormShell chrome).
//   'pre-create' — item NOT yet created. Reads/writes a pending array in
//                  parent state. ZERO DAO calls. Uniqueness check runs against
//                  pending array only. Mounted as a BottomSheet body — caller
//                  provides the sheet chrome; we render bare content.
//
// NS-3 mental model: each item owns its log template.

import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { FormShell } from '../components/forms/FormShell';
import { FieldLabel } from '../components/forms/FieldLabel';
import { AddFieldSheet } from '../components/forms/AddFieldSheet';
import { FieldDetailSheet } from '../components/forms/FieldDetailSheet';
import { createScoped } from '../db/propertyDefsDao';
import { resolveLogFields } from '../lib/logFieldsResolve';
import { recordAction } from '../db/writePath';
import { newId } from '../lib/id';
import { DEFAULT_USER_ID } from '../lib/user';
import { CUSTOM_FIELD_TYPE_TO_PD_TYPE } from '../lib/customFieldTypes';
import { colors, spacing, type as typeStyles } from '../theme/tokens';
import type {
  CustomFieldConfig,
  CustomFieldType,
  ID,
  JSONValue,
  LogFieldDef,
} from '../types';

export interface PendingCustomField {
  name: string;
  config: CustomFieldConfig;
  required: boolean;
}

type EditProps = {
  mode: 'edit';
  itemId: ID;
  itemName: string;
  onBack: () => void;
  onSaved: () => void;
};

type PreCreateProps = {
  mode: 'pre-create';
  itemName: string;
  pendingCustomFields: PendingCustomField[];
  setPendingCustomFields: (next: PendingCustomField[]) => void;
  onClose: () => void;
};

export type LogFieldsBuilderProps = EditProps | PreCreateProps;

export function LogFieldsBuilder(props: LogFieldsBuilderProps) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const [editFields, setEditFields] = useState<LogFieldDef[] | null>(props.mode === 'edit' ? null : []);
  const [addOpen, setAddOpen] = useState(false);
  const [detailType, setDetailType] = useState<CustomFieldType | null>(null);
  const [saving, setSaving] = useState(false);

  const editItemId = props.mode === 'edit' ? props.itemId : null;
  useEffect(() => {
    if (props.mode !== 'edit' || editItemId === null) return;
    let cancelled = false;
    (async () => {
      const list = await resolveLogFields(editItemId);
      if (!cancelled) setEditFields(list);
    })();
    return () => { cancelled = true; };
  }, [props.mode, editItemId]);

  // Display rows — uniform shape between modes.
  type Row = { key: string; name: string; typeLabel: string; required: boolean; source: 'system' | 'scoped' | 'shared' | 'pending' };
  const rows: Row[] | null = props.mode === 'edit'
    ? (editFields === null ? null : editFields.map(f => ({
        key: f.property_def_id,
        name: f.name,
        typeLabel: f.fieldType,
        required: f.required,
        source: f.source,
      })))
    : props.pendingCustomFields.map((cf, i) => ({
        key: `pending-${i}`,
        name: cf.name,
        typeLabel: cf.config.type,
        required: cf.required,
        source: 'pending' as const,
      }));

  const existingNames = (rows ?? []).map(r => r.name.toLowerCase().trim());

  const handleAddField = useCallback(async (input: { name: string; config: CustomFieldConfig; required: boolean }) => {
    if (props.mode === 'pre-create') {
      // ZERO DAO. Append to pending array. Uniqueness against pending only.
      if (existingNames.includes(input.name.toLowerCase().trim())) {
        // No-op — FieldDetailSheet's canSave doesn't include uniqueness; we
        // silently reject the dupe. (Future polish: surface to user.)
        setDetailType(null);
        return;
      }
      props.setPendingCustomFields([
        ...props.pendingCustomFields,
        { name: input.name, config: input.config, required: input.required },
      ]);
      setDetailType(null);
      return;
    }

    // edit mode: write to DAO.
    if (editFields === null) return;
    if (existingNames.includes(input.name.toLowerCase().trim())) {
      setDetailType(null);
      return;
    }
    setSaving(true);
    try {
      const pdId = `pd-${newId()}`;
      const validation: Record<string, JSONValue> = {
        fieldType: input.config.type,
        required: input.required,
      };
      if (input.config.type === 'scale') {
        validation.min = input.config.min;
        validation.max = input.config.max;
      }
      if (input.config.type === 'number' && input.config.unit) {
        validation.unit = input.config.unit;
      }
      if (input.config.type === 'multitag') {
        validation.options = input.config.options;
      }
      await createScoped({
        id: pdId,
        name: input.name,
        type: CUSTOM_FIELD_TYPE_TO_PD_TYPE[input.config.type],
        parent_item_id: props.itemId,
        validation,
      });
      const nextTracked = [...editFields.map(f => f.property_def_id), pdId];
      await recordAction({
        item_id: props.itemId,
        user_id: DEFAULT_USER_ID,
        source: 'manual',
        behavior: 'per-log-fields',
        fields: [
          { property_def_id: 'pd-tracked_properties', value_json: nextTracked as unknown as JSONValue },
        ],
      });
      const refreshed = await resolveLogFields(props.itemId);
      setEditFields(refreshed);
      setDetailType(null);
    } finally {
      setSaving(false);
    }
  }, [props, editFields, existingNames]);

  // Body content — shared between modes.
  const body = (
    <>
      <Text style={[typeStyles.h2, { color: T.fg }]}>Log template</Text>
      <Text style={[typeStyles.caption, { color: T.fgSubtle, marginBottom: spacing[4] }]}>
        What to capture each time you log <Text style={{ fontWeight: '600' }}>{props.itemName}</Text>
      </Text>

      {rows === null ? (
        <ActivityIndicator />
      ) : (
        <ScrollView>
          <FieldLabel>{`Fields (${rows.length})`}</FieldLabel>
          {rows.length === 0 && (
            <Text style={[typeStyles.caption, { color: T.fgFaint, padding: spacing[4] }]}>
              No fields yet. Tap "+ Add field" to define what to capture.
            </Text>
          )}
          {rows.map(r => (
            <View
              key={r.key}
              style={[styles.row, { borderColor: T.border, backgroundColor: T.surface }]}
            >
              <View style={{ flex: 1 }}>
                <Text style={[typeStyles.body, { color: T.fg, fontWeight: '600' }]}>{r.name}</Text>
                <Text style={[typeStyles.caption, { color: T.fgSubtle }]}>
                  {r.typeLabel}
                  {r.required ? ' · required' : ''}
                  {r.source === 'scoped' ? ' · scoped'
                    : r.source === 'system' ? ' · system'
                    : r.source === 'pending' ? ' · pending'
                    : ''}
                </Text>
              </View>
            </View>
          ))}
          <Pressable
            onPress={() => setAddOpen(true)}
            disabled={saving}
            style={[styles.addBtn, { borderColor: T.borderStrong }]}
          >
            <Text style={[typeStyles.body, { color: T.teal, fontWeight: '600' }]}>
              + Add field
            </Text>
          </Pressable>
        </ScrollView>
      )}
    </>
  );

  const sheets = (
    <>
      <AddFieldSheet
        visible={addOpen}
        onCancel={() => setAddOpen(false)}
        onPickType={t => { setAddOpen(false); setDetailType(t); }}
      />
      <FieldDetailSheet
        visible={detailType !== null}
        fieldType={detailType ?? 'text'}
        onCancel={() => setDetailType(null)}
        onSave={handleAddField}
      />
    </>
  );

  if (props.mode === 'edit') {
    return (
      <>
        <FormShell
          entryId="tracker"
          canSave={true}
          saveLabel="Done"
          onCancel={props.onBack}
          onSave={props.onSaved}
        >
          {body}
        </FormShell>
        {sheets}
      </>
    );
  }

  // pre-create mode: bare content (caller provides BottomSheet chrome).
  return (
    <View style={[styles.preCreateBody, { backgroundColor: T.bg }]}>
      {body}
      <View style={styles.preCreateActions}>
        <Pressable onPress={props.onClose} accessibilityRole="button" hitSlop={8}>
          <Text style={[typeStyles.body, { color: T.teal, fontWeight: '600' }]}>
            Done
          </Text>
        </Pressable>
      </View>
      {sheets}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: spacing[3],
    borderWidth: 1,
    borderRadius: 8,
    marginBottom: spacing[2],
  },
  addBtn: {
    padding: spacing[3],
    borderWidth: 1,
    borderRadius: 8,
    borderStyle: 'dashed',
    alignItems: 'center',
    marginTop: spacing[3],
  },
  preCreateBody: { paddingHorizontal: spacing[5], paddingVertical: spacing[5] },
  preCreateActions: { flexDirection: 'row', justifyContent: 'flex-end', paddingTop: spacing[4] },
});
