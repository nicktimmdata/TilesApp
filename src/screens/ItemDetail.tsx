import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BehaviorChip } from '../components/BehaviorChip';
import { LabelChip } from '../components/LabelChip';
import { NavShell } from '../components/nav/NavShell';
import { GoalProgressChip } from '../components/item/GoalProgressChip';
import { GoalsTile } from '../components/item/GoalsTile';
import { getItemById } from '../db/itemsDao';
import { getAssignedLabels, type AssignedLabel } from '../db/labelsDao';
import { listParents } from '../db/membershipsDao';
import * as goalsDao from '../db/goalsDao';
import { getDatabase } from '../db/db';
import { currentStreak } from '../derivations/currentStreak';
import { goalMet } from '../derivations/goalMet';
import { attendancePct } from '../derivations/lib/attendancePct';
import { windowBounds, previousPeriodStart } from '../derivations/lib/periodWindow';
import type { DerivContext } from '../derivations/types';
import { colors, spacing, type as typeStyles } from '../theme/tokens';
import type { Goal, ID, Item } from '../types';

interface Props {
  itemId: ID;
  onBack: () => void;
  onOpenList: (listId: ID) => void;
  onEdit: (itemId: ID) => void;
  onOpenGoalsBreakdown: (itemId: ID, goalId?: ID) => void;
}

const T = colors.light;

// Decision 0001 — internal label_type.name → user-facing section header.
const SECTION_TITLES: Record<string, string> = {
  tag: 'TAGS',
  priority: 'PRIORITY',
  status: 'STATUS',
};

// Render order for label sections; user-added types fall to the end.
const TYPE_ORDER = ['priority', 'status', 'tag'];

// Layer-1 read-only drill-through (decision 0006). Shows the item's labels
// as chips, lists membership, and a context-menu Edit entry that pushes
// EditItem.
export function ItemDetail({
  itemId,
  onBack,
  onOpenList,
  onEdit,
  onOpenGoalsBreakdown,
}: Props) {
  const [item, setItem] = useState<Item | null>(null);
  const [parents, setParents] = useState<Item[] | null>(null);
  const [labels, setLabels] = useState<AssignedLabel[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [activeGoal, setActiveGoal] = useState<Goal | null>(null);
  const [totalGoals, setTotalGoals] = useState<number>(0);
  const [count, setCount] = useState<number>(0);
  const [streak, setStreak] = useState<number>(0);
  const [attendance30d, setAttendance30d] = useState<number>(0);
  const [lastMetLabel, setLastMetLabel] = useState<string>('—');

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
  }, [itemId]);

  useEffect(() => {
    if (!item) return;
    let cancelled = false;
    (async () => {
      const gs = await goalsDao.listGoalsForItem(item.id);
      if (cancelled) return;
      setTotalGoals(gs.length);
      const active = await goalsDao.getActiveGoal(item.id);
      if (cancelled) return;
      setActiveGoal(active);
      if (!active) return;
      const dbHandle = await getDatabase();
      const ctx: DerivContext = {
        db: dbHandle as unknown as DerivContext['db'],
        asof: new Date().toISOString(),
      };
      const bounds = windowBounds(ctx.asof!, active.period);
      const row = await ctx.db.getFirstAsync<{ n: number }>(
        `SELECT COUNT(*) AS n FROM action_logs
          WHERE item_id = ? AND event_type = 'field_set'
            AND property_def_id = 'pd-tap'
            AND actioned_at >= ? AND actioned_at <= ?`,
        item.id, bounds.start, bounds.end
      );
      if (cancelled) return;
      setCount(row?.n ?? 0);
      setStreak(await currentStreak.compute(item, ctx));
      if (cancelled) return;
      const now = new Date();
      const start30 = new Date(now.getTime() - 30 * 86400_000).toISOString();
      setAttendance30d(
        await attendancePct(item, ctx, { start: start30, end: now.toISOString() })
      );
      if (cancelled) return;
      setLastMetLabel(await computeLastMetLabel(item, ctx, active));
    })();
    return () => {
      cancelled = true;
    };
  }, [item]);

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
      action={{ label: 'Edit', onPress: () => onEdit(itemId) }}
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
            <Text style={[typeStyles.title, { color: T.fg }]}>{item.name}</Text>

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
              <View style={styles.parentsBox}>
                {parents.map((p) => (
                  <Pressable
                    key={p.id}
                    onPress={() => onOpenList(p.id)}
                    style={({ pressed }) => [
                      styles.parentRow,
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
    if (await goalMet.compute(item, ctx, cursor)) {
      if (i === 0) return 'today';
      if (i === 1) return 'yesterday';
      return `${i} ${goal.period}s ago`;
    }
    cursor = previousPeriodStart(cursor, goal.period);
  }
  return '—';
}

function SectionLabel({ children }: { children: string }) {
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
    borderTopColor: T.divider,
  },
  parentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[2],
    borderBottomWidth: 1,
    borderBottomColor: T.divider,
  },
});
