import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { listRecentLogs, type RecentLogRow } from '../db/actionLogsDao';
import { colors, radius, spacing, type as typeStyles } from '../theme/tokens';

interface Props {
  onBack: () => void;
}

const T = colors.light;
const STATUS_BAR_HEIGHT =
  Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;

const LIMIT = 100;

// Debug surface for verifying event-sourced writes (CR4). Shows the most
// recent action_logs rows with key columns so phone-smoke can confirm taps,
// field_set values, and migrations actually land. Read-only; no edit / delete.
export function ActivityLog({ onBack }: Props) {
  const [logs, setLogs] = useState<RecentLogRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [selected, setSelected] = useState<RecentLogRow | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    (async () => {
      try {
        const rows = await listRecentLogs(LIMIT);
        if (!cancelled) setLogs(rows);
      } catch (err: unknown) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [reloadKey]);

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable
          onPress={onBack}
          accessibilityLabel="Back"
          hitSlop={6}
          style={({ pressed }) => [
            styles.backButton,
            pressed && { backgroundColor: T.surface2 },
          ]}
        >
          <Text style={[styles.backGlyph, { color: T.fgSubtle }]}>‹</Text>
        </Pressable>
        <Text style={[typeStyles.h2, { color: T.fg, flex: 1 }]}>Activity log</Text>
        <Pressable
          onPress={() => setReloadKey((k) => k + 1)}
          hitSlop={8}
          accessibilityLabel="Refresh"
        >
          <Text style={[typeStyles.body, { color: T.teal, fontWeight: '600' }]}>
            Refresh
          </Text>
        </Pressable>
      </View>

      {error && (
        <View style={styles.errorBox}>
          <Text style={[typeStyles.body, { color: T.danger }]}>{error}</Text>
        </View>
      )}

      {logs === null && !error && (
        <View style={styles.center}>
          <ActivityIndicator />
        </View>
      )}

      {logs !== null && logs.length === 0 && (
        <View style={styles.empty}>
          <Text style={[typeStyles.body, { color: T.fgSubtle }]}>No logs yet.</Text>
        </View>
      )}

      {logs !== null && logs.length > 0 && (
        <FlatList
          data={logs}
          keyExtractor={(l) => l.id}
          renderItem={({ item }) => (
            <Row log={item} onPress={() => setSelected(item)} />
          )}
          contentContainerStyle={styles.list}
        />
      )}

      <Modal
        visible={selected !== null}
        transparent
        animationType="fade"
        onRequestClose={() => setSelected(null)}
      >
        <View style={styles.modalScrim}>
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setSelected(null)}
          />
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={[typeStyles.h2, { color: T.fg, flex: 1 }]}>
                Log detail
              </Text>
              <Pressable onPress={() => setSelected(null)} hitSlop={8}>
                <Text style={[typeStyles.body, { color: T.teal, fontWeight: '600' }]}>
                  Close
                </Text>
              </Pressable>
            </View>
            {selected && (
              <ScrollView style={styles.modalScroll}>
                <DetailKV k="id" v={selected.id} />
                <DetailKV k="created_at" v={selected.created_at} />
                <DetailKV k="actioned_at" v={selected.actioned_at} />
                <DetailKV k="event_type" v={selected.event_type} />
                {selected.behavior && <DetailKV k="behavior" v={selected.behavior} />}
                <DetailKV k="source" v={selected.source} />
                <DetailKV k="item_id" v={selected.item_id} />
                {selected.item_name && <DetailKV k="item_name" v={selected.item_name} />}
                {selected.property_def_id && (
                  <DetailKV k="property_def_id" v={selected.property_def_id} />
                )}
                {selected.pd_name && <DetailKV k="pd_name" v={selected.pd_name} />}
                {selected.value_text != null && <DetailKV k="value_text" v={selected.value_text} />}
                {selected.value_num != null && <DetailKV k="value_num" v={String(selected.value_num)} />}
                {selected.value_date != null && <DetailKV k="value_date" v={selected.value_date} />}
                {selected.value_json != null && (
                  <DetailKV k="value_json" v={JSON.stringify(selected.value_json, null, 2)} />
                )}
                {selected.payload && (
                  <DetailKV k="payload" v={JSON.stringify(selected.payload, null, 2)} />
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

function DetailKV({ k, v }: { k: string; v: string }) {
  return (
    <View style={styles.kvRow}>
      <Text style={[typeStyles.caption, { color: T.fgSubtle, fontWeight: '600' }]}>
        {k}
      </Text>
      <Text style={[typeStyles.body, { color: T.fg }]} selectable>
        {v}
      </Text>
    </View>
  );
}

function Row({ log, onPress }: { log: RecentLogRow; onPress: () => void }) {
  const time = formatTime(log.created_at);
  const valueStr = formatValue(log);
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, pressed && { backgroundColor: T.surface2 }]}
    >
      <View style={styles.rowHead}>
        <Text style={[typeStyles.caption, { color: T.fgFaint }]}>{time}</Text>
        <EventBadge eventType={log.event_type} />
        <Text style={[typeStyles.caption, { color: T.fgFaint }]} numberOfLines={1}>
          {log.source}
        </Text>
      </View>
      <Text style={[typeStyles.body, { color: T.fg }]} numberOfLines={1}>
        {log.item_name ?? `(deleted item ${log.item_id})`}
      </Text>
      {(log.property_def_id || valueStr) && (
        <Text style={[typeStyles.caption, { color: T.fgSubtle }]} numberOfLines={2}>
          {log.pd_name ?? log.property_def_id ?? ''}{log.property_def_id && valueStr ? ' = ' : ''}{valueStr}
        </Text>
      )}
      {log.payload && (
        <Text style={[typeStyles.caption, { color: T.fgSubtle }]} numberOfLines={3}>
          {formatPayload(log.payload)}
        </Text>
      )}
      {log.behavior && (
        <Text style={[typeStyles.caption, { color: T.fgFaint }]}>{log.behavior}</Text>
      )}
    </Pressable>
  );
}

function formatPayload(payload: Record<string, unknown>): string {
  // Surface lifecycle kind first if present, then remaining keys compact.
  // Example: "goal_created · period=week target=1 direction=higher"
  const entries = Object.entries(payload);
  const kindEntry = entries.find(([k]) => k === 'action' || k === 'type' || k === 'kind' || k === 'lifecycle_type');
  const rest = entries.filter(([k]) => k !== kindEntry?.[0]);
  const kind = kindEntry ? String(kindEntry[1]) : '';
  const tail = rest
    .map(([k, v]) => `${k}=${typeof v === 'object' ? JSON.stringify(v) : String(v)}`)
    .join(' ');
  return kind ? (tail ? `${kind} · ${tail}` : kind) : tail;
}

function EventBadge({ eventType }: { eventType: string }) {
  const color =
    eventType === 'item_create' ? T.teal :
    eventType === 'field_set' ? T.amber ?? T.fg :
    eventType === 'lifecycle' ? T.fgSubtle :
    T.fgFaint;
  return (
    <View style={[styles.badge, { borderColor: color }]}>
      <Text style={[typeStyles.caption, { color, fontWeight: '600' }]}>{eventType}</Text>
    </View>
  );
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const ss = String(d.getSeconds()).padStart(2, '0');
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${m}/${day} ${hh}:${mm}:${ss}`;
}

function formatValue(log: RecentLogRow): string {
  if (log.value_text != null) return log.value_text;
  if (log.value_num != null) return String(log.value_num);
  if (log.value_date != null) return log.value_date;
  if (log.value_json != null) return JSON.stringify(log.value_json);
  return '';
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    backgroundColor: T.bg,
    paddingTop: STATUS_BAR_HEIGHT,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderBottomWidth: 1,
    borderBottomColor: T.border,
    backgroundColor: T.surface,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backGlyph: {
    fontSize: 24,
    lineHeight: 24,
  },
  list: {
    paddingVertical: spacing[2],
  },
  row: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: T.divider,
    backgroundColor: T.surface,
    gap: spacing[1],
  },
  rowHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  badge: {
    borderWidth: 1,
    borderRadius: radius.sm,
    paddingHorizontal: spacing[2],
    paddingVertical: 1,
  },
  errorBox: {
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[3],
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  empty: {
    paddingHorizontal: spacing[6],
    paddingVertical: spacing[8],
    alignItems: 'center',
  },
  modalScrim: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: spacing[4],
  },
  modalCard: {
    backgroundColor: T.surface,
    borderRadius: radius.lg,
    maxHeight: '85%',
    padding: spacing[4],
    flexShrink: 1,
  },
  modalHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: spacing[3],
  },
  modalScroll: {
    flexShrink: 1,
  },
  kvRow: {
    paddingVertical: spacing[2],
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: T.divider,
    gap: 2,
  },
});
