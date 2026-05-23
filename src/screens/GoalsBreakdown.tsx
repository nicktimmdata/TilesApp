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
import { localDayKey } from '../lib/dates';
import type { DerivContext } from '../derivations/types';
import type { Goal, ID, Item } from '../types';

interface TableRow { period_start: string; count: number; met: boolean; }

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
  const [view, setView] = useState<'calendar' | 'table'>('calendar');
  const [tableRows, setTableRows] = useState<TableRow[]>([]);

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
      // Multi-goal correctness: pass `selected` so streak + attendance compute
      // against the goal being rendered, not whichever getActiveGoal resolves.
      // Resolves s7_phone_smoke #8.
      setStreak(await currentStreak.compute(item, ctx, selected));

      const now = new Date();
      const start30 = new Date(
        now.getTime() - 30 * 86400_000
      ).toISOString();
      setAttendance30d(
        await attendancePct(item, ctx, {
          start: start30,
          end: now.toISOString(),
        }, selected)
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
          days.push({ date: localDayKey(ds), state: 'future' });
          continue;
        }
        if (beforeGoal) {
          days.push({ date: localDayKey(ds), state: 'pre-goal' });
          continue;
        }
        // v0: skip_reason per day not looked up; met/missed only.
        const met = await goalMet.compute(item, ctx, ds, selected);
        days.push({ date: localDayKey(ds), state: met ? 'met' : 'missed' });
      }
      setCalendarDays(days);

      // Verification table: rows per goal period from earliestIso → now.
      // Most-recent first. Tap counts read directly so the user can cross-
      // check goalMet's threshold against raw log volume per period.
      const earliestIso = selected.starts_at ?? item.created_at;
      const periodStarts = periodStartsBetween(
        earliestIso,
        now.toISOString(),
        selected.period
      );
      const rows: TableRow[] = [];
      for (const ps of periodStarts) {
        const pb = windowBounds(ps, selected.period);
        const cRow = await ctx.db.getFirstAsync<{ n: number }>(
          `SELECT COUNT(*) AS n FROM action_logs
            WHERE item_id = ? AND event_type = 'field_set'
              AND property_def_id = 'pd-tap'
              AND actioned_at >= ? AND actioned_at <= ?`,
          item.id, pb.start, pb.end
        );
        const met = await goalMet.compute(item, ctx, ps, selected);
        rows.push({ period_start: ps, count: cRow?.n ?? 0, met });
      }
      rows.reverse();
      setTableRows(rows);
    })();
  }, [item, selected]);

  const formatPeriodLabel = (iso: string, period: Goal['period']): string => {
    const d = localDayKey(iso);
    if (period === 'week') return `Week of ${d}`;
    if (period === 'month') return d.slice(0, 7);
    return d;
  };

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

        {/* View toggle */}
        <View style={styles.viewToggleRow}>
          {(['calendar', 'table'] as const).map((v) => {
            const active = view === v;
            return (
              <Pressable
                key={v}
                onPress={() => setView(v)}
                style={[
                  styles.viewToggle,
                  { backgroundColor: active ? T.fg : T.slateSoft },
                ]}
              >
                <Text
                  style={[
                    styles.viewToggleTxt,
                    { color: active ? T.surface : T.fgSubtle },
                  ]}
                >
                  {v === 'calendar' ? 'Calendar' : 'Table'}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {view === 'calendar' ? (
          <GoalsCalendar
            monthAnchor={new Date().toISOString()}
            days={calendarDays}
          />
        ) : (
          <View style={styles.table}>
            <View style={[styles.tableHeader, { borderBottomColor: T.divider }]}>
              <Text style={[styles.thDate, { color: T.fgSubtle }]}>
                {selected?.period === 'week' ? 'Week' : selected?.period === 'month' ? 'Month' : 'Date'}
              </Text>
              <Text style={[styles.thCount, { color: T.fgSubtle }]}>Logs</Text>
              <Text style={[styles.thMet, { color: T.fgSubtle }]}>Met</Text>
            </View>
            {tableRows.length === 0 && (
              <Text style={[styles.tableEmpty, { color: T.fgSubtle }]}>
                No periods in scope yet.
              </Text>
            )}
            {tableRows.map((r) => (
              <View
                key={r.period_start}
                style={[styles.tableRow, { borderBottomColor: T.divider }]}
              >
                <Text style={[styles.tdDate, { color: T.fg }]}>
                  {formatPeriodLabel(r.period_start, selected?.period ?? 'day')}
                </Text>
                <Text style={[styles.tdCount, { color: T.fg }]}>{r.count}</Text>
                <Text
                  style={[
                    styles.tdMet,
                    { color: r.met ? T.teal : T.fgSubtle },
                  ]}
                >
                  {r.met ? 'Yes' : 'No'}
                </Text>
              </View>
            ))}
          </View>
        )}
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
  viewToggleRow: {
    flexDirection: 'row',
    paddingHorizontal: spacing[4],
    gap: spacing[2],
    marginBottom: spacing[2],
  },
  viewToggle: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[1],
    borderRadius: radius.pill,
  },
  viewToggleTxt: { fontSize: 12, fontWeight: '500' },
  table: {
    paddingHorizontal: spacing[4],
    paddingBottom: spacing[6],
  },
  tableHeader: {
    flexDirection: 'row',
    paddingVertical: spacing[2],
    borderBottomWidth: 1,
  },
  thDate: { flex: 2, fontSize: 11, fontWeight: '600' },
  thCount: { flex: 1, fontSize: 11, fontWeight: '600', textAlign: 'right' },
  thMet: { flex: 1, fontSize: 11, fontWeight: '600', textAlign: 'right' },
  tableEmpty: {
    fontSize: 12,
    paddingVertical: spacing[3],
    textAlign: 'center',
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: spacing[2],
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  tdDate: { flex: 2, fontSize: 13 },
  tdCount: { flex: 1, fontSize: 13, textAlign: 'right' },
  tdMet: { flex: 1, fontSize: 13, textAlign: 'right', fontWeight: '500' },
});
