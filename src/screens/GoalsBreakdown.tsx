// GoalsBreakdown — full-screen goal breakdown surface launched from
// ItemDetail (mock s7-goals-breakdown.html). Streak hero + stat grid +
// month calendar. Per-goal segmented control when the item has multiple
// goals; defaults to the active goal if goal_id absent.
//
// v0 calendar: classify each day as future / pre-goal / met / missed via
// goalMet. Does NOT look up skip_reason per day yet (excused/wont_do show
// as missed in v0). Polish to add per-day skip_reason in a later sprint.

import { useEffect, useState } from 'react';
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';
import { NavShell } from '../components/nav/NavShell';
import {
  GoalsCalendar,
  type CalendarDay,
} from '../components/item/GoalsCalendar';
import { colors, radius, spacing, type as typeStyles } from '../theme/tokens';
import { getDatabase } from '../db/db';
import * as goalsDao from '../db/goalsDao';
import * as itemsDao from '../db/itemsDao';
import { currentStreak } from '../derivations/currentStreak';
import { goalMet } from '../derivations/goalMet';
import { attendancePct } from '../derivations/lib/attendancePct';
import {
  periodStartsBetween,
  windowBounds,
} from '../derivations/lib/periodWindow';
import type { DerivContext } from '../derivations/types';
import type { Goal, ID, Item } from '../types';

export interface GoalsBreakdownProps {
  itemId: ID;
  goalId?: ID;
  onBack: () => void;
}

export function GoalsBreakdown({
  itemId,
  goalId,
  onBack,
}: GoalsBreakdownProps) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;

  const [item, setItem] = useState<Item | null>(null);
  const [goals, setGoals] = useState<Goal[]>([]);
  const [selected, setSelected] = useState<Goal | null>(null);
  const [streak, setStreak] = useState<number>(0);
  const [attendance30d, setAttendance30d] = useState<number>(0);
  const [calendarDays, setCalendarDays] = useState<CalendarDay[]>([]);

  useEffect(() => {
    void (async () => {
      const it = await itemsDao.getItemById(itemId);
      setItem(it);
      const gs = await goalsDao.listGoalsForItem(itemId);
      setGoals(gs);
      const initial = goalId
        ? (gs.find((g) => g.id === goalId) ?? gs[0])
        : gs[0];
      setSelected(initial ?? null);
    })();
  }, [itemId, goalId]);

  useEffect(() => {
    if (!item || !selected) return;
    void (async () => {
      const dbHandle = await getDatabase();
      const ctx: DerivContext = {
        db: dbHandle as unknown as DerivContext['db'],
        asof: new Date().toISOString(),
      };
      // currentStreak resolves the active goal internally; for non-active
      // goals the breakdown shows the streak based on the active goal at
      // asof. v0 OK; future polish could re-resolve against `selected`.
      setStreak(await currentStreak.compute(item, ctx));

      const now = new Date();
      const start30 = new Date(
        now.getTime() - 30 * 86400_000
      ).toISOString();
      setAttendance30d(
        await attendancePct(item, ctx, {
          start: start30,
          end: now.toISOString(),
        })
      );

      // Build calendar for current month.
      const monthBounds = windowBounds(now.toISOString(), 'month');
      const dayStarts = periodStartsBetween(
        monthBounds.start,
        monthBounds.end,
        'day'
      );
      const days: CalendarDay[] = [];
      for (const ds of dayStarts) {
        const futureOfNow = new Date(ds).getTime() > now.getTime();
        const beforeGoal = selected.starts_at
          ? new Date(ds).getTime() < new Date(selected.starts_at).getTime()
          : false;
        if (futureOfNow) {
          days.push({ date: ds.slice(0, 10), state: 'future' });
          continue;
        }
        if (beforeGoal) {
          days.push({ date: ds.slice(0, 10), state: 'pre-goal' });
          continue;
        }
        // v0: skip_reason per day not looked up; met/missed only.
        const met = await goalMet.compute(item, ctx, ds);
        days.push({ date: ds.slice(0, 10), state: met ? 'met' : 'missed' });
      }
      setCalendarDays(days);
    })();
  }, [item, selected]);

  if (!item) {
    return (
      <NavShell mode="stacked" title="Goals" onBack={onBack}>
        <View style={styles.loadingWrap}>
          <Text style={[typeStyles.body, { color: T.fgSubtle }]}>
            Loading…
          </Text>
        </View>
      </NavShell>
    );
  }

  return (
    <NavShell mode="stacked" title="Goals" onBack={onBack}>
      <ScrollView style={{ backgroundColor: T.bg }}>
        {/* Per-goal segmented control */}
        {goals.length > 1 && (
          <View style={styles.segRow}>
            {goals.map((g) => {
              const active = g.id === selected?.id;
              return (
                <Pressable
                  key={g.id}
                  onPress={() => setSelected(g)}
                  style={[
                    styles.seg,
                    {
                      backgroundColor: active ? T.fg : T.slateSoft,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.segTxt,
                      { color: active ? T.surface : T.fgSubtle },
                    ]}
                  >
                    {g.name ?? `${g.period}/${g.target}`}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        )}

        {/* Streak hero */}
        <View style={styles.hero}>
          <Text style={[styles.heroNum, { color: T.fg }]}>{streak}</Text>
          <Text style={[styles.heroLabel, { color: T.fgSubtle }]}>
            day streak
          </Text>
        </View>

        {/* Stat grid */}
        <View style={styles.statGrid}>
          <View style={[styles.statCell, { backgroundColor: T.surface }]}>
            <Text style={[styles.statNum, { color: T.fg }]}>
              {Math.round(attendance30d * 100)}%
            </Text>
            <Text style={[styles.statLabel, { color: T.fgSubtle }]}>
              attendance (30d)
            </Text>
          </View>
          <View style={[styles.statCell, { backgroundColor: T.surface }]}>
            <Text style={[styles.statNum, { color: T.fg }]}>
              {selected?.target ?? '—'}
            </Text>
            <Text style={[styles.statLabel, { color: T.fgSubtle }]}>
              target / {selected?.period ?? '—'}
            </Text>
          </View>
        </View>

        {/* Calendar */}
        <GoalsCalendar
          monthAnchor={new Date().toISOString()}
          days={calendarDays}
        />
      </ScrollView>
    </NavShell>
  );
}

const styles = StyleSheet.create({
  loadingWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[4],
  },
  segRow: {
    flexDirection: 'row',
    padding: spacing[2],
    gap: spacing[1],
  },
  seg: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: radius.pill,
  },
  segTxt: { fontSize: 12, fontWeight: '500' },
  hero: {
    padding: spacing[6],
    alignItems: 'center',
  },
  heroNum: { fontSize: 48, fontWeight: '500' },
  heroLabel: { fontSize: 13, marginTop: spacing[1] },
  statGrid: {
    flexDirection: 'row',
    paddingHorizontal: spacing[4],
    gap: spacing[4],
    marginBottom: spacing[3],
  },
  statCell: {
    flex: 1,
    padding: spacing[3],
    borderRadius: radius.md,
  },
  statNum: { fontSize: 22, fontWeight: '500' },
  statLabel: { fontSize: 11, marginTop: 2 },
});
