import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';
import { BehaviorChip } from '../components/BehaviorChip';
import { LabelChip } from '../components/LabelChip';
import { NavShell } from '../components/nav/NavShell';
import { GoalProgressChip } from '../components/item/GoalProgressChip';
import { GoalsTile } from '../components/item/GoalsTile';
import { PastLogsTile } from '../components/ItemDetail/PastLogsTile';
import { LogDetailSheet } from '../components/LogDetailSheet';
import type { CollapsedLog } from '../lib/collapseLogs';
import { getItemById, updateItem } from '../db/itemsDao';
import { getAssignedLabels, type AssignedLabel } from '../db/labelsDao';
import { listParents } from '../db/membershipsDao';
import * as goalsDao from '../db/goalsDao';
import { getDatabase } from '../db/db';
import { currentStreak } from '../derivations/currentStreak';
import { goalMet } from '../derivations/goalMet';
import { attendancePct } from '../derivations/lib/attendancePct';
import { windowBounds, previousPeriodStart } from '../derivations/lib/periodWindow';
import type { DerivContext } from '../derivations/types';
import { primaryBehavior } from '../lib/behavior';
import { logTap, type LogTapInput } from '../lib/tapLog';
import { resolveLogFields } from '../lib/logFieldsResolve';
import { InlineEditRow } from '../components/forms/InlineEditRow';
import { InlineLogCapture } from '../components/forms/InlineLogCapture';
import { behaviorHue, colors, radius, spacing, type as typeStyles } from '../theme/tokens';
import type { Goal, ID, Item, LogFieldDef, RecordActionFieldInput } from '../types';

interface Props {
  itemId: ID;
  onBack: () => void;
  onOpenList: (listId: ID) => void;
  onEdit: (itemId: ID) => void;
  onOpenGoalsBreakdown: (itemId: ID, goalId?: ID) => void;
  onOpenHistory: (itemId: ID, itemName?: string) => void;
  // Parent bumps this when returning from a route that may have mutated
  // goals (edit-item save, goals-breakdown back). Adds to useEffect deps so
  // chip + tile re-fetch without remounting ItemDetail. Fix #1 (s7 smoke).
  refreshKey?: number;
  promptForFields?: LogTapInput['promptForFields'];
}

// Decision 0001 — internal label_type.name → user-facing section header.
const SECTION_TITLES: Record<string, string> = {
  tag: 'TAGS',
  priority: 'PRIORITY',
  status: 'STATUS',
};

// Render order for label sections; user-added types fall to the end.
const TYPE_ORDER = ['priority', 'status', 'tag'];

// Layer-1 read-only drill-through (decision 0006). Shows the item's labels
// as chips, lists membership, and a context-menu (⋯) with Edit and View
// history entries.
export function ItemDetail({
  itemId,
  onBack,
  onOpenList,
  onEdit,
  onOpenGoalsBreakdown,
  onOpenHistory,
  refreshKey,
  promptForFields,
}: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const [item, setItem] = useState<Item | null>(null);
  const [parents, setParents] = useState<Item[] | null>(null);
  const [labels, setLabels] = useState<AssignedLabel[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  // Fix #5: track ALL goals + cycle index so the dots affordance steps through
  // every goal user has (not just the date-window-active one). activeGoal is
  // derived from allGoals[activeGoalIndex].
  const [allGoals, setAllGoals] = useState<Goal[]>([]);
  const [activeGoalIndex, setActiveGoalIndex] = useState<number>(0);
  const [count, setCount] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [attendance30d, setAttendance30d] = useState<number>(0);
  const [lastMetLabel, setLastMetLabel] = useState<string>('—');
  // Local bump for post-Log refresh of chip count without remounting.
  const [logBump, setLogBump] = useState<number>(0);
  // Selected log for LogDetailSheet.
  const [selectedLog, setSelectedLog] = useState<CollapsedLog | null>(null);
  // dec-0026 lock 5: inline rename via InlineEditRow (long-press trigger).
  const [editingName, setEditingName] = useState(false);
  const [draftName, setDraftName] = useState('');
  // dec-0026 Amendment 2026-05-25: ItemDetail tap-to-log → inline-on-row
  // per-log-fields capture (non-detail surfaces push full-screen instead).
  const [inlineCapture, setInlineCapture] = useState<{
    fields: LogFieldDef[];
    resolve: (rows: RecordActionFieldInput[] | null) => void;
  } | null>(null);

  // ItemDetail-local prompt resolver — overrides parent's promptForFields so
  // capture mounts inline below the row instead of pushing a full-screen route.
  const itemDetailPromptForFields: NonNullable<LogTapInput['promptForFields']> = (
    promptItem,
    _trackedPds
  ) => {
    return new Promise<RecordActionFieldInput[] | null>(async (resolve) => {
      const fields = await resolveLogFields(promptItem.id);
      if (fields.length === 0) {
        resolve([]);
        return;
      }
      setInlineCapture({ fields, resolve });
    });
  };

  async function commitRename() {
    if (!item) {
      setEditingName(false);
      return;
    }
    const trimmed = draftName.trim();
    if (!trimmed || trimmed === item.name) {
      setEditingName(false);
      return;
    }
    await updateItem({ id: item.id, name: trimmed });
    setItem({ ...item, name: trimmed });
    setEditingName(false);
  }

  const activeGoal: Goal | null = allGoals[activeGoalIndex] ?? null;
  const totalGoals = allGoals.length;

  useEffect(() => {
    let cancelled = false;
    setError(null);
    (async () => {
      try {
        const [it, ps, lbls] = await Promise.all([
          getItemById(itemId),
          listParents(itemId),
          getAssignedLabels(itemId, 'item'),
        ]);
        if (cancelled) return;
        setItem(it);
        setParents(ps);
        setLabels(lbls);
      } catch (err: unknown) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [itemId, refreshKey]);

  // Load all goals + position the cycle index at the currently-active goal.
  useEffect(() => {
    if (!item) return;
    let cancelled = false;
    (async () => {
      const gs = await goalsDao.listGoalsForItem(item.id);
      if (cancelled) return;
      const active = await goalsDao.getActiveGoal(item.id);
      if (cancelled) return;
      const idx = active ? Math.max(0, gs.findIndex((g) => g.id === active.id)) : 0;
      setAllGoals(gs);
      setActiveGoalIndex(idx);
    })();
    return () => {
      cancelled = true;
    };
  }, [item, refreshKey]);

  // Re-derive count / streak / attendance / last-met from whichever goal the
  // cycle index points at. Re-runs on cycle (activeGoal change) and on Log
  // (logBump) so chip count refreshes after tapping the in-screen Log button.
  useEffect(() => {
    if (!item || !activeGoal) {
      setCount(0);
      setStreak(0);
      setAttendance30d(0);
      setLastMetLabel('—');
      return;
    }
    let cancelled = false;
    (async () => {
      const dbHandle = await getDatabase();
      const ctx: DerivContext = {
        db: dbHandle as unknown as DerivContext['db'],
        asof: new Date().toISOString(),
      };
      const bounds = windowBounds(ctx.asof!, activeGoal.period);
      const row = await ctx.db.getFirstAsync<{ n: number }>(
        `SELECT COUNT(*) AS n FROM action_logs
          WHERE item_id = ? AND event_type = 'field_set'
            AND property_def_id = 'pd-tap'
            AND actioned_at >= ? AND actioned_at <= ?`,
        item.id, bounds.start, bounds.end
      );
      if (cancelled) return;
      setCount(row?.n ?? 0);
      setStreak(await currentStreak.compute(item, ctx, activeGoal));
      if (cancelled) return;
      const now = new Date();
      const start30 = new Date(now.getTime() - 30 * 86400_000).toISOString();
      setAttendance30d(
        await attendancePct(item, ctx, { start: start30, end: now.toISOString() }, activeGoal)
      );
      if (cancelled) return;
      setLastMetLabel(await computeLastMetLabel(item, ctx, activeGoal));
    })();
    return () => {
      cancelled = true;
    };
  }, [item, activeGoal, logBump]);

  // Explicit in-body Log button. Per dec-0026 Amendment 2026-05-25 the
  // per-log-fields prompt mounts inline-on-row via itemDetailPromptForFields
  // (overrides parent promptForFields which would push a full-screen route).
  const handleLog = async () => {
    if (!item) return;
    try {
      await logTap({
        item,
        gesture: 'right_half_tap',
        promptForFields: itemDetailPromptForFields,
      });
      setLogBump((k) => k + 1);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    }
  };

  const labelsByType = useMemo(() => {
    const out = new Map<string, AssignedLabel[]>();
    if (!labels) return out;
    for (const l of labels) {
      const list = out.get(l.type_name) ?? [];
      list.push(l);
      out.set(l.type_name, list);
    }
    return out;
  }, [labels]);

  const sectionOrder = useMemo(() => {
    const types = Array.from(labelsByType.keys());
    return types.sort((a, b) => {
      const ai = TYPE_ORDER.indexOf(a);
      const bi = TYPE_ORDER.indexOf(b);
      const an = ai === -1 ? TYPE_ORDER.length : ai;
      const bn = bi === -1 ? TYPE_ORDER.length : bi;
      return an - bn;
    });
  }, [labelsByType]);

  const title = item?.name ?? 'Item';

  return (
    <NavShell
      mode="stacked"
      title={title}
      onBack={onBack}
      contextMenu={{
        title,
        sections: [
          {
            label: 'Actions',
            items: [
              {
                id: 'edit',
                name: 'Edit',
                glyph: '✏️',
                onPress: () => onEdit(itemId),
              },
              {
                id: 'history',
                name: 'View history',
                glyph: '🕰️',
                onPress: () => onOpenHistory(itemId, item?.name),
              },
            ],
          },
        ],
      }}
    >
      {error && (
        <View style={styles.errorBox}>
          <Text style={[typeStyles.body, { color: T.danger }]}>
            Failed to load: {error}
          </Text>
        </View>
      )}

      {!item && !error && (
        <View style={styles.center}>
          <ActivityIndicator />
        </View>
      )}

      {item && (
        <>
          <GoalProgressChip goal={activeGoal} count={count} />
          <ScrollView contentContainerStyle={styles.body}>
            <Pressable
              onPress={handleLog}
              accessibilityRole="button"
              style={({ pressed }) => [
                styles.logBtn,
                { backgroundColor: T.teal, opacity: pressed ? 0.85 : 1 },
              ]}
            >
              <Text style={styles.logBtnTxt}>+ Log</Text>
            </Pressable>

            {inlineCapture && (
              <InlineLogCapture
                fields={inlineCapture.fields}
                onSubmit={(rows) => {
                  inlineCapture.resolve(rows);
                  setInlineCapture(null);
                }}
                onCancel={() => {
                  inlineCapture.resolve(null);
                  setInlineCapture(null);
                }}
              />
            )}

            <InlineEditRow
              editing={editingName}
              value={editingName ? draftName : item.name}
              hue={behaviorHue[primaryBehavior(item) ?? 'completable']}
              placeholder="Item name"
              onChangeText={setDraftName}
              onCommit={commitRename}
              onCancel={() => setEditingName(false)}
              onLongPress={() => {
                setDraftName(item.name);
                setEditingName(true);
              }}
            />

            {item.behaviors.length > 0 && (
              <View style={styles.chipRow}>
                {item.behaviors.map((b) => (
                  <BehaviorChip key={b} behavior={b} />
                ))}
              </View>
            )}

            <GoalsTile
              goal={activeGoal}
              streak={streak}
              attendance30d={attendance30d}
              lastMetLabel={lastMetLabel}
              totalGoals={totalGoals}
              onPress={() => onOpenGoalsBreakdown(item.id, activeGoal?.id)}
              onCycle={
                totalGoals > 1
                  ? () => setActiveGoalIndex((i) => (i + 1) % totalGoals)
                  : undefined
              }
            />

            <PastLogsTile
              itemId={item.id}
              refreshKey={logBump}
              onSelectLog={setSelectedLog}
              onViewAll={() => onOpenHistory(item.id, item.name)}
            />

            {sectionOrder.map((typeName) => {
              const list = labelsByType.get(typeName) ?? [];
              return (
                <View key={typeName}>
                  <SectionLabel>
                    {SECTION_TITLES[typeName] ?? typeName.toUpperCase()}
                  </SectionLabel>
                  <View style={styles.chipRow}>
                    {list.map((l) => (
                      <LabelChip key={l.id} label={l} />
                    ))}
                  </View>
                </View>
              );
            })}

            <SectionLabel>LISTS</SectionLabel>
            {parents === null ? null : parents.length === 0 ? (
              <Text style={[typeStyles.body, { color: T.fgFaint }]}>
                Not in any lists yet.
              </Text>
            ) : (
              <View style={[styles.parentsBox, { borderTopColor: T.divider }]}>
                {parents.map((p) => (
                  <Pressable
                    key={p.id}
                    onPress={() => onOpenList(p.id)}
                    style={({ pressed }) => [
                      styles.parentRow,
                      { borderBottomColor: T.divider },
                      pressed && { backgroundColor: T.surface2 },
                    ]}
                  >
                    <Text style={[typeStyles.body, { color: T.fg }]}>{p.name}</Text>
                    <Text style={[typeStyles.body, { color: T.fgFaint }]}>›</Text>
                  </Pressable>
                ))}
              </View>
            )}
          </ScrollView>
        </>
      )}

      <LogDetailSheet
        visible={selectedLog !== null}
        log={selectedLog}
        relatedRows={selectedLog?.relatedRows}
        onClose={() => setSelectedLog(null)}
        itemName={item?.name ?? ''}
        onEdited={() => setLogBump((k) => k + 1)}
      />
    </NavShell>
  );
}

async function computeLastMetLabel(
  item: Item,
  ctx: DerivContext,
  goal: Goal
): Promise<string> {
  let cursor = windowBounds(ctx.asof ?? new Date().toISOString(), goal.period).start;
  for (let i = 0; i < 30; i++) {
    if (await goalMet.compute(item, ctx, cursor, goal)) {
      if (i === 0) return 'today';
      if (i === 1) return 'yesterday';
      return `${i} ${goal.period}s ago`;
    }
    cursor = previousPeriodStart(cursor, goal.period);
  }
  return '—';
}

function SectionLabel({ children }: { children: string }) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  return (
    <Text
      style={[
        typeStyles.micro,
        { color: T.fgSubtle, marginTop: spacing[5], marginBottom: spacing[2] },
      ]}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  body: {
    padding: spacing[5],
  },
  logBtn: {
    paddingVertical: spacing[3],
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing[4],
  },
  logBtnTxt: {
    color: '#fff',
    fontWeight: '600',
    fontSize: 15,
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBox: {
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[3],
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
    marginTop: spacing[3],
  },
  parentsBox: {
    borderTopWidth: 1,
  },
  parentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[2],
    borderBottomWidth: 1,
  },
});
