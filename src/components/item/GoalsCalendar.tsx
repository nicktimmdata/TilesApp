// GoalsCalendar — month-grid w/ 4-state per-day indicators.
// Pure presentational: caller computes day states (met / missed / wont_do /
// excused / future / pre-goal) and passes the full month's days in.
//
// State color mapping (per plan §Task 11 + mock s7-goals-calendar.html):
//   met        → filled teal,           text in surface color
//   missed     → filled slateSoft,      text in fgFaint
//   wont_do    → transparent bg, '×' in danger color
//   excused    → transparent bg, '–' in fgFaint
//   future     → transparent bg, day# in fgFaint
//   pre-goal   → transparent bg, day# in fgFaint

import { useMemo } from 'react';
import { StyleSheet, Text, View, useColorScheme } from 'react-native';
import { colors, radius, spacing, type ColorTokens } from '../../theme/tokens';

export type CalendarDayState =
  | 'met'
  | 'missed'
  | 'wont_do'
  | 'excused'
  | 'future'
  | 'pre-goal';

export interface CalendarDay {
  date: string; // YYYY-MM-DD
  state: CalendarDayState;
}

export interface GoalsCalendarProps {
  monthAnchor: string; // ISO 8601 — any day in the month
  days: CalendarDay[]; // every day in month (caller-supplied)
}

const DOW_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

export function GoalsCalendar({ monthAnchor, days }: GoalsCalendarProps) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;

  const grid = useMemo(() => buildGrid(monthAnchor, days), [monthAnchor, days]);

  return (
    <View style={styles.wrap}>
      <View style={styles.dowRow}>
        {DOW_LABELS.map((d, i) => (
          <Text
            key={i}
            style={[styles.dowCell, { color: T.fgFaint }]}
          >
            {d}
          </Text>
        ))}
      </View>
      {grid.map((week, wi) => (
        <View key={wi} style={styles.weekRow}>
          {week.map((cell, ci) => (
            <View key={ci} style={styles.dayCell}>
              {cell ? (
                <DayIndicator
                  state={cell.state}
                  day={Number(cell.date.slice(8, 10))}
                  T={T}
                />
              ) : null}
            </View>
          ))}
        </View>
      ))}
    </View>
  );
}

function DayIndicator({
  state,
  day,
  T,
}: {
  state: CalendarDayState;
  day: number;
  T: ColorTokens;
}) {
  const bg =
    state === 'met'
      ? T.teal
      : state === 'missed'
        ? T.slateSoft
        : 'transparent';
  const fg =
    state === 'met'
      ? T.surface
      : state === 'wont_do'
        ? T.danger
        : T.fgFaint;
  const sym =
    state === 'wont_do' ? '×' : state === 'excused' ? '–' : String(day);
  return (
    <View style={[styles.indicator, { backgroundColor: bg }]}>
      <Text style={[styles.indicatorTxt, { color: fg }]}>{sym}</Text>
    </View>
  );
}

function buildGrid(
  monthAnchor: string,
  days: CalendarDay[]
): Array<Array<CalendarDay | null>> {
  // Lay out the month as a Mon-Sun grid (Mon=col0..Sun=col6), 6 weeks max,
  // with leading/trailing nulls for padding. Local TZ — month and day-of-week
  // come from the user's calendar, not UTC.
  const anchor = new Date(monthAnchor);
  const y = anchor.getFullYear();
  const m = anchor.getMonth();
  const first = new Date(y, m, 1);
  const firstDow = (first.getDay() + 6) % 7; // Mon=0..Sun=6
  const lastDay = new Date(y, m + 1, 0).getDate();
  const byDate = new Map(days.map((d) => [d.date, d]));
  const grid: Array<Array<CalendarDay | null>> = [];
  let week: Array<CalendarDay | null> = [];
  for (let i = 0; i < firstDow; i++) week.push(null);
  for (let d = 1; d <= lastDay; d++) {
    const dateStr = `${y}-${String(m + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
    week.push(byDate.get(dateStr) ?? { date: dateStr, state: 'pre-goal' });
    if (week.length === 7) {
      grid.push(week);
      week = [];
    }
  }
  if (week.length > 0) {
    while (week.length < 7) week.push(null);
    grid.push(week);
  }
  return grid;
}

const styles = StyleSheet.create({
  wrap: { padding: spacing[2] },
  dowRow: { flexDirection: 'row' },
  dowCell: {
    flex: 1,
    textAlign: 'center',
    fontSize: 11,
    paddingVertical: spacing[1],
  },
  weekRow: { flexDirection: 'row' },
  dayCell: { flex: 1, padding: 2 },
  indicator: {
    width: '100%',
    aspectRatio: 1,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  indicatorTxt: { fontSize: 12, fontWeight: '500' },
});
