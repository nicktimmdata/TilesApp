import { useCallback, useEffect, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ItemRow } from '../components/ItemRow';
import {
  getLatestActionByItemIds,
  logAction,
} from '../db/actionLogsDao';
import { listItems } from '../db/itemsDao';
import { DEFAULT_USER_ID } from '../lib/user';
import { colors, radius, spacing, type as typeStyles } from '../theme/tokens';
import type { ActionLog, BehaviorName, ID, Item } from '../types';

interface Props {
  onAddItem: () => void;
  refreshKey: number;
}

const T = colors.light;
const STATUS_BAR_HEIGHT =
  Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;
const ARMED_TIMEOUT_MS = 3000;

function primaryBehavior(item: Item): BehaviorName | undefined {
  return item.behaviors.find((b) => b !== 'countable') ?? item.behaviors[0];
}

export function Dashboard({ onAddItem, refreshKey }: Props) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [latestActions, setLatestActions] = useState<Map<ID, ActionLog>>(
    new Map()
  );
  const [armedId, setArmedId] = useState<ID | null>(null);
  const [error, setError] = useState<string | null>(null);
  const armedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearArmedTimer = useCallback(() => {
    if (armedTimerRef.current) {
      clearTimeout(armedTimerRef.current);
      armedTimerRef.current = null;
    }
  }, []);

  const disarm = useCallback(() => {
    clearArmedTimer();
    setArmedId(null);
  }, [clearArmedTimer]);

  const armRow = useCallback(
    (id: ID) => {
      clearArmedTimer();
      setArmedId(id);
      armedTimerRef.current = setTimeout(() => {
        setArmedId((current) => (current === id ? null : current));
        armedTimerRef.current = null;
      }, ARMED_TIMEOUT_MS);
    },
    [clearArmedTimer]
  );

  useEffect(() => {
    return () => clearArmedTimer();
  }, [clearArmedTimer]);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    (async () => {
      try {
        const rows = await listItems({ user_id: DEFAULT_USER_ID });
        if (cancelled) return;
        const latest = await getLatestActionByItemIds(rows.map((r) => r.id));
        if (cancelled) return;
        setItems(rows);
        setLatestActions(latest);
      } catch (err: unknown) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  const handleLog = useCallback(
    async (item: Item) => {
      const behavior = primaryBehavior(item);
      if (!behavior) return;
      try {
        const log = await logAction({
          item_id: item.id,
          user_id: item.user_id,
          behavior,
          source: 'manual',
        });
        setLatestActions((prev) => {
          const next = new Map(prev);
          next.set(item.id, log);
          return next;
        });
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        Alert.alert('Log failed', msg);
      } finally {
        disarm();
      }
    },
    [disarm]
  );

  const handleQuickDetails = useCallback(
    (item: Item) => {
      // Stub — quick-stats surface is per-behavior and lands in a later session.
      Alert.alert('Quick details', `Stats for "${item.name}" coming soon.`);
      disarm();
    },
    [disarm]
  );

  const handleDetail = useCallback(
    (item: Item) => {
      // Stub — full detail / dashboard is per-behavior and lands in a later session.
      Alert.alert('Full detail', `Detail screen for "${item.name}" coming soon.`);
      disarm();
    },
    [disarm]
  );

  return (
    <Pressable
      onPress={disarm}
      style={styles.screen}
      android_disableSound
    >
      <View style={styles.header}>
        <View>
          <Text style={[typeStyles.title, { color: T.fg }]}>Items</Text>
          <Text style={[typeStyles.caption, { color: T.fgSubtle }]}>
            {items === null
              ? 'Loading…'
              : `${items.length} ${items.length === 1 ? 'item' : 'items'}`}
          </Text>
        </View>
        <Pressable
          onPress={onAddItem}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.addButton,
            pressed && { opacity: 0.7 },
          ]}
        >
          <Text style={styles.addButtonLabel}>+ New</Text>
        </Pressable>
      </View>

      {error && (
        <View style={styles.errorBox}>
          <Text style={[typeStyles.body, { color: T.danger }]}>
            Failed to load: {error}
          </Text>
        </View>
      )}

      {items !== null && items.length === 0 && !error && (
        <View style={styles.empty}>
          <Text style={[typeStyles.body, { color: T.fgSubtle }]}>
            No items yet.
          </Text>
          <Text style={[typeStyles.caption, { color: T.fgFaint, marginTop: 4 }]}>
            Tap “+ New” to create your first one.
          </Text>
        </View>
      )}

      {items !== null && items.length > 0 && (
        <FlatList
          data={items}
          keyExtractor={(it) => it.id}
          onScrollBeginDrag={disarm}
          renderItem={({ item }) => (
            <ItemRow
              item={item}
              lastActionAt={latestActions.get(item.id)?.actioned_at ?? null}
              armed={armedId === item.id}
              onArm={() => armRow(item.id)}
              onLog={() => handleLog(item)}
              onDetail={() => handleDetail(item)}
              onLongPress={() => handleQuickDetails(item)}
            />
          )}
        />
      )}
    </Pressable>
  );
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
    justifyContent: 'space-between',
    paddingHorizontal: spacing[5],
    paddingTop: spacing[5],
    paddingBottom: spacing[3],
  },
  addButton: {
    backgroundColor: T.teal,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.md,
  },
  addButtonLabel: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  errorBox: {
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[3],
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[6],
  },
});
