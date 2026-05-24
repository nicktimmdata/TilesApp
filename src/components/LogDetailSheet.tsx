// LogDetailSheet — shared bottom-sheet log detail modal.
// Used by PastLogsTile (ItemDetail) + ItemHistory screen.
// Surfaces C1 (Amox, no fields) + C2 (Migraine, with fields) from v2 mock.
// Spec: docs/sessions/M1-S7.6-prep.md, decision #4 + #5.

import { StyleSheet, ScrollView, Text, View, Pressable, ToastAndroid, useColorScheme } from 'react-native';
import { BottomSheet } from './BottomSheet';
import type { RecentLogRow } from '../db/actionLogsDao';
import { colors, radius, spacing, type as typeStyles } from '../theme/tokens';
import type { ColorTokens } from '../theme/tokens';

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

// ── Date/time formatting ───────────────────────────────────────────────────
function formatDateTime(iso: string): string {
  const d = new Date(iso);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const month = d.toLocaleString('default', { month: 'short' });
  const day = d.getDate();
  const year = d.getFullYear();
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const isToday =
    d.getFullYear() === today.getFullYear() &&
    d.getMonth() === today.getMonth() &&
    d.getDate() === today.getDate();
  const isYesterday =
    d.getFullYear() === yesterday.getFullYear() &&
    d.getMonth() === yesterday.getMonth() &&
    d.getDate() === yesterday.getDate();
  const dateStr = isToday ? 'Today' : isYesterday ? 'Yesterday' : `${month} ${day}, ${year}`;
  return `${hh}:${mm} · ${dateStr}`;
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
  if (row.value_json != null) return JSON.stringify(row.value_json);
  return null;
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
  const SKIP_PD = new Set(['pd-tap', 'pd-actioned_at']);
  const rows: { label: string; value: string }[] = [];

  for (const row of [log, ...relatedRows]) {
    const pdName = row.pd_name ?? row.property_def_id ?? '';
    if (SKIP_PD.has(pdName) || pdName === '') continue;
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
}

// ── Component ──────────────────────────────────────────────────────────────
export function LogDetailSheet({ visible, log, relatedRows, onClose, itemName }: Props) {
  const scheme = useColorScheme();
  const T = resolveT(scheme);

  const handleComingSoon = () => {
    ToastAndroid.show('Coming soon', ToastAndroid.SHORT);
  };

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      {/* Drag handle */}
      <View style={styles.handleWrap}>
        <View style={[styles.handle, { backgroundColor: T.borderStrong }]} />
      </View>

      {/* Header */}
      <View style={[styles.header, { borderBottomColor: T.divider }]}>
        <Text style={[typeStyles.h2, { color: T.fg, flex: 1 }]}>Log detail</Text>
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
            <Text style={[typeStyles.mono, { color: T.fg }]}>{formatDateTime(log.actioned_at)}</Text>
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
            <FieldsBlock log={log} relatedRows={relatedRows} T={T} />
          </View>
        </ScrollView>
      )}

      {/* Footer CTAs — ghost-render only; tap = "Coming soon" toast */}
      <View style={[styles.footer, { borderTopColor: T.divider }]}>
        <Pressable
          onPress={handleComingSoon}
          style={[styles.ghostBtn, { borderColor: T.amber }]}
          accessibilityLabel="Edit log (coming soon)"
        >
          <Text style={[typeStyles.body, { color: T.amber, fontWeight: '600' }]}>Edit</Text>
        </Pressable>
        <Pressable
          onPress={handleComingSoon}
          style={[styles.ghostBtn, { borderColor: T.danger }]}
          accessibilityLabel="Delete log (coming soon)"
        >
          <Text style={[typeStyles.body, { color: T.danger, fontWeight: '600' }]}>Delete</Text>
        </Pressable>
      </View>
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
