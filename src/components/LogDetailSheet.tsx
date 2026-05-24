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

// ── Per-log-fields rows ────────────────────────────────────────────────────
function FieldsBlock({ log, T }: { log: RecentLogRow; T: ColorTokens }) {
  const rows: { label: string; value: string }[] = [];

  if (log.pd_name && log.pd_name !== 'pd-tap') {
    if (log.value_text != null) rows.push({ label: log.pd_name.replace(/^pd-/, ''), value: log.value_text });
    if (log.value_num != null) rows.push({ label: log.pd_name.replace(/^pd-/, ''), value: String(log.value_num) });
    if (log.value_date != null) rows.push({ label: log.pd_name.replace(/^pd-/, ''), value: log.value_date });
    if (log.value_json != null) rows.push({ label: log.pd_name.replace(/^pd-/, ''), value: JSON.stringify(log.value_json) });
  } else {
    if (log.value_text != null) rows.push({ label: 'value', value: log.value_text });
    if (log.value_num != null) rows.push({ label: 'value', value: String(log.value_num) });
    if (log.value_date != null) rows.push({ label: 'value', value: log.value_date });
    if (log.value_json != null) rows.push({ label: 'value', value: JSON.stringify(log.value_json) });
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
  onClose: () => void;
  itemName: string;
}

// ── Component ──────────────────────────────────────────────────────────────
export function LogDetailSheet({ visible, log, onClose, itemName }: Props) {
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
            <FieldsBlock log={log} T={T} />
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
