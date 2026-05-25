// LogDetailSheet — shared bottom-sheet log detail modal.
// Used by PastLogsTile (ItemDetail) + ItemHistory screen.
// Surfaces C1 (Amox, no fields) + C2 (Migraine, with fields) from v2 mock.
// Spec: docs/sessions/M1-S7.6-prep.md, decision #4 + #5.
//
// M1-S7.8 (dec-0026 Amendment 2026-05-25): Edit graduates from stub to
// log-row edit (inline-in-sheet). Editable: per-log-fields values
// (severity/dose/notes/etc.) + actioned_at. Save writes a new field_set
// occurrence via recordAction at the edited actioned_at; item_properties
// UPSERT reflects the latest value. occurrence_id "supersede" semantics for
// edits are deferred — needs ADR clarification before any schema-level
// linking of edit rows to their originals.

import { useEffect, useMemo, useState } from 'react';
import {
  StyleSheet,
  ScrollView,
  Text,
  View,
  Pressable,
  ToastAndroid,
  useColorScheme,
} from 'react-native';
import { BottomSheet } from './BottomSheet';
import { DateTimePickerSheet } from './forms/DateTimePickerSheet';
import { EDRowField } from './forms/EDRowField';
import {
  LogCaptureRenderer,
  useLogCaptureValues,
} from './forms/LogCaptureRenderer';
import type { RecentLogRow } from '../db/actionLogsDao';
import { recordAction } from '../db/writePath';
import { formatDateTime12h } from '../lib/dates';
import { resolveLogFields } from '../lib/logFieldsResolve';
import { colors, radius, spacing, type as typeStyles } from '../theme/tokens';
import type { ColorTokens } from '../theme/tokens';
import type { LogFieldDef } from '../types';

// ── Action label mapping (NS-3: user-language) ─────────────────────────────
function actionLabel(log: RecentLogRow): string {
  const et: string = log.event_type; // widen to string — EventType = 'field_set' | 'lifecycle'
  if (et === 'field_set') {
    const name = log.pd_name ?? log.property_def_id ?? '';
    if (name === 'pd-tap' || name === '') return 'Logged';
    return `Logged ${name.replace(/^pd-/, '').replace(/-/g, ' ')}`;
  }
  if (et === 'lifecycle') {
    const payload = (log.payload ?? {}) as Record<string, unknown>;
    const kind = String(payload.action ?? payload.type ?? payload.kind ?? payload.lifecycle_type ?? '');
    if (kind === 'create') return 'Item created';
    if (kind === 'update') return 'Item updated';
    if (kind === 'behavior_config_regen') return 'Behavior config refreshed';
    if (kind === 'set_template') return 'Template set';
    if (kind === 'archive') return 'Item archived';
    if (kind === 'restore') return 'Item restored';
    if (kind) return kind.replace(/_/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase());
    return 'Lifecycle event';
  }
  // Future event_type values (tap, undo, skip, etc.) — user-friendly fallback
  return et.replace(/_/g, ' ').replace(/\b\w/g, (c: string) => c.toUpperCase());
}

// ── Source chip color ──────────────────────────────────────────────────────
function resolveT(scheme: 'light' | 'dark' | null | undefined): ColorTokens {
  return scheme === 'dark' ? colors.dark : colors.light;
}

function sourceColor(source: string, T: ColorTokens): string {
  if (source === 'nfc') return T.teal;
  if (source === 'widget') return T.indigo;
  return T.fgFaint;
}

// ── pd_name → user-facing label ────────────────────────────────────────────
const PD_LABEL_MAP: Record<string, string> = {
  'pd-severity': 'Severity',
  'pd-count': 'Count',
  'pd-checked': 'Checked',
  'pd-dose': 'Dose',
  'pd-note': 'Note',
  'pd-duration': 'Duration',
  'pd-rating': 'Rating',
  'pd-quantity': 'Quantity',
};

function userLabel(pdName: string): string {
  if (PD_LABEL_MAP[pdName]) return PD_LABEL_MAP[pdName];
  // Strip pd- prefix; title-case with spaces.
  return pdName
    .replace(/^pd-/, '')
    .replace(/-/g, ' ')
    .replace(/\b\w/g, (c: string) => c.toUpperCase());
}

function rowValue(row: RecentLogRow): string | null {
  if (row.value_text != null) return row.value_text;
  if (row.value_num != null) return String(row.value_num);
  if (row.value_date != null) return row.value_date;
  if (row.value_json != null) {
    const v = row.value_json;
    if (Array.isArray(v)) return v.join(', ');
    if (typeof v === 'object') return JSON.stringify(v);
    return String(v);
  }
  return null;
}

// Decode an action_logs row's stored value into the renderer's value space,
// keyed by the pd's config type. Mirrors customFieldValueToRow's inverse:
// scale/number → value_num; yesno → value_json (bool); multitag → value_json
// (array); text → value_text.
function decodeRowValue(
  row: RecentLogRow,
  field: LogFieldDef
): unknown {
  switch (field.config.type) {
    case 'scale':
    case 'number':
      return typeof row.value_num === 'number' ? row.value_num : null;
    case 'yesno':
      return typeof row.value_json === 'boolean' ? row.value_json : null;
    case 'multitag':
      return Array.isArray(row.value_json) ? row.value_json : [];
    case 'text':
      return typeof row.value_text === 'string' ? row.value_text : '';
  }
}

// ── Per-log-fields rows ────────────────────────────────────────────────────
// Renders field rows from the representative + all relatedRows.
// Skips pd-tap (shown as Action = "Logged") and pd-actioned_at (shown as Time).
function FieldsBlock({
  log,
  relatedRows = [],
  T,
}: {
  log: RecentLogRow;
  relatedRows?: RecentLogRow[];
  T: ColorTokens;
}) {
  const SKIP_PD_IDS = new Set(['pd-tap', 'pd-actioned_at']);
  const rows: { label: string; value: string }[] = [];

  for (const row of [log, ...relatedRows]) {
    const pdId = row.property_def_id ?? '';
    if (SKIP_PD_IDS.has(pdId) || pdId === '') continue;
    const pdName = row.pd_name ?? row.property_def_id ?? '';
    const val = rowValue(row);
    if (val !== null) {
      rows.push({ label: userLabel(pdName), value: val });
    }
  }

  if (rows.length === 0) {
    return (
      <View style={styles.fieldRow}>
        <Text style={[typeStyles.caption, { color: T.fgFaint, fontStyle: 'italic' }]}>
          No fields captured
        </Text>
      </View>
    );
  }

  return (
    <>
      {rows.map((r, i) => (
        <View key={i} style={styles.fieldRow}>
          <Text style={[typeStyles.micro, { color: T.fgSubtle, textTransform: 'uppercase', letterSpacing: 0.5 }]}>
            {r.label}
          </Text>
          <Text style={[typeStyles.mono, { color: T.fg }]} selectable>
            {r.value}
          </Text>
        </View>
      ))}
    </>
  );
}

// ── Props ──────────────────────────────────────────────────────────────────
interface Props {
  visible: boolean;
  log: RecentLogRow | null;
  relatedRows?: RecentLogRow[];
  onClose: () => void;
  itemName: string;
  // Caller refreshes its log feed when this fires (e.g. ItemDetail logBump).
  onEdited?: () => void;
}

// ── Component ──────────────────────────────────────────────────────────────
export function LogDetailSheet({
  visible,
  log,
  relatedRows,
  onClose,
  itemName,
  onEdited,
}: Props) {
  const scheme = useColorScheme();
  const T = resolveT(scheme);

  const [editing, setEditing] = useState(false);
  const [editFields, setEditFields] = useState<LogFieldDef[]>([]);
  const [initialValues, setInitialValues] = useState<Record<string, unknown>>({});
  const [editedActionedAt, setEditedActionedAt] = useState<string | null>(null);
  const [datetimePickerOpen, setDatetimePickerOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  // Reset edit state on visibility flip OR new log selected.
  useEffect(() => {
    if (!visible) {
      setEditing(false);
      setEditedActionedAt(null);
      setEditFields([]);
      setInitialValues({});
    }
  }, [visible, log?.id]);

  // Load real pd configs when entering edit mode (NOT synth from rows).
  // Lets scale/yesno/multitag render with correct primitives.
  useEffect(() => {
    if (!editing || !log) return;
    let cancelled = false;
    (async () => {
      const defs = await resolveLogFields(log.item_id);
      if (cancelled) return;
      const seed: Record<string, unknown> = {};
      const allRows = [log, ...(relatedRows ?? [])];
      for (const def of defs) {
        const match = allRows.find((r) => r.property_def_id === def.property_def_id);
        if (match) seed[def.property_def_id] = decodeRowValue(match, def);
      }
      setEditFields(defs);
      setInitialValues(seed);
    })();
    return () => {
      cancelled = true;
    };
  }, [editing, log, relatedRows]);

  const { values, setValue, buildRows } = useLogCaptureValues(editFields, initialValues);

  const handleComingSoon = () => {
    ToastAndroid.show('Coming soon', ToastAndroid.SHORT);
  };

  async function commitEdit() {
    if (!log || saving) return;
    setSaving(true);
    try {
      const rows = buildRows();
      await recordAction({
        item_id: log.item_id,
        user_id: log.user_id,
        source: 'manual',
        behavior: log.behavior ?? null,
        actioned_at: editedActionedAt ?? log.actioned_at,
        fields: rows,
      });
      setEditing(false);
      onEdited?.();
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      {/* Drag handle */}
      <View style={styles.handleWrap}>
        <View style={[styles.handle, { backgroundColor: T.borderStrong }]} />
      </View>

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: T.divider }]}>
        <Text style={[typeStyles.h2, { color: T.fg, flex: 1 }]}>
          {editing ? 'Edit log' : 'Log detail'}
        </Text>
        <Pressable onPress={onClose} hitSlop={8} accessibilityLabel="Close">
          <Text style={[typeStyles.body, { color: T.fgSubtle }]}>✕</Text>
        </Pressable>
      </View>

      {log && (
        <ScrollView style={styles.scroll} contentContainerStyle={styles.scrollContent}>
          {/* Item */}
          <View style={[styles.row, { borderBottomColor: T.divider }]}>
            <Text style={[typeStyles.micro, { color: T.fgSubtle, textTransform: 'uppercase', letterSpacing: 0.5 }]}>
              Item
            </Text>
            <Text style={[typeStyles.body, { color: T.fg }]}>{itemName}</Text>
          </View>

          {/* Action */}
          <View style={[styles.row, { borderBottomColor: T.divider }]}>
            <Text style={[typeStyles.micro, { color: T.fgSubtle, textTransform: 'uppercase', letterSpacing: 0.5 }]}>
              Action
            </Text>
            <Text style={[typeStyles.body, { color: T.fg }]}>{actionLabel(log)}</Text>
          </View>

          {/* Time */}
          <View style={[styles.row, { borderBottomColor: T.divider }]}>
            <Text style={[typeStyles.micro, { color: T.fgSubtle, textTransform: 'uppercase', letterSpacing: 0.5 }]}>
              Time
            </Text>
            {editing ? (
              <EDRowField
                label="When"
                value={formatDateTime12h(editedActionedAt ?? log.actioned_at)}
                onPress={() => setDatetimePickerOpen(true)}
              />
            ) : (
              <Text style={[typeStyles.mono, { color: T.fg }]}>
                {formatDateTime12h(log.actioned_at)}
              </Text>
            )}
          </View>

          {/* Source */}
          <View style={[styles.row, { borderBottomColor: T.divider }]}>
            <Text style={[typeStyles.micro, { color: T.fgSubtle, textTransform: 'uppercase', letterSpacing: 0.5 }]}>
              Source
            </Text>
            <Text
              style={[
                typeStyles.micro,
                {
                  color: sourceColor(log.source, T),
                  textTransform: 'uppercase',
                  letterSpacing: 0.5,
                  fontWeight: '600',
                },
              ]}
            >
              {log.source.toUpperCase()}
            </Text>
          </View>

          {/* Fields section */}
          <View style={[styles.fieldsSection, { borderBottomColor: T.divider }]}>
            <Text style={[typeStyles.micro, { color: T.fgSubtle, textTransform: 'uppercase', letterSpacing: 0.5, marginBottom: spacing[2] }]}>
              Fields
            </Text>
            {editing && editFields.length > 0 ? (
              <LogCaptureRenderer
                fields={editFields}
                values={values}
                setValue={setValue}
              />
            ) : (
              <FieldsBlock log={log} relatedRows={relatedRows} T={T} />
            )}
          </View>
        </ScrollView>
      )}

      {/* Footer CTAs */}
      <View style={[styles.footer, { borderTopColor: T.divider }]}>
        {editing ? (
          <>
            <Pressable
              onPress={() => {
                setEditing(false);
                setEditedActionedAt(null);
              }}
              style={[styles.ghostBtn, { borderColor: T.fgFaint }]}
              accessibilityLabel="Cancel edit"
            >
              <Text style={[typeStyles.body, { color: T.fgFaint }]}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={commitEdit}
              disabled={saving}
              style={[styles.ghostBtn, { borderColor: T.teal }]}
              accessibilityLabel="Save edit"
            >
              <Text
                style={[
                  typeStyles.body,
                  { color: saving ? T.fgFaint : T.teal, fontWeight: '600' },
                ]}
              >
                {saving ? 'Saving…' : 'Save'}
              </Text>
            </Pressable>
          </>
        ) : (
          <>
            <Pressable
              onPress={() => setEditing(true)}
              style={[styles.ghostBtn, { borderColor: T.amber }]}
              accessibilityLabel="Edit log"
            >
              <Text style={[typeStyles.body, { color: T.amber, fontWeight: '600' }]}>
                Edit
              </Text>
            </Pressable>
            <Pressable
              onPress={handleComingSoon}
              style={[styles.ghostBtn, { borderColor: T.danger }]}
              accessibilityLabel="Delete log (coming soon)"
            >
              <Text style={[typeStyles.body, { color: T.danger, fontWeight: '600' }]}>
                Delete
              </Text>
            </Pressable>
          </>
        )}
      </View>

      <DateTimePickerSheet
        visible={datetimePickerOpen}
        initial={
          editedActionedAt
            ? new Date(editedActionedAt)
            : log
              ? new Date(log.actioned_at)
              : undefined
        }
        mode="datetime"
        onConfirm={(iso) => {
          setEditedActionedAt(iso);
          setDatetimePickerOpen(false);
        }}
        onCancel={() => setDatetimePickerOpen(false)}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  handleWrap: {
    alignItems: 'center',
    paddingTop: spacing[2],
    paddingBottom: spacing[1],
  },
  handle: {
    width: 36,
    height: 4,
    borderRadius: 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[3],
    borderBottomWidth: 1,
  },
  scroll: {
    maxHeight: '70%' as unknown as number,
  },
  scrollContent: {
    paddingBottom: spacing[2],
  },
  row: {
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[3],
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: 4,
  },
  fieldsSection: {
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[3],
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  fieldRow: {
    paddingVertical: spacing[2],
    gap: 2,
  },
  footer: {
    flexDirection: 'row',
    gap: spacing[3],
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[4],
    borderTopWidth: 1,
  },
  ghostBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: spacing[3],
    borderRadius: radius.md,
    borderWidth: 1,
    backgroundColor: 'transparent',
  },
});
