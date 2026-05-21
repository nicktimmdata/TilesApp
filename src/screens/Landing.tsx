// Landing — 6-tile module-rail. Replaces Dashboard-as-landing.
// Source: docs/design/project/landing-modulerail.jsx#ModuleRailLanding.
// Per docs/sessions/M1-S6.12-prep.md §2 (6-tile lock) + locked answer #1
// (tap-to-log preserved on Today tile rows).

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ItemRow } from '../components/ItemRow';
import { QuickActionSheet } from '../components/QuickActionSheet';
import { WidgetTile } from '../components/landing/WidgetTile';
import { getLatestActionByItemIds } from '../db/actionLogsDao';
import { getDatabase } from '../db/db';
import { archiveItem, listItems } from '../db/itemsDao';
import {
  getAssignedLabelsByEntities,
  type AssignedLabel,
} from '../db/labelsDao';
import { goalsOverdue } from '../derivations/goalsOverdue';
import type { DerivContext } from '../derivations/types';
import { primaryBehavior } from '../lib/behavior';
import { LANDING_TILES } from '../lib/landingTiles';
import { MODULES, type ModuleId } from '../lib/moduleNav';
import { logTap, type LogTapInput } from '../lib/tapLog';
import { DEFAULT_USER_ID } from '../lib/user';
import {
  colors,
  shadow,
  spacing,
  type as typeStyles,
} from '../theme/tokens';
import type { ActionLog, ID, Item } from '../types';

interface Props {
  refreshKey: number;
  onOpenDrawer: () => void;
  onOpenPicker: () => void;
  onOpenItem: (id: ID) => void;
  onOpenList: (id: ID) => void;
  onEdit: (id: ID) => void;
  onOpenModule: (id: ModuleId) => void;
  promptForFields?: LogTapInput['promptForFields'];
}

const ARMED_TIMEOUT_MS = 3000;
const TODAY_MAX_ROWS = 8;
const LISTS_MAX_ROWS = 3;
const STATUS_BAR_HEIGHT =
  Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;

export function Landing({
  refreshKey,
  onOpenDrawer,
  onOpenPicker,
  onOpenItem,
  onOpenList,
  onEdit,
  onOpenModule,
  promptForFields,
}: Props) {
  const T = colors.light;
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
  const [overdueItems, setOverdueItems] = useState<Item[]>([]);
  const armedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    (async () => {
      try {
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

        const dbHandle = await getDatabase();
        const ctx: DerivContext = {
          db: dbHandle as unknown as DerivContext['db'],
          asof: new Date().toISOString(),
        };
        const flagged: Item[] = [];
        for (const it of rows) {
          if (await goalsOverdue.compute(it, ctx)) flagged.push(it);
        }
        if (cancelled) return;
        setOverdueItems(flagged);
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

  const handleLog = useCallback(
    async (item: Item) => {
      const behavior = primaryBehavior(item);
      if (!behavior) return;
      disarm();
      try {
        const result = await logTap({ item, gesture: 'right_half_tap', promptForFields });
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
        Alert.alert(
          'Log failed',
          err instanceof Error ? err.message : String(err)
        );
      }
    },
    [disarm, promptForFields]
  );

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

  const handleLongPress = useCallback(
    (item: Item) => {
      disarm();
      setSheetItem(item);
    },
    [disarm]
  );

  const handleSheetLog = useCallback(() => {
    if (sheetItem) handleLog(sheetItem);
  }, [sheetItem, handleLog]);

  const handleSheetArchive = useCallback(async () => {
    if (!sheetItem) return;
    try {
      await archiveItem(sheetItem.id);
      setItems((prev) => prev?.filter((i) => i.id !== sheetItem.id) ?? prev);
    } catch (err: unknown) {
      Alert.alert(
        'Archive failed',
        err instanceof Error ? err.message : String(err)
      );
    }
  }, [sheetItem]);

  const handleSheetEdit = useCallback(() => {
    if (sheetItem) onEdit(sheetItem.id);
  }, [sheetItem, onEdit]);

  const lists = useMemo(
    () => (items ?? []).filter((it) => it.behaviors.includes('list')),
    [items]
  );
  const todayItems = useMemo(
    () => (items ?? []).slice(0, TODAY_MAX_ROWS),
    [items]
  );
  const todayMore = (items?.length ?? 0) - todayItems.length;
  const dateLabel = useMemo(formatToday, []);

  const counts: Record<ModuleId, number | null> = {
    pinned: null,
    today: items?.length ?? 0,
    calendar: null,
    inbox: null,
    notes: null,
    lists: lists.length,
  };

  const renderTileBody = (id: ModuleId): ReactNode => {
    if (id === 'today') {
      if (items === null) return <PlaceholderBody label="Loading…" />;
      if (items.length === 0)
        return <PlaceholderBody label="No items yet — tap + to create one" />;
      return (
        <>
          {todayItems.map((it) => (
            <ItemRow
              key={it.id}
              item={it}
              lastActionAt={latestActions.get(it.id)?.actioned_at ?? null}
              priorityLabel={
                (labelsByItem.get(it.id) ?? []).find(
                  (l) => l.type_name === 'priority'
                ) ?? null
              }
              statusLabel={
                (labelsByItem.get(it.id) ?? []).find(
                  (l) => l.type_name === 'status'
                ) ?? null
              }
              armed={armedId === it.id}
              onArm={() => armRow(it.id)}
              onLog={() => handleLog(it)}
              onDetail={() => handleDetail(it)}
              onLongPress={() => handleLongPress(it)}
            />
          ))}
          {todayMore > 0 && (
            <MoreRow label={`+ ${todayMore} more · open Lists`} />
          )}
        </>
      );
    }
    if (id === 'lists') {
      if (lists.length === 0) return <PlaceholderBody label="No lists yet" />;
      return (
        <>
          {lists.slice(0, LISTS_MAX_ROWS).map((l) => (
            <Pressable
              key={l.id}
              onPress={() => onOpenList(l.id)}
              style={({ pressed }) => [
                styles.listRow,
                pressed && { opacity: 0.7 },
              ]}
            >
              <Text style={[typeStyles.body, { color: T.fg }]}>{l.name}</Text>
            </Pressable>
          ))}
          {lists.length > LISTS_MAX_ROWS && (
            <MoreRow label={`+ ${lists.length - LISTS_MAX_ROWS} more`} />
          )}
        </>
      );
    }
    return <PlaceholderBody label="Coming in S6.15+" />;
  };

  return (
    <View style={[styles.root, { backgroundColor: T.bg }]}>
      <View
        style={[
          styles.header,
          { backgroundColor: T.surface, borderBottomColor: T.border },
        ]}
      >
        <Pressable onPress={onOpenDrawer} hitSlop={10}>
          <Text style={[styles.iconBtn, { color: T.fg }]}>☰</Text>
        </Pressable>
        <View style={styles.title}>
          <Text style={[typeStyles.h2, { color: T.fg }]}>Home</Text>
          <Text style={[typeStyles.caption, { color: T.fgSubtle }]}>
            {dateLabel}
          </Text>
        </View>
      </View>

      {error && (
        <View style={styles.errorBox}>
          <Text style={[typeStyles.body, { color: T.danger }]}>
            Failed to load: {error}
          </Text>
        </View>
      )}

      <ScrollView contentContainerStyle={styles.scrollBody}>
        {overdueItems.length > 0 && (
          <View style={styles.behindSection}>
            <Text style={[typeStyles.micro, styles.behindHeader, { color: T.danger }]}>
              WHAT'S BEHIND
            </Text>
            {overdueItems.map((it) => (
              <ItemRow
                key={it.id}
                item={it}
                lastActionAt={latestActions.get(it.id)?.actioned_at ?? null}
                priorityLabel={
                  (labelsByItem.get(it.id) ?? []).find(
                    (l) => l.type_name === 'priority'
                  ) ?? null
                }
                statusLabel={
                  (labelsByItem.get(it.id) ?? []).find(
                    (l) => l.type_name === 'status'
                  ) ?? null
                }
                armed={armedId === it.id}
                onArm={() => armRow(it.id)}
                onLog={() => handleLog(it)}
                onDetail={() => handleDetail(it)}
                onLongPress={() => handleLongPress(it)}
              />
            ))}
          </View>
        )}
        {LANDING_TILES.map((t) => {
          const m = MODULES.find((x) => x.id === t.id)!;
          const isToday = t.id === 'today';
          return (
            <WidgetTile
              key={t.id}
              hue={m.hue}
              glyph={m.glyph}
              name={m.name}
              count={counts[t.id]}
              seeLabel={isToday ? undefined : t.seeLabel}
              onHeaderTap={isToday ? undefined : () => onOpenModule(t.id)}
              padBody={t.padBody}
            >
              {renderTileBody(t.id)}
            </WidgetTile>
          );
        })}
      </ScrollView>

      <Pressable
        onPress={onOpenPicker}
        style={[styles.fab, shadow.md, { backgroundColor: T.slate }]}
        accessibilityRole="button"
        accessibilityLabel="New item"
      >
        <Text style={styles.fabText}>＋</Text>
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
    </View>
  );
}

function PlaceholderBody({ label }: { label: string }) {
  const T = colors.light;
  return (
    <View style={styles.placeholder}>
      <Text style={[typeStyles.caption, { color: T.fgSubtle }]}>{label}</Text>
    </View>
  );
}

function MoreRow({ label }: { label: string }) {
  const T = colors.light;
  return (
    <View style={styles.moreRow}>
      <Text style={[typeStyles.caption, { color: T.fgSubtle }]}>
        {label} <Text style={{ color: T.fgFaint }}>›</Text>
      </Text>
    </View>
  );
}

function formatToday(): string {
  const now = new Date();
  return now.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingTop: STATUS_BAR_HEIGHT },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[1],
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[3],
    borderBottomWidth: 1,
  },
  iconBtn: {
    fontSize: 20,
    paddingHorizontal: 6,
  },
  title: { flex: 1, paddingLeft: 4 },
  scrollBody: {
    paddingHorizontal: spacing[3],
    paddingTop: spacing[2],
    paddingBottom: 96,
  },
  errorBox: {
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[3],
  },
  behindSection: {
    marginBottom: spacing[3],
    paddingHorizontal: 4,
  },
  behindHeader: {
    paddingHorizontal: 10,
    paddingTop: 4,
    paddingBottom: 6,
    letterSpacing: 0.6,
  },
  placeholder: {
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  moreRow: {
    paddingHorizontal: 14,
    paddingTop: 8,
    paddingBottom: 4,
  },
  listRow: {
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  fab: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabText: {
    color: '#fff',
    fontSize: 22,
    lineHeight: 22,
  },
});
