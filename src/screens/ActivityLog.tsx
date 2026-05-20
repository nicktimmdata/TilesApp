import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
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
          renderItem={({ item }) => <Row log={item} />}
          contentContainerStyle={styles.list}
        />
      )}
    </View>
  );
}

function Row({ log }: { log: RecentLogRow }) {
  const time = formatTime(log.created_at);
  const valueStr = formatValue(log);
  return (
    <View style={styles.row}>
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
      {log.behavior && (
        <Text style={[typeStyles.caption, { color: T.fgFaint }]}>{log.behavior}</Text>
      )}
    </View>
  );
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
});
