import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ItemRow } from '../components/ItemRow';
import { NavShell } from '../components/nav/NavShell';
import type { ContextMenuConfig } from '../components/nav/ContextMenu';
import {
  getLatestActionByItemIds,
  logAction,
} from '../db/actionLogsDao';
import { listItems } from '../db/itemsDao';
import { primaryBehavior } from '../lib/behavior';
import { handleScan } from '../lib/nfc';
import { DEFAULT_USER_ID } from '../lib/user';
import type { ViewId } from '../lib/nav';
import { colors, radius, spacing, type as typeStyles } from '../theme/tokens';
import type { ActionLog, ID, Item } from '../types';

interface Props {
  onNewItem: () => void;
  onRegisterTag: (prefilledUid?: string) => void;
  onScanLogged: () => void;
  onOpenGlobalSettings: () => void;
  refreshKey: number;
}

const T = colors.light;
const ARMED_TIMEOUT_MS = 3000;
const ACTIVE_VIEW: ViewId = 'all';

// __DEV__-only stub UIDs. Delete this block (and the dev section in the JSX)
// when the live react-native-nfc-manager scan path lands (S4.6).
const DEV_FAKE_UIDS = [
  'FAKE-UID-01',
  'FAKE-UID-02',
  'FAKE-UID-03',
  'FAKE-UID-UNBOUND',
] as const;

export function Dashboard({
  onNewItem,
  onRegisterTag,
  onScanLogged,
  onOpenGlobalSettings,
  refreshKey,
}: Props) {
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
      Alert.alert('Quick details', `Stats for "${item.name}" coming soon.`);
      disarm();
    },
    [disarm]
  );

  const handleDetail = useCallback(
    (item: Item) => {
      Alert.alert('Full detail', `Detail screen for "${item.name}" coming soon.`);
      disarm();
    },
    [disarm]
  );

  const openNewMenu = useCallback(() => {
    Alert.alert(
      'Add',
      undefined,
      [
        { text: 'New item', onPress: onNewItem },
        { text: 'Register NFC tag', onPress: () => onRegisterTag() },
        { text: 'Cancel', style: 'cancel' },
      ],
      // Explicit cancelable so the Android back button dismisses the dialog.
      // RN's default has been inconsistent across versions.
      { cancelable: true }
    );
  }, [onNewItem, onRegisterTag]);

  // Single entry point for any trigger source (NFC, dev simulate, future webhooks).
  // CONTEXT.md §2 — funnel everything through the same handler so future
  // integrations get the scan path's behavior for free.
  const runScan = useCallback(
    async (uid: string) => {
      try {
        const result = await handleScan(uid);
        switch (result.kind) {
          case 'logged':
            setLatestActions((prev) => {
              const next = new Map(prev);
              next.set(result.item.id, result.log);
              return next;
            });
            onScanLogged();
            return;
          case 'unbound':
            Alert.alert(
              'Tag not registered',
              `UID ${uid} isn't bound to any item. Register it now?`,
              [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Register', onPress: () => onRegisterTag(uid) },
              ]
            );
            return;
          case 'archived':
            Alert.alert(
              'Item archived',
              `"${result.item.name}" is archived. Unarchive it before logging.`
            );
            return;
          case 'orphan':
            Alert.alert(
              'Orphaned tag',
              'This tag points to an item that no longer exists. Re-register it.',
              [
                { text: 'Cancel', style: 'cancel' },
                { text: 'Re-register', onPress: () => onRegisterTag(uid) },
              ]
            );
            return;
          case 'no-behavior':
            Alert.alert(
              'No behavior',
              `"${result.item.name}" has no behaviors set. Edit the item first.`
            );
            return;
        }
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        Alert.alert('Scan failed', msg);
      }
    },
    [onRegisterTag, onScanLogged]
  );

  // All items in S4.5 are stubs — none wired to real behavior yet. They're
  // here so the ⋯ surface exists for users to discover.
  const contextMenu: ContextMenuConfig = useMemo(
    () => ({
      title: 'All items',
      sections: [
        {
          label: 'View',
          items: [
            { id: 'sort', name: 'Sort', hint: 'Recency', glyph: '⇅', onPress: stubAlert('Sort') },
            { id: 'group', name: 'Group by', hint: 'None', glyph: '⊞', onPress: stubAlert('Group by') },
            { id: 'density', name: 'Density', hint: 'Standard', glyph: '☰', onPress: stubAlert('Density') },
            { id: 'filter', name: 'Filter', glyph: '⌽', onPress: stubAlert('Filter') },
          ],
        },
        {
          label: 'This view',
          items: [
            { id: 'save', name: 'Save as new view', glyph: '☆', onPress: stubAlert('Save view') },
          ],
        },
      ],
    }),
    []
  );

  return (
    <NavShell
      title="All items"
      activeViewId={ACTIVE_VIEW}
      contextMenu={contextMenu}
      fab={{ label: 'New item', onPress: openNewMenu }}
      onPickView={() => {
        // Only one view today; nothing to switch to.
      }}
      onOpenGlobalSettings={onOpenGlobalSettings}
    >
      <Pressable onPress={disarm} style={styles.body} android_disableSound>
        {items !== null && (
          <Text style={[typeStyles.caption, styles.countLine, { color: T.fgSubtle }]}>
            {items.length} {items.length === 1 ? 'item' : 'items'}
          </Text>
        )}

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
              Tap the “New item” button to create your first one.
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
            ListFooterComponent={
              __DEV__ ? <DevSimulateScan onScan={runScan} /> : null
            }
          />
        )}

        {__DEV__ && items !== null && items.length === 0 && (
          <DevSimulateScan onScan={runScan} />
        )}
      </Pressable>
    </NavShell>
  );
}

function stubAlert(name: string): () => void {
  return () => Alert.alert(name, 'Coming in a later session.');
}

// __DEV__-only stub. Mirrors what react-native-nfc-manager will hand us when
// the live integration lands — a UID string. Delete with DEV_FAKE_UIDS.
function DevSimulateScan({ onScan }: { onScan: (uid: string) => void }) {
  return (
    <View style={styles.devBox}>
      <Text style={[typeStyles.micro, { color: T.fgSubtle, marginBottom: spacing[2] }]}>
        DEV — SIMULATE NFC SCAN
      </Text>
      <View style={styles.devChipRow}>
        {DEV_FAKE_UIDS.map((uid) => (
          <Pressable
            key={uid}
            onPress={() => onScan(uid)}
            style={({ pressed }) => [
              styles.devChip,
              pressed && { opacity: 0.7 },
            ]}
          >
            <Text style={[typeStyles.mono, { color: T.fgMuted }]}>{uid}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
  },
  countLine: {
    paddingHorizontal: spacing[5],
    paddingTop: spacing[3],
    paddingBottom: spacing[2],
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
  devBox: {
    marginTop: spacing[5],
    marginHorizontal: spacing[4],
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[3],
    borderWidth: 1,
    borderColor: T.borderStrong,
    borderRadius: radius.md,
    borderStyle: 'dashed',
    backgroundColor: T.surface2,
  },
  devChipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  devChip: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.sm,
    backgroundColor: T.surface,
    borderWidth: 1,
    borderColor: T.border,
  },
});
