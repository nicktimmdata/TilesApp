// Header progress chip rendered atop Item Detail. M1-S7 Task 10.
// Pure display — parent computes `count` via periodCount derivation and passes
// the active Goal (or null when no goal is set).
// Mock reference: docs/design/handoff-drafts/s7-itemdetail-goals.html lines 425-439.

import { StyleSheet, Text, View, useColorScheme } from 'react-native';
import { colors, spacing, radius } from '../../theme/tokens';
import type { Goal } from '../../types';

export interface GoalProgressChipProps {
  goal: Goal | null;
  count: number;
}

export function GoalProgressChip({ goal, count }: GoalProgressChipProps) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;

  if (!goal) return null;

  const pct = goal.target > 0 ? Math.min(count / goal.target, 1) : 0;
  const periodLabel =
    goal.period === 'day'
      ? 'today'
      : goal.period === 'week'
        ? 'this week'
        : 'this month';

  return (
    <View
      style={[
        styles.row,
        { backgroundColor: T.surface, borderBottomColor: T.border },
      ]}
    >
      <View style={styles.left}>
        <Text style={[styles.big, { color: T.fg }]}>
          {count}
          <Text style={[styles.bigMuted, { color: T.fgFaint }]}>
            {' / '}
            {goal.target}
          </Text>
        </Text>
        <Text style={[styles.caption, { color: T.fgSubtle }]}>
          {periodLabel}
        </Text>
      </View>
      <View style={styles.barCol}>
        <View style={[styles.barTrack, { backgroundColor: T.tealSoft }]}>
          <View
            style={[
              styles.barFill,
              { width: `${pct * 100}%`, backgroundColor: T.teal },
            ]}
          />
        </View>
        <View style={styles.barMeta}>
          <Text style={[styles.pct, { color: T.teal }]}>
            {Math.round(pct * 100)}%
          </Text>
          <View style={[styles.badge, { backgroundColor: T.slateSoft }]}>
            <Text style={[styles.badgeTxt, { color: T.fgSubtle }]}>
              {goal.period.toUpperCase()}
            </Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    padding: spacing[3],
    borderBottomWidth: 1,
  },
  left: { flexDirection: 'column', gap: 2, flexShrink: 0 },
  big: { fontSize: 30, fontWeight: '500', lineHeight: 30 },
  bigMuted: { fontSize: 22, fontWeight: '500' },
  caption: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
    marginTop: 2,
  },
  barCol: { flex: 1, flexDirection: 'column', gap: 6 },
  barTrack: {
    height: 6,
    borderRadius: radius.pill,
    overflow: 'hidden',
  },
  barFill: { height: '100%' },
  barMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  pct: { fontSize: 11, fontWeight: '500' },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.pill,
  },
  badgeTxt: { fontSize: 11, fontWeight: '600', letterSpacing: 0.4 },
});
