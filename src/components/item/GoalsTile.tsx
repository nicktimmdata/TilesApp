// Item Detail body tile summarizing the active Goal + scoring stats. M1-S7 Task 10.
// Pure display — parent passes the active Goal, derived streak/attendance/last-met,
// and a totalGoals count for the multi-goal cycle affordance.
// Mock reference: docs/design/handoff-drafts/s7-itemdetail-goals.html lines 444-481.

import {
  Pressable,
  StyleSheet,
  Text,
  View,
  useColorScheme,
} from 'react-native';
import { colors, radius } from '../../theme/tokens';
import type { Goal } from '../../types';

export interface GoalsTileProps {
  goal: Goal | null;
  streak: number;
  attendance30d: number;
  lastMetLabel: string; // "today" / "yesterday" / "2 days ago" / "—"
  totalGoals: number;
  onPress: () => void;
  onCycle?: () => void; // tap dots to cycle (only used when totalGoals > 1)
}

export function GoalsTile({
  goal,
  streak,
  attendance30d,
  lastMetLabel,
  totalGoals,
  onPress,
  onCycle,
}: GoalsTileProps) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;

  if (!goal) {
    return (
      <View
        style={[
          styles.tile,
          { backgroundColor: T.surface, borderColor: T.border },
        ]}
      >
        <View style={[styles.header, { borderBottomColor: T.divider }]}>
          <View style={[styles.stripe, { backgroundColor: T.plum }]} />
          <Text style={[styles.glyph, { color: T.plum }]}>{'◎'}</Text>
          <Text style={[styles.name, { color: T.fg }]}>Goals</Text>
          <View style={{ flex: 1 }} />
        </View>
        <View style={styles.bodyEmpty}>
          <Text style={[styles.emptyTxt, { color: T.fgSubtle }]}>
            No goal yet. Add one in Edit.
          </Text>
        </View>
      </View>
    );
  }

  const rangeLabel = goal.ends_at
    ? `Through ${formatShort(goal.ends_at)}`
    : goal.starts_at
      ? `Since ${formatShort(goal.starts_at)}`
      : 'default';

  return (
    <View
      style={[
        styles.tile,
        { backgroundColor: T.surface, borderColor: T.border },
      ]}
    >
      <View style={[styles.header, { borderBottomColor: T.divider }]}>
        <View style={[styles.stripe, { backgroundColor: T.plum }]} />
        <Text style={[styles.glyph, { color: T.plum }]}>{'◎'}</Text>
        <Text style={[styles.name, { color: T.fg }]}>Goals</Text>
        {totalGoals > 1 && (
          <Text style={[styles.count, { color: T.fgFaint }]}>
            {totalGoals}
          </Text>
        )}
        {totalGoals > 1 && onCycle && (
          <Pressable onPress={onCycle} accessibilityRole="button">
            <Text style={[styles.dots, { color: T.fgFaint }]}>· · ·</Text>
          </Pressable>
        )}
        <View style={{ flex: 1 }} />
        <Pressable onPress={onPress} accessibilityRole="button">
          <Text style={[styles.see, { color: T.fgSubtle }]}>
            See full breakdown ›
          </Text>
        </Pressable>
      </View>
      <Pressable onPress={onPress} style={styles.body}>
        <Text style={[styles.title, { color: T.plum }]}>
          {goal.name ?? defaultName(goal)}
        </Text>
        <Text style={[styles.subline, { color: T.fgSubtle }]}>
          {rangeLabel}
        </Text>
        <View style={styles.stats}>
          <Stat
            num={String(streak)}
            label="streak (days)"
            fgColor={T.fg}
            labelColor={T.fgSubtle}
          />
          <Stat
            num={`${Math.round(attendance30d * 100)}%`}
            label="attendance (30d)"
            fgColor={T.fg}
            labelColor={T.fgSubtle}
          />
          <Stat
            num={lastMetLabel}
            label="last met"
            fgColor={T.fg}
            labelColor={T.fgSubtle}
          />
        </View>
      </Pressable>
    </View>
  );
}

interface StatProps {
  num: string;
  label: string;
  fgColor: string;
  labelColor: string;
}

function Stat({ num, label, fgColor, labelColor }: StatProps) {
  return (
    <View style={styles.statCell}>
      <Text style={[styles.statNum, { color: fgColor }]}>{num}</Text>
      <Text style={[styles.statLabel, { color: labelColor }]}>{label}</Text>
    </View>
  );
}

function defaultName(g: Goal): string {
  const periodWord =
    g.period === 'day' ? 'Daily' : g.period === 'week' ? 'Weekly' : 'Monthly';
  return `${periodWord} goal`;
}

function formatShort(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
}

const styles = StyleSheet.create({
  tile: {
    borderWidth: 1,
    borderRadius: radius.md,
    marginBottom: 10,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    paddingTop: 11,
    paddingBottom: 9,
    borderBottomWidth: 1,
  },
  stripe: { width: 3, height: 14, borderRadius: 2 },
  glyph: { fontSize: 14, lineHeight: 14 },
  name: { fontSize: 13.5, fontWeight: '600' },
  count: { fontSize: 11 },
  dots: { fontSize: 11, letterSpacing: 2 },
  see: { fontSize: 13 },
  body: { padding: 14 },
  bodyEmpty: { padding: 14 },
  emptyTxt: { fontSize: 13 },
  title: { fontSize: 13, fontWeight: '600' },
  subline: { fontSize: 11, marginBottom: 12 },
  stats: { flexDirection: 'row', gap: 0 },
  statCell: { flex: 1, flexDirection: 'column', paddingRight: 8 },
  statNum: { fontSize: 18, fontWeight: '500', lineHeight: 22 },
  statLabel: { fontSize: 11, lineHeight: 15, marginTop: 1 },
});
