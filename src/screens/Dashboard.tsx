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
import { QuickActionSheet } from '../components/QuickActionSheet';
import { PickerSheet } from '../components/picker/PickerSheet';
import type { EntryId } from '../components/picker/PickerEntries';
import { NavShell } from '../components/nav/NavShell';
import type { ContextMenuConfig } from '../components/nav/ContextMenu';
import { getLatestActionByItemIds } from '../db/actionLogsDao';
import { archiveItem, listItems } from '../db/itemsDao';
import {
  getAssignedLabelsByEntities,
  type AssignedLabel,
} from '../db/labelsDao';
import { primaryBehavior } from '../lib/behavior';
import { logTap } from '../lib/tapLog';
import { DEFAULT_USER_ID } from '../lib/user';
import type { ViewId } from '../lib/nav';
import { colors, spacing, type as typeStyles } from '../theme/tokens';
import type { ActionLog, ID, Item } from '../types';

interface Props {
  onNewItem: (entryId: EntryId, initialName?: string) => void;
  onRegisterTag: (prefilledUid?: string) => void;
  onSimScan: (uid: string) => void;
  onOpenGlobalSettings: () => void;
  onOpenList: (listId: ID) => void;
  onOpenItem: (itemId: ID) => void;
  onEdit: (itemId: ID) => void;
  onPickView: (id: ViewId) => void;
  refreshKey: number;
}

const T = colors.light;
const ARMED_TIMEOUT_MS = 3000;
const ACTIVE_VIEW: ViewId = 'all';

export function Dashboard({
  onNewItem,
  onRegisterTag,
  onSimScan,
  onOpenGlobalSettings,
  onOpenList,
  onOpenItem,
  onEdit,
  onPickView,
  refreshKey,
}: Props) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [latestActions, setLatestActions] = useState<Map<ID, ActionLog>>(
    new Map()
  );
  const [labelsByItem, setLabelsByItem] = useState<Map<ID, AssignedLabel[]>>(
    new Map()
  );
  const [armedId, setArmedId] = useState<ID | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sheetItem, setSheetItem] = useState<Item | null>(null);
  const [pickerVisible, setPickerVisible] = useState(false);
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
        // Decision 0005 — hide Status=Done from the dashboard by default.
        const rows = await listItems({
          user_id: DEFAULT_USER_ID,
          exclude_done: true,
        });
        if (cancelled) return;
        const ids = rows.map((r) => r.id);
        const [latest, labels] = await Promise.all([
          getLatestActionByItemIds(ids),
          getAssignedLabelsByEntities(ids, 'item'),
        ]);
        if (cancelled) return;
        setItems(rows);
        setLatestActions(latest);
        setLabelsByItem(labels);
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
      disarm();
      try {
        const result = await logTap({ item, gesture: 'right_half_tap' });
        if (!result.ok) {
          Alert.alert('Tap not logged', `Reason: ${result.reason}`);
          return;
        }
        if (result.latest_log) {
          setLatestActions((prev) => {
            const next = new Map(prev);
            next.set(result.target_item_id, result.latest_log!);
            return next;
          });
        }
      } catch (err: unknown) {
        Alert.alert('Log failed', err instanceof Error ? err.message : String(err));
      }
    },
    [disarm]
  );

  const handleLongPress = useCallback(
    (item: Item) => {
      disarm();
      setSheetItem(item);
    },
    [disarm]
  );

  const handleSheetLog = useCallback(() => {
    if (!sheetItem) return;
    handleLog(sheetItem);
  }, [sheetItem, handleLog]);

  const handleSheetArchive = useCallback(async () => {
    if (!sheetItem) return;
    try {
      await archiveItem(sheetItem.id);
      // Drop locally so the row vanishes immediately rather than waiting
      // for the next refreshKey bump.
      setItems((prev) => prev?.filter((i) => i.id !== sheetItem.id) ?? prev);
    } catch (err: unknown) {
      Alert.alert(
        'Archive failed',
        err instanceof Error ? err.message : String(err)
      );
    }
  }, [sheetItem]);

  const handleSheetEdit = useCallback(() => {
    if (!sheetItem) return;
    onEdit(sheetItem.id);
  }, [sheetItem, onEdit]);

  const handleDetail = useCallback(
    (item: Item) => {
      disarm();
      if (item.behaviors.includes('list')) {
        onOpenList(item.id);
      } else {
        onOpenItem(item.id);
      }
    },
    [disarm, onOpenList, onOpenItem]
  );

  const openNewMenu = useCallback(() => {
    setPickerVisible(true);
  }, []);

  const handlePickerPick = useCallback(
    (entryId: EntryId, initialName: string) => {
      setPickerVisible(false);
      onNewItem(entryId, initialName.trim() || undefined);
    },
    [onNewItem]
  );

  const handlePickerRegisterTag = useCallback(() => {
    setPickerVisible(false);
    onRegisterTag();
  }, [onRegisterTag]);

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
      onPickView={onPickView}
      onOpenGlobalSettings={onOpenGlobalSettings}
      onSimScan={onSimScan}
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
            renderItem={({ item }) => {
              const labels = labelsByItem.get(item.id) ?? [];
              return (
                <ItemRow
                  item={item}
                  lastActionAt={latestActions.get(item.id)?.actioned_at ?? null}
                  priorityLabel={
                    labels.find((l) => l.type_name === 'priority') ?? null
                  }
                  statusLabel={
                    labels.find((l) => l.type_name === 'status') ?? null
                  }
                  armed={armedId === item.id}
                  onArm={() => armRow(item.id)}
                  onLog={() => handleLog(item)}
                  onDetail={() => handleDetail(item)}
                  onLongPress={() => handleLongPress(item)}
                />
              );
            }}
          />
        )}
      </Pressable>

      <QuickActionSheet
        visible={sheetItem !== null}
        item={sheetItem}
        lastAction={sheetItem ? latestActions.get(sheetItem.id) ?? null : null}
        assignedLabels={sheetItem ? labelsByItem.get(sheetItem.id) ?? [] : []}
        onClose={() => setSheetItem(null)}
        onLog={handleSheetLog}
        onArchive={handleSheetArchive}
        onEdit={handleSheetEdit}
      />

      <PickerSheet
        visible={pickerVisible}
        onPick={handlePickerPick}
        onRegisterTag={handlePickerRegisterTag}
        onClose={() => setPickerVisible(false)}
      />
    </NavShell>
  );
}

function stubAlert(name: string): () => void {
  return () => Alert.alert(name, 'Coming in a later session.');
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
});
