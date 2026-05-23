import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { listByItem, type RecentLogRow } from '../db/actionLogsDao';
import { colors, radius, spacing, type as typeStyles } from '../theme/tokens';
import type { ID } from '../types';

interface Props {
  itemId: ID;
  onBack: () => void;
}

type FilterMode = 'all' | 'logs' | 'edits' | 'lifecycle';

const T = colors.light;
const STATUS_BAR_HEIGHT =
  Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;
const PAGE_SIZE = 200;

// Per-item chronological feed of action_logs (Light decision #3, S7.5).
// Read-only mirror of GlobalSettings → ActivityLog but scoped to one item.
// Filter chips bucket events; "Show internals" toggle reveals lifecycle
// noise (behavior_config_regen, set_template) hidden by default.
export function ItemHistory({ itemId, onBack }: Props) {
  const [logs, setLogs] = useState<RecentLogRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterMode>('all');
  const [showInternals, setShowInternals] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [selected, setSelected] = useState<RecentLogRow | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    setLogs(null);
    (async () => {
      try {
        const rows = await listByItem(itemId, { limit: PAGE_SIZE, offset: 0 });
        if (cancelled) return;
        setLogs(rows);
        setHasMore(rows.length === PAGE_SIZE);
      } catch (err: unknown) {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [itemId]);

  const loadMore = async () => {
    if (!logs || loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const next = await listByItem(itemId, {
        limit: PAGE_SIZE,
        offset: logs.length,
      });
      setLogs([...logs, ...next]);
      setHasMore(next.length === PAGE_SIZE);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    } finally {
      setLoadingMore(false);
    }
  };

  const { visible, counts } = useMemo(() => {
    const v: RecentLogRow[] = [];
    const c = { all: 0, logs: 0, edits: 0, lifecycle: 0 };
    if (!logs) return { visible: v, counts: c };
    for (const log of logs) {
      const cls = classify(log);
      if (cls.internal && !showInternals) continue;
      c.all++;
      c[cls.bucket]++;
      if (filter === 'all' || cls.bucket === filter) v.push(log);
    }
    return { visible: v, counts: c };
  }, [logs, filter, showInternals]);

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
        <Text style={[typeStyles.h2, { color: T.fg, flex: 1 }]}>History</Text>
        <View style={styles.toggleRow}>
          <Text style={[typeStyles.caption, { color: T.fgSubtle }]}>
            Internals
          </Text>
          <Switch
            value={showInternals}
            onValueChange={setShowInternals}
            accessibilityLabel="Show internal lifecycle events"
          />
        </View>
      </View>

      <View style={styles.chipStrip}>
        <Chip
          label="All"
          count={counts.all}
          active={filter === 'all'}
          onPress={() => setFilter('all')}
        />
        <Chip
          label="Logs"
          count={counts.logs}
          active={filter === 'logs'}
          onPress={() => setFilter('logs')}
        />
        <Chip
          label="Edits"
          count={counts.edits}
          active={filter === 'edits'}
          onPress={() => setFilter('edits')}
        />
        <Chip
          label="Lifecycle"
          count={counts.lifecycle}
          active={filter === 'lifecycle'}
          onPress={() => setFilter('lifecycle')}
        />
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

      {logs !== null && visible.length === 0 && !error && (
        <View style={styles.empty}>
          <Text style={[typeStyles.body, { color: T.fgSubtle }]}>
            {logs.length === 0 ? 'No history yet.' : 'No events match this filter.'}
          </Text>
        </View>
      )}

      {logs !== null && visible.length > 0 && (
        <FlatList
          data={visible}
          keyExtractor={(l) => l.id}
          renderItem={({ item }) => (
            <Row log={item} onPress={() => setSelected(item)} />
          )}
          contentContainerStyle={styles.list}
          ListFooterComponent={
            <Footer
              hasMore={hasMore}
              loading={loadingMore}
              onLoadMore={loadMore}
              loadedCount={logs.length}
            />
          }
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
                Event detail
              </Text>
              <Pressable onPress={() => setSelected(null)} hitSlop={8}>
                <Text
                  style={[
                    typeStyles.body,
                    { color: T.teal, fontWeight: '600' },
                  ]}
                >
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
                {selected.behavior && (
                  <DetailKV k="behavior" v={selected.behavior} />
                )}
                <DetailKV k="source" v={selected.source} />
                <DetailKV k="item_id" v={selected.item_id} />
                {selected.property_def_id && (
                  <DetailKV
                    k="property_def_id"
                    v={selected.property_def_id}
                  />
                )}
                {selected.pd_name && (
                  <DetailKV k="pd_name" v={selected.pd_name} />
                )}
                {selected.value_text != null && (
                  <DetailKV k="value_text" v={selected.value_text} />
                )}
                {selected.value_num != null && (
                  <DetailKV k="value_num" v={String(selected.value_num)} />
                )}
                {selected.value_date != null && (
                  <DetailKV k="value_date" v={selected.value_date} />
                )}
                {selected.value_json != null && (
                  <DetailKV
                    k="value_json"
                    v={JSON.stringify(selected.value_json, null, 2)}
                  />
                )}
                {selected.payload && (
                  <DetailKV
                    k="payload"
                    v={JSON.stringify(selected.payload, null, 2)}
                  />
                )}
              </ScrollView>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

function classify(log: RecentLogRow): {
  bucket: 'logs' | 'edits' | 'lifecycle';
  color: string;
  internal: boolean;
} {
  if (log.event_type === 'lifecycle') {
    const payload = (log.payload ?? {}) as Record<string, unknown>;
    const action = String(
      payload.action ?? payload.type ?? payload.kind ?? payload.lifecycle_type ?? ''
    );
    const internal =
      action === 'behavior_config_regen' || action === 'set_template';
    return {
      bucket: 'lifecycle',
      color: internal ? T.slate : T.plum,
      internal,
    };
  }
  if (log.behavior) return { bucket: 'logs', color: T.teal, internal: false };
  return { bucket: 'edits', color: T.amber, internal: false };
}

function Chip({
  label,
  count,
  active,
  onPress,
}: {
  label: string;
  count: number;
  active: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        active && styles.chipOn,
        pressed && { opacity: 0.7 },
      ]}
    >
      <Text
        style={[
          typeStyles.caption,
          { color: active ? T.surface : T.fg, fontWeight: '600' },
        ]}
      >
        {label}
      </Text>
      <Text
        style={[
          typeStyles.caption,
          { color: active ? T.borderStrong : T.fgFaint, marginLeft: 4 },
        ]}
      >
        {count}
      </Text>
    </Pressable>
  );
}

function Footer({
  hasMore,
  loading,
  onLoadMore,
  loadedCount,
}: {
  hasMore: boolean;
  loading: boolean;
  onLoadMore: () => void;
  loadedCount: number;
}) {
  if (loading) {
    return (
      <View style={styles.footer}>
        <ActivityIndicator />
      </View>
    );
  }
  if (hasMore) {
    return (
      <Pressable
        onPress={onLoadMore}
        style={({ pressed }) => [
          styles.loadMoreButton,
          pressed && { backgroundColor: T.surface2 },
        ]}
      >
        <Text style={[typeStyles.body, { color: T.teal, fontWeight: '600' }]}>
          Load older
        </Text>
      </Pressable>
    );
  }
  if (loadedCount > 0) {
    return (
      <View style={styles.footer}>
        <Text style={[typeStyles.caption, { color: T.fgFaint }]}>
          End of history · {loadedCount} event{loadedCount === 1 ? '' : 's'}
        </Text>
      </View>
    );
  }
  return null;
}

function DetailKV({ k, v }: { k: string; v: string }) {
  return (
    <View style={styles.kvRow}>
      <Text
        style={[typeStyles.caption, { color: T.fgSubtle, fontWeight: '600' }]}
      >
        {k}
      </Text>
      <Text style={[typeStyles.body, { color: T.fg }]} selectable>
        {v}
      </Text>
    </View>
  );
}

function Row({
  log,
  onPress,
}: {
  log: RecentLogRow;
  onPress: () => void;
}) {
  const cls = classify(log);
  const time = formatTime(log.actioned_at);
  const summary = formatSummary(log);
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        pressed && { backgroundColor: T.surface2 },
      ]}
    >
      <View style={[styles.bullet, { backgroundColor: cls.color }]} />
      <View style={styles.rowBody}>
        <View style={styles.rowHead}>
          <Text style={[typeStyles.caption, { color: cls.color, fontWeight: '600' }]}>
            {bucketLabel(cls.bucket, cls.internal)}
          </Text>
          <Text style={[typeStyles.caption, { color: T.fgFaint }]}>{time}</Text>
        </View>
        <Text
          style={[typeStyles.body, { color: T.fg }]}
          numberOfLines={2}
        >
          {summary}
        </Text>
      </View>
    </Pressable>
  );
}

function bucketLabel(
  bucket: 'logs' | 'edits' | 'lifecycle',
  internal: boolean
): string {
  if (internal) return 'Internal';
  if (bucket === 'logs') return 'Log';
  if (bucket === 'edits') return 'Edit';
  return 'Lifecycle';
}

function formatSummary(log: RecentLogRow): string {
  if (log.event_type === 'lifecycle' && log.payload) {
    return formatPayload(log.payload as Record<string, unknown>);
  }
  if (log.event_type === 'field_set') {
    const value = formatValue(log);
    const name = log.pd_name ?? log.property_def_id ?? '(unknown)';
    return value ? `${name} = ${value}` : name;
  }
  return log.event_type;
}

function formatPayload(payload: Record<string, unknown>): string {
  const entries = Object.entries(payload);
  const kindEntry = entries.find(
    ([k]) => k === 'action' || k === 'type' || k === 'kind' || k === 'lifecycle_type'
  );
  const rest = entries.filter(([k]) => k !== kindEntry?.[0]);
  const kind = kindEntry ? String(kindEntry[1]) : '';
  const tail = rest
    .map(([k, v]) => `${k}=${typeof v === 'object' ? JSON.stringify(v) : String(v)}`)
    .join(' ');
  return kind ? (tail ? `${kind} · ${tail}` : kind) : tail;
}

function formatValue(log: RecentLogRow): string {
  if (log.value_text != null) return log.value_text;
  if (log.value_num != null) return String(log.value_num);
  if (log.value_date != null) return log.value_date;
  if (log.value_json != null) return JSON.stringify(log.value_json);
  return '';
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${m}/${day} ${hh}:${mm}`;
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
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
  },
  chipStrip: {
    flexDirection: 'row',
    gap: spacing[1],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderBottomWidth: 1,
    borderBottomColor: T.divider,
    backgroundColor: T.surface,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: radius.sm,
    borderWidth: 1,
    borderColor: T.border,
    backgroundColor: T.surface,
  },
  chipOn: {
    backgroundColor: T.fg,
    borderColor: T.fg,
  },
  list: {
    paddingVertical: spacing[2],
  },
  row: {
    flexDirection: 'row',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: T.divider,
    backgroundColor: T.surface,
    gap: spacing[3],
  },
  bullet: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginTop: 6,
  },
  rowBody: {
    flex: 1,
    gap: 2,
  },
  rowHead: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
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
  footer: {
    paddingVertical: spacing[4],
    alignItems: 'center',
  },
  loadMoreButton: {
    paddingVertical: spacing[3],
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: T.divider,
    backgroundColor: T.surface,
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
