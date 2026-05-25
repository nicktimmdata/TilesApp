import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  View,
  useColorScheme,
} from 'react-native';
import { listByItem, type RecentLogRow } from '../db/actionLogsDao';
import { collapseByActionedAt, type CollapsedLog } from '../lib/collapseLogs';
import { formatTime12h } from '../lib/dates';
import { LogDetailSheet } from '../components/LogDetailSheet';
import { colors, radius, spacing, type as typeStyles } from '../theme/tokens';
import type { ColorTokens } from '../theme/tokens';
import type { ID } from '../types';

interface Props {
  itemId: ID;
  itemName?: string;
  onBack: () => void;
}

type FilterMode = 'all' | 'logs' | 'edits' | 'lifecycle';

const STATUS_BAR_HEIGHT =
  Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;
const PAGE_SIZE = 50;

// Per-item chronological feed of action_logs (Light decision #3, S7.5).
// S7.6: dual-mode — Developer view OFF = user-readable rows (time + abs date +
// source chip); ON = S7.5 debug-flavored view (event_type bullets, filter chips,
// lifecycle rows). Shared LogDetailSheet replaces JSON-dump Modal.
export function ItemHistory({ itemId, itemName, onBack }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;

  const [logs, setLogs] = useState<RecentLogRow[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<FilterMode>('all');
  // Developer view: OFF = end-user readable rows; ON = debug-flavored view.
  const [devView, setDevView] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [selected, setSelected] = useState<CollapsedLog | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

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
  }, [itemId, refreshKey]);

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
    const rawFiltered: RecentLogRow[] = [];
    const c = { all: 0, logs: 0, edits: 0, lifecycle: 0 };
    if (!logs) return { visible: [] as CollapsedLog[], counts: c };
    for (const log of logs) {
      const cls = classify(log);
      // In user-readable mode (devView OFF), hide internal lifecycle noise.
      if (cls.internal && !devView) continue;
      c.all++;
      c[cls.bucket]++;
      if (filter === 'all' || cls.bucket === filter) rawFiltered.push(log);
    }
    // Collapse field_set siblings only in end-user view (dev view shows raw rows).
    const v: CollapsedLog[] = devView
      ? rawFiltered.map((r) => ({ ...r, relatedRows: [] }))
      : collapseByActionedAt(rawFiltered);
    return { visible: v, counts: c };
  }, [logs, filter, devView]);

  return (
    <View style={[styles.screen, { backgroundColor: T.bg }]}>
      <View style={[styles.header, { borderBottomColor: T.border, backgroundColor: T.surface }]}>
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
        <Text style={[typeStyles.h2, { color: T.fg, flex: 1 }]}>Past logs</Text>
        <View style={styles.toggleRow}>
          <Text style={[typeStyles.caption, { color: T.fgSubtle }]}>
            Developer view
          </Text>
          <Switch
            value={devView}
            onValueChange={setDevView}
            accessibilityLabel="Developer view — show internal lifecycle events"
          />
        </View>
      </View>

      {/* Filter chips — only shown in developer view */}
      {devView && (
        <View style={[styles.chipStrip, { borderBottomColor: T.divider, backgroundColor: T.surface }]}>
          <Chip label="All" count={counts.all} active={filter === 'all'} onPress={() => setFilter('all')} T={T} />
          <Chip label="Logs" count={counts.logs} active={filter === 'logs'} onPress={() => setFilter('logs')} T={T} />
          <Chip label="Edits" count={counts.edits} active={filter === 'edits'} onPress={() => setFilter('edits')} T={T} />
          <Chip label="Lifecycle" count={counts.lifecycle} active={filter === 'lifecycle'} onPress={() => setFilter('lifecycle')} T={T} />
        </View>
      )}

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
          renderItem={({ item }) =>
            devView ? (
              <DevRow log={item} onPress={() => setSelected(item)} T={T} />
            ) : (
              <UserRow log={item} onPress={() => setSelected(item)} T={T} />
            )
          }
          contentContainerStyle={styles.list}
          ListFooterComponent={
            <Footer
              hasMore={hasMore}
              loading={loadingMore}
              onLoadMore={loadMore}
              loadedCount={logs.length}
              T={T}
            />
          }
        />
      )}

      <LogDetailSheet
        visible={selected !== null}
        log={selected}
        relatedRows={selected?.relatedRows}
        onClose={() => setSelected(null)}
        itemName={itemName ?? ''}
        onEdited={() => setRefreshKey((k) => k + 1)}
      />
    </View>
  );
}

// ── classify helper (unchanged from S7.5) ─────────────────────────────────
function classify(log: RecentLogRow): {
  bucket: 'logs' | 'edits' | 'lifecycle';
  color: string;
  internal: boolean;
} {
  const T = colors.light; // color only used in dev view where theme ≈ light; OK approximation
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

// ── User-readable row (devView OFF) ────────────────────────────────────────
function UserRow({
  log,
  onPress,
  T,
}: {
  log: RecentLogRow;
  onPress: () => void;
  T: ColorTokens;
}) {
  const time = formatTime12h(log.actioned_at);
  const date = absDate(log.actioned_at);
  const src = log.source;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.userRow,
        { borderBottomColor: T.divider, backgroundColor: pressed ? T.surface2 : T.surface },
      ]}
    >
      <Text style={[typeStyles.mono, styles.timeCol, { color: T.fgFaint }]}>{time}</Text>
      <Text style={[typeStyles.caption, { color: T.fgMuted, flex: 1 }]}>{date}</Text>
      <Text
        style={[
          typeStyles.micro,
          {
            color: src === 'nfc' ? T.teal : src === 'widget' ? T.indigo : T.fgFaint,
            textTransform: 'uppercase',
            letterSpacing: 0.4,
          },
        ]}
      >
        {src}
      </Text>
    </Pressable>
  );
}

// ── Developer-view row (devView ON — S7.5 debug flavor) ────────────────────
function DevRow({
  log,
  onPress,
  T,
}: {
  log: RecentLogRow;
  onPress: () => void;
  T: ColorTokens;
}) {
  const cls = classify(log);
  const time = formatTime(log.actioned_at);
  const summary = formatSummary(log);
  const occTag = log.occurrence_id ? log.occurrence_id.slice(-6) : '—';
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.devRow,
        { borderBottomColor: T.divider, backgroundColor: pressed ? T.surface2 : T.surface },
      ]}
    >
      <View style={[styles.bullet, { backgroundColor: cls.color }]} />
      <View style={styles.rowBody}>
        <View style={styles.rowHead}>
          <Text style={[typeStyles.caption, { color: cls.color, fontWeight: '600' }]}>
            {bucketLabel(cls.bucket, cls.internal)}
          </Text>
          <Text style={[typeStyles.caption, { color: T.fgFaint }]}>{time}</Text>
          <Text style={[typeStyles.mono, { color: T.fgFaint }]}>#{occTag}</Text>
        </View>
        <Text style={[typeStyles.body, { color: T.fg }]} numberOfLines={2}>
          {summary}
        </Text>
      </View>
    </Pressable>
  );
}

// ── Chip ──────────────────────────────────────────────────────────────────
function Chip({
  label,
  count,
  active,
  onPress,
  T,
}: {
  label: string;
  count: number;
  active: boolean;
  onPress: () => void;
  T: ColorTokens;
}) {
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.chip,
        { borderColor: T.border, backgroundColor: active ? T.fg : T.surface },
        pressed && { opacity: 0.7 },
      ]}
    >
      <Text style={[typeStyles.caption, { color: active ? T.surface : T.fg, fontWeight: '600' }]}>
        {label}
      </Text>
      <Text style={[typeStyles.caption, { color: active ? T.borderStrong : T.fgFaint, marginLeft: 4 }]}>
        {count}
      </Text>
    </Pressable>
  );
}

// ── Footer ────────────────────────────────────────────────────────────────
function Footer({
  hasMore,
  loading,
  onLoadMore,
  loadedCount,
  T,
}: {
  hasMore: boolean;
  loading: boolean;
  onLoadMore: () => void;
  loadedCount: number;
  T: ColorTokens;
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
          { borderTopColor: T.divider, backgroundColor: pressed ? T.surface2 : T.surface },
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

// ── Date/time helpers ─────────────────────────────────────────────────────
function absDate(iso: string): string {
  const d = new Date(iso);
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  const sameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();
  if (sameDay(d, today)) return 'Today';
  if (sameDay(d, yesterday)) return 'Yesterday';
  const days = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const diffMs = today.getTime() - d.getTime();
  if (diffMs / 86400_000 <= 7) return `${days[d.getDay()]} ${months[d.getMonth()]} ${d.getDate()}`;
  return `${months[d.getMonth()]} ${d.getDate()}`;
}

function formatTime(iso: string): string {
  const d = new Date(iso);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${m}/${day} ${hh}:${mm}`;
}

// ── Dev-view helpers (S7.5 carried forward) ───────────────────────────────
function bucketLabel(bucket: 'logs' | 'edits' | 'lifecycle', internal: boolean): string {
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

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    paddingTop: STATUS_BAR_HEIGHT,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderBottomWidth: 1,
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
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: radius.sm,
    borderWidth: 1,
  },
  list: {
    paddingVertical: spacing[2],
  },
  userRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderBottomWidth: StyleSheet.hairlineWidth,
    gap: spacing[2],
  },
  timeCol: {
    width: 64,
  },
  devRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderBottomWidth: StyleSheet.hairlineWidth,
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
  },
});
