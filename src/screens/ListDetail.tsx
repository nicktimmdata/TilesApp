import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  BackHandler,
  FlatList,
  Modal,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ItemRow } from '../components/ItemRow';
import { LabelChip } from '../components/LabelChip';
import { QuickActionSheet } from '../components/QuickActionSheet';
import { NavShell } from '../components/nav/NavShell';
import type { ContextMenuConfig } from '../components/nav/ContextMenu';
import { getLatestActionByItemIds } from '../db/actionLogsDao';
import { archiveItem, getItemById, listItems } from '../db/itemsDao';
import {
  getAssignedLabels,
  getAssignedLabelsByEntities,
  type AssignedLabel,
} from '../db/labelsDao';
import {
  MembershipError,
  addMembership,
  getChildIdSet,
  listChildren,
  removeMembership,
} from '../db/membershipsDao';
import { DEFAULT_USER_ID } from '../lib/user';
import { primaryBehavior } from '../lib/behavior';
import { logTap, type LogTapInput } from '../lib/tapLog';
import {
  behaviorHue,
  colors,
  radius,
  spacing,
  type as typeStyles,
} from '../theme/tokens';
import type { ActionLog, ID, Item, ItemMembership } from '../types';

interface Props {
  listId: ID;
  onBack: () => void;
  onOpenList: (listId: ID) => void;
  onOpenItem: (itemId: ID) => void;
  onEdit: (itemId: ID) => void;
  onRefresh: () => void;
  promptForFields?: LogTapInput['promptForFields'];
}

interface ChildEntry {
  membership: ItemMembership;
  item: Item;
}

const T = colors.light;
const ARMED_TIMEOUT_MS = 3000;
const STATUS_BAR_HEIGHT =
  Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;

// List detail. Shows the children of a list-behavior item; supports add/remove
// of children and tap-to-log against the children. The list itself is also
// tappable on the dashboard — that path lives there, not here.
export function ListDetail({
  listId,
  onBack,
  onOpenList,
  onOpenItem,
  onEdit,
  onRefresh,
  promptForFields,
}: Props) {
  const [list, setList] = useState<Item | null>(null);
  const [labels, setLabels] = useState<AssignedLabel[]>([]);
  const [children, setChildren] = useState<ChildEntry[] | null>(null);
  const [latestActions, setLatestActions] = useState<Map<ID, ActionLog>>(
    new Map()
  );
  const [labelsByItem, setLabelsByItem] = useState<Map<ID, AssignedLabel[]>>(
    new Map()
  );
  const [armedId, setArmedId] = useState<ID | null>(null);
  const [removeMode, setRemoveMode] = useState(false);
  // Membership ids the user has marked for removal in the current remove
  // session. Nothing is written to the DB until "Done" commits; "Cancel"
  // (button or Android back) discards the set.
  const [pendingRemovals, setPendingRemovals] = useState<Set<ID>>(new Set());
  const [pickerOpen, setPickerOpen] = useState(false);
  const [sheetItem, setSheetItem] = useState<Item | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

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
        setArmedId((cur) => (cur === id ? null : cur));
        armedTimerRef.current = null;
      }, ARMED_TIMEOUT_MS);
    },
    [clearArmedTimer]
  );

  useEffect(() => () => clearArmedTimer(), [clearArmedTimer]);

  // Load the list + its children. reloadKey lets local mutations refetch.
  useEffect(() => {
    let cancelled = false;
    setError(null);
    (async () => {
      try {
        const [listItem, kids, lbls] = await Promise.all([
          getItemById(listId),
          listChildren(listId),
          getAssignedLabels(listId, 'item'),
        ]);
        if (cancelled) return;
        setList(listItem);
        setChildren(kids);
        setLabels(lbls);
        const childIds = kids.map((k) => k.item.id);
        const [latest, childLabels] = await Promise.all([
          getLatestActionByItemIds(childIds),
          getAssignedLabelsByEntities(childIds, 'item'),
        ]);
        if (cancelled) return;
        setLatestActions(latest);
        setLabelsByItem(childLabels);
      } catch (err: unknown) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [listId, reloadKey]);

  const refreshLocal = useCallback(() => setReloadKey((k) => k + 1), []);

  const handleLog = useCallback(
    async (entry: ChildEntry) => {
      const behavior = primaryBehavior(entry.item);
      if (!behavior) return;
      disarm();
      try {
        const result = await logTap({ item: entry.item, gesture: 'right_half_tap', promptForFields });
        if (!result.ok) {
          if (result.reason === 'cancelled') return;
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
    [disarm, promptForFields]
  );

  const handleDetail = useCallback(
    (entry: ChildEntry) => {
      disarm();
      if (entry.item.behaviors.includes('list')) {
        onOpenList(entry.item.id);
      } else {
        onOpenItem(entry.item.id);
      }
    },
    [onOpenList, onOpenItem, disarm]
  );

  const handleLongPress = useCallback(
    (entry: ChildEntry) => {
      disarm();
      setSheetItem(entry.item);
    },
    [disarm]
  );

  const handleSheetLog = useCallback(() => {
    if (!sheetItem) return;
    const entry = children?.find((c) => c.item.id === sheetItem.id);
    if (entry) handleLog(entry);
  }, [sheetItem, children, handleLog]);

  const handleSheetArchive = useCallback(async () => {
    if (!sheetItem) return;
    try {
      await archiveItem(sheetItem.id);
      // Drop locally so the row vanishes immediately. The list's children
      // table is membership-based so the row stays visually until the
      // archive filter on listChildren removes it on next reload.
      refreshLocal();
      onRefresh();
    } catch (err: unknown) {
      Alert.alert(
        'Archive failed',
        err instanceof Error ? err.message : String(err)
      );
    }
  }, [sheetItem, refreshLocal, onRefresh]);

  const handleSheetEdit = useCallback(() => {
    if (!sheetItem) return;
    onEdit(sheetItem.id);
  }, [sheetItem, onEdit]);

  // Tap a row in remove mode → mark it for removal. Visual: row vanishes
  // (filtered out below). DB write is deferred to commitRemovals().
  const markForRemoval = useCallback((entry: ChildEntry) => {
    setPendingRemovals((prev) => {
      const next = new Set(prev);
      next.add(entry.membership.id);
      return next;
    });
  }, []);

  const enterRemoveMode = useCallback(() => {
    disarm();
    setPendingRemovals(new Set());
    setRemoveMode(true);
  }, [disarm]);

  // Cancel: discard markings, exit remove mode. No DB writes.
  const cancelRemoveMode = useCallback(() => {
    setPendingRemovals(new Set());
    setRemoveMode(false);
  }, []);

  // Commit: delete every marked membership, then exit. On any failure, surface
  // and leave remove mode active so the user can decide what to do.
  const commitRemovals = useCallback(async () => {
    if (pendingRemovals.size === 0) {
      setRemoveMode(false);
      return;
    }
    try {
      for (const id of pendingRemovals) {
        await removeMembership(id);
      }
      setPendingRemovals(new Set());
      setRemoveMode(false);
      refreshLocal();
      onRefresh();
    } catch (err: unknown) {
      Alert.alert(
        'Remove failed',
        err instanceof Error ? err.message : String(err)
      );
    }
  }, [pendingRemovals, refreshLocal, onRefresh]);

  // Android hardware back: in remove mode, cancel instead of popping the
  // route. Listener mounts only while remove mode is active so the global
  // back behavior is undisturbed in normal mode.
  useEffect(() => {
    if (!removeMode) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      cancelRemoveMode();
      return true;
    });
    return () => sub.remove();
  }, [removeMode, cancelRemoveMode]);

  const handlePickItem = useCallback(
    async (item: Item) => {
      try {
        await addMembership({ parent_id: listId, child_id: item.id });
        setPickerOpen(false);
        refreshLocal();
        onRefresh();
      } catch (err: unknown) {
        const msg =
          err instanceof MembershipError
            ? err.message
            : err instanceof Error
              ? err.message
              : String(err);
        Alert.alert('Add failed', msg);
      }
    },
    [listId, refreshLocal, onRefresh]
  );

  const contextMenu: ContextMenuConfig = useMemo(
    () => ({
      title: list?.name ?? 'List',
      sections: [
        {
          label: 'Edit',
          items: [
            {
              id: 'remove-mode',
              name: 'Remove items',
              hint: 'Tap to remove',
              glyph: '−',
              onPress: enterRemoveMode,
            },
          ],
        },
      ],
    }),
    [list?.name, enterRemoveMode]
  );

  // FAB is hidden in remove mode — the bottom action bar (Cancel/Done)
  // takes its slot.
  const fab = removeMode
    ? undefined
    : { label: 'Add item', glyph: '+', onPress: () => setPickerOpen(true) };

  // Children with pending-removal entries filtered out so they visually
  // disappear immediately (the user has marked them for removal). Only
  // applies in remove mode; normal mode shows everything.
  const visibleChildren = useMemo(() => {
    if (!children) return null;
    if (!removeMode || pendingRemovals.size === 0) return children;
    return children.filter((c) => !pendingRemovals.has(c.membership.id));
  }, [children, removeMode, pendingRemovals]);

  return (
    <NavShell
      mode="stacked"
      title={list?.name ?? 'List'}
      onBack={onBack}
      action={removeMode ? undefined : { label: 'Edit', onPress: () => onEdit(listId) }}
      contextMenu={removeMode ? undefined : contextMenu}
      fab={fab}
    >
      <Pressable onPress={disarm} style={styles.body} android_disableSound>
        {error && (
          <View style={styles.errorBox}>
            <Text style={[typeStyles.body, { color: T.danger }]}>
              Failed to load: {error}
            </Text>
          </View>
        )}

        {labels.length > 0 && (
          <View style={styles.labelStrip}>
            {labels.map((l) => (
              <LabelChip key={l.id} label={l} />
            ))}
          </View>
        )}

        {removeMode && (
          <View style={styles.removeBanner}>
            <Text style={[typeStyles.caption, { color: T.fgMuted }]}>
              Tap a row to remove it from this list. The item itself stays.
            </Text>
          </View>
        )}

        {visibleChildren !== null && (
          <Text
            style={[typeStyles.caption, styles.countLine, { color: T.fgSubtle }]}
          >
            {visibleChildren.length}{' '}
            {visibleChildren.length === 1 ? 'item' : 'items'}
            {removeMode && pendingRemovals.size > 0
              ? ` · ${pendingRemovals.size} marked`
              : ''}
          </Text>
        )}

        {visibleChildren !== null && visibleChildren.length === 0 && !error && (
          <View style={styles.empty}>
            <Text style={[typeStyles.body, { color: T.fgSubtle }]}>
              {removeMode ? 'All items marked for removal.' : 'No items yet.'}
            </Text>
            {!removeMode && (
              <Text
                style={[typeStyles.caption, { color: T.fgFaint, marginTop: 4 }]}
              >
                Tap the “Add item” button to add one.
              </Text>
            )}
          </View>
        )}

        {visibleChildren !== null && visibleChildren.length > 0 && (
          <FlatList
            data={visibleChildren}
            keyExtractor={(c) => c.membership.id}
            onScrollBeginDrag={disarm}
            renderItem={({ item: entry }) =>
              removeMode ? (
                <RemoveRow
                  entry={entry}
                  onPress={() => markForRemoval(entry)}
                />
              ) : (
                (() => {
                  const childLabels = labelsByItem.get(entry.item.id) ?? [];
                  return (
                    <ItemRow
                      item={entry.item}
                      lastActionAt={latestActions.get(entry.item.id)?.actioned_at ?? null}
                      priorityLabel={
                        childLabels.find((l) => l.type_name === 'priority') ?? null
                      }
                      statusLabel={
                        childLabels.find((l) => l.type_name === 'status') ?? null
                      }
                      armed={armedId === entry.item.id}
                      onArm={() => armRow(entry.item.id)}
                      onLog={() => handleLog(entry)}
                      onDetail={() => handleDetail(entry)}
                      onLongPress={() => handleLongPress(entry)}
                    />
                  );
                })()
              )
            }
          />
        )}
      </Pressable>

      {removeMode && (
        <View style={styles.actionBar}>
          <Pressable
            onPress={cancelRemoveMode}
            style={({ pressed }) => [
              styles.actionBtn,
              styles.actionBtnSecondary,
              pressed && { backgroundColor: T.surface2 },
            ]}
            accessibilityRole="button"
          >
            <Text style={[typeStyles.body, { color: T.fgMuted }]}>Cancel</Text>
          </Pressable>
          <Pressable
            onPress={commitRemovals}
            style={({ pressed }) => [
              styles.actionBtn,
              styles.actionBtnPrimary,
              pressed && { opacity: 0.8 },
            ]}
            accessibilityRole="button"
          >
            <Text style={[typeStyles.body, { color: '#fff', fontWeight: '600' }]}>
              {pendingRemovals.size > 0
                ? `Remove ${pendingRemovals.size}`
                : 'Done'}
            </Text>
          </Pressable>
        </View>
      )}

      <AddItemPicker
        visible={pickerOpen}
        listName={list?.name ?? ''}
        listId={listId}
        onCancel={() => setPickerOpen(false)}
        onPick={handlePickItem}
      />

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

      {!list && !error && (
        <View style={styles.center}>
          <ActivityIndicator />
        </View>
      )}
    </NavShell>
  );
}

// In-place remove row. Lighter than ItemRow — single tap removes, no arming,
// no two-tap split, no last-action line. The hue bar matches the item's
// primary behavior so the row stays visually identifiable.
function RemoveRow({
  entry,
  onPress,
}: {
  entry: ChildEntry;
  onPress: () => void;
}) {
  const primary = primaryBehavior(entry.item);
  const hue = primary ? T[behaviorHue[primary]] : T.slate;

  return (
    <Pressable
      onPress={onPress}
      android_disableSound
      style={({ pressed }) => [
        styles.removeRow,
        pressed && { backgroundColor: T.surface2 },
      ]}
    >
      <View style={[styles.hueBar, { backgroundColor: hue }]} />
      <Text
        style={[typeStyles.body, styles.removeRowName, { color: T.fg }]}
        numberOfLines={1}
      >
        {entry.item.name}
      </Text>
      <Text style={[typeStyles.body, { color: T.danger }]}>− Remove</Text>
    </Pressable>
  );
}

// Modal item picker. Single-pick: tapping a row writes the membership and
// closes. No search yet (CONTEXT.md §11 — add when item count makes scrolling
// awkward). Includes other lists; cycle check at write time rejects bad ones.
function AddItemPicker({
  visible,
  listName,
  listId,
  onCancel,
  onPick,
}: {
  visible: boolean;
  listName: string;
  listId: ID;
  onCancel: () => void;
  onPick: (item: Item) => void;
}) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) {
      setItems(null);
      return;
    }
    let cancelled = false;
    setError(null);
    (async () => {
      try {
        // Re-fetch the child set on open — the prop set can be stale if the
        // parent hasn't re-rendered yet after a recent add.
        const [allItems, currentChildSet] = await Promise.all([
          listItems({ user_id: DEFAULT_USER_ID }),
          getChildIdSet(listId),
        ]);
        if (cancelled) return;
        const candidates = allItems.filter(
          (i) => i.id !== listId && !currentChildSet.has(i.id)
        );
        setItems(candidates);
      } catch (err: unknown) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [visible, listId]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onCancel}
      transparent={false}
    >
      <View style={styles.pickerScreen}>
        <View style={styles.pickerHeader}>
          <Pressable onPress={onCancel} accessibilityRole="button" hitSlop={8}>
            <Text style={[typeStyles.body, { color: T.fgMuted }]}>Cancel</Text>
          </Pressable>
          <Text
            style={[typeStyles.h2, styles.pickerTitle, { color: T.fg }]}
            numberOfLines={1}
          >
            Add to {listName}
          </Text>
          <View style={styles.pickerHeaderSpacer} />
        </View>

        {error && (
          <View style={styles.errorBox}>
            <Text style={[typeStyles.body, { color: T.danger }]}>{error}</Text>
          </View>
        )}

        {items === null && !error && (
          <View style={styles.center}>
            <ActivityIndicator />
          </View>
        )}

        {items !== null && items.length === 0 && (
          <View style={styles.empty}>
            <Text style={[typeStyles.body, { color: T.fgSubtle }]}>
              Nothing to add.
            </Text>
            <Text
              style={[typeStyles.caption, { color: T.fgFaint, marginTop: 4 }]}
            >
              Every other item is already in this list.
            </Text>
          </View>
        )}

        {items !== null && items.length > 0 && (
          <FlatList
            data={items}
            keyExtractor={(i) => i.id}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => onPick(item)}
                android_disableSound
                style={({ pressed }) => [
                  styles.pickerRow,
                  pressed && { backgroundColor: T.surface2 },
                ]}
              >
                <View
                  style={[
                    styles.hueBar,
                    {
                      backgroundColor: primaryBehavior(item)
                        ? T[behaviorHue[primaryBehavior(item)!]]
                        : T.slate,
                    },
                  ]}
                />
                <Text
                  style={[typeStyles.body, styles.pickerRowName, { color: T.fg }]}
                  numberOfLines={1}
                >
                  {item.name}
                </Text>
              </Pressable>
            )}
          />
        )}
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
  },
  labelStrip: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
    paddingHorizontal: spacing[5],
    paddingTop: spacing[3],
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
    paddingVertical: spacing[8],
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeBanner: {
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[3],
    backgroundColor: T.amberSoft,
    borderBottomWidth: 1,
    borderBottomColor: T.border,
  },
  actionBar: {
    flexDirection: 'row',
    gap: spacing[3],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderTopWidth: 1,
    borderTopColor: T.border,
    backgroundColor: T.surface,
  },
  actionBtn: {
    flex: 1,
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[4],
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnSecondary: {
    borderWidth: 1,
    borderColor: T.border,
    backgroundColor: T.surface,
  },
  actionBtnPrimary: {
    backgroundColor: T.danger,
  },
  removeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    backgroundColor: T.surface,
    borderBottomWidth: 1,
    borderBottomColor: T.divider,
  },
  removeRowName: {
    flex: 1,
  },
  hueBar: {
    width: 4,
    alignSelf: 'stretch',
    borderRadius: 2,
  },
  pickerScreen: {
    flex: 1,
    backgroundColor: T.bg,
    paddingTop: STATUS_BAR_HEIGHT,
  },
  pickerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: T.divider,
    backgroundColor: T.surface,
  },
  pickerTitle: {
    flex: 1,
    paddingHorizontal: spacing[3],
    textAlign: 'center',
  },
  pickerHeaderSpacer: {
    width: 60,
  },
  pickerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    backgroundColor: T.surface,
    borderBottomWidth: 1,
    borderBottomColor: T.divider,
  },
  pickerRowName: {
    flex: 1,
  },
});
