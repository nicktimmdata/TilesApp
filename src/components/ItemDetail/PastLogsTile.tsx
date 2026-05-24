// PastLogsTile — compact past-logs tile for ItemDetail body.
// Shows up to 4 rows: mono time + abs date + source chip.
// Tap row → onSelectLog; tap "View all →" → onViewAll.
// Spec: docs/sessions/M1-S7.6-prep.md, v2 mock Surface A.

import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { listByItem, type RecentLogRow } from '../../db/actionLogsDao';
import { collapseByActionedAt, type CollapsedLog } from '../../lib/collapseLogs';
import { colors, spacing, type as typeStyles } from '../../theme/tokens';
import type { ColorTokens } from '../../theme/tokens';
import type { ID } from '../../types';

interface Props {
  itemId: ID;
  onSelectLog: (log: CollapsedLog) => void;
  onViewAll: () => void;
  refreshKey?: number;
}

// ── Abs date label ─────────────────────────────────────────────────────────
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
  const diffDays = diffMs / 86400_000;
  if (diffDays <= 7) return `${days[d.getDay()]} ${months[d.getMonth()]} ${d.getDate()}`;
  return `${months[d.getMonth()]} ${d.getDate()}`;
}

// ── Time label (HH:MM) ─────────────────────────────────────────────────────
function monoTime(iso: string): string {
  const d = new Date(iso);
  const hh = String(d.getHours()).padStart(2, '0');
  const mm = String(d.getMinutes()).padStart(2, '0');
  return `${hh}:${mm}`;
}

// ── Source chip color ──────────────────────────────────────────────────────
function sourceColor(source: string, T: ColorTokens): string {
  if (source === 'nfc') return T.teal;
  if (source === 'widget') return T.indigo;
  return T.fgFaint;
}

// ── Component ──────────────────────────────────────────────────────────────
export function PastLogsTile({ itemId, onSelectLog, onViewAll, refreshKey }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;

  const [logs, setLogs] = useState<RecentLogRow[] | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      // Fetch enough raw rows so that after collapsing we still have 5 collapsed
      // entries to detect overflow. 20 is generous for typical tap field counts.
      const rows = await listByItem(itemId, { limit: 20, offset: 0 });
      if (cancelled) return;
      setLogs(rows);
    })();
    return () => {
      cancelled = true;
    };
  }, [itemId, refreshKey]);

  const collapsed = logs ? collapseByActionedAt(logs) : null;
  const visible: CollapsedLog[] = collapsed ? collapsed.slice(0, 4) : [];
  const hasMore = (collapsed?.length ?? 0) > 4;

  return (
    <View style={[styles.tile, { backgroundColor: T.surface, borderColor: T.border }]}>
      {/* Tile header */}
      <View style={styles.tileHeader}>
        <Text style={[typeStyles.micro, { color: T.fgSubtle }]}>
          PAST LOGS
          {collapsed && collapsed.length > 0 && (
            <Text style={[typeStyles.micro, { color: T.fgFaint }]}>
              {' · '}{hasMore ? `${collapsed.length - 1}+` : collapsed.length}
            </Text>
          )}
        </Text>
        <Pressable onPress={onViewAll} hitSlop={8} accessibilityLabel="View all logs">
          <Text style={[typeStyles.micro, { color: T.teal }]}>View all →</Text>
        </Pressable>
      </View>

      {/* Loading */}
      {collapsed === null && (
        <View style={styles.center}>
          <ActivityIndicator size="small" color={T.fgFaint} />
        </View>
      )}

      {/* Empty */}
      {collapsed !== null && visible.length === 0 && (
        <View style={styles.emptyRow}>
          <Text style={[typeStyles.caption, { color: T.fgFaint, fontStyle: 'italic' }]}>
            Nothing logged yet
          </Text>
        </View>
      )}

      {/* Log rows */}
      {visible.map((log, i) => (
        <Pressable
          key={log.id}
          onPress={() => onSelectLog(log)}
          style={({ pressed }) => [
            styles.logRow,
            i > 0 && { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: T.divider },
            pressed && { backgroundColor: T.surface2 },
          ]}
        >
          {/* Mono time (32px wide) */}
          <Text style={[typeStyles.mono, styles.timeCol, { color: T.fgFaint }]}>
            {monoTime(log.actioned_at)}
          </Text>

          {/* Abs date */}
          <Text style={[typeStyles.caption, { color: T.fgMuted, flex: 1 }]}>
            {absDate(log.actioned_at)}
          </Text>

          {/* Source chip */}
          <Text
            style={[
              typeStyles.micro,
              {
                color: sourceColor(log.source, T),
                textTransform: 'uppercase',
                letterSpacing: 0.4,
              },
            ]}
          >
            {log.source}
          </Text>
        </Pressable>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    borderWidth: 1,
    borderRadius: 8,
    overflow: 'hidden',
    marginTop: spacing[5],
  },
  tileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
  },
  logRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    gap: spacing[2],
  },
  timeCol: {
    width: 38,
  },
  emptyRow: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
  },
  center: {
    paddingVertical: spacing[4],
    alignItems: 'center',
  },
});
