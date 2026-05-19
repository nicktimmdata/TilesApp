// src/components/forms/MonthlySubPicker.tsx
// Monthly B lock: segmented DoM/DoW. DoM = grid 1-31 + last-day toggle.
// DoW = ordinal (1st..Last) × weekday (Sun..Sat) — emits byday like '2FR'.
// Per docs/design/project/recurrence-screens.jsx MonthlyB.

import { useState } from 'react';
import { Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { colors, fontFamily, radius, spacing, type as typeStyles } from '../../theme/tokens';

type Mode = 'dom' | 'dow';
const ORDS = ['1st', '2nd', '3rd', '4th', 'Last'] as const;
const DOWS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'] as const;
const DOW_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

interface Props {
  bymonthday?: number[];
  byday?: string[];
  onChange: (next: { bymonthday?: number[]; byday?: string[] }) => void;
  hue?: 'teal' | 'plum' | 'amber';
}

export function MonthlySubPicker({ bymonthday, byday, onChange, hue = 'teal' }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;

  const hueColor     = T[hue as keyof typeof T] as string;
  const hueSoftColor = T[(hue + 'Soft') as keyof typeof T] as string;

  const initialMode: Mode = byday && byday.length > 0 ? 'dow' : 'dom';
  const [mode, setMode] = useState<Mode>(initialMode);

  const parsed = parseDow(byday?.[0]);
  const ord = parsed?.ord ?? 2;
  const dow = parsed?.dow ?? 4;

  const isLastDay = (bymonthday ?? []).includes(-1);

  function toggleDay(d: number) {
    const current = bymonthday ?? [];
    const next = current.includes(d) ? current.filter(x => x !== d) : [...current.filter(x => x !== -1), d];
    onChange({ bymonthday: next });
  }
  function toggleLastDay() {
    onChange({ bymonthday: isLastDay ? [] : [-1] });
  }
  function setDow(o: number, w: number) {
    const ordToken = o === 5 ? '-1' : String(o);
    onChange({ byday: [`${ordToken}${DOWS[w]}`] });
  }

  return (
    <View style={[styles.card, { backgroundColor: hueSoftColor + '99', borderColor: hueColor + '33' }]}>
      <View style={[styles.segmented, { backgroundColor: T.surface, borderColor: T.border }]}>
        {(['dom', 'dow'] as const).map(m => (
          <Pressable
            key={m}
            onPress={() => setMode(m)}
            style={[styles.segBtn, mode === m && { backgroundColor: hueColor }]}
          >
            <Text style={[typeStyles.caption, { color: mode === m ? '#fff' : T.fgMuted, fontWeight: '600', fontSize: 12.5 }]}>
              {m === 'dom' ? 'Day of month' : 'Day of week'}
            </Text>
          </Pressable>
        ))}
      </View>

      {mode === 'dom' ? (
        <View style={styles.gridWrap}>
          <View style={styles.grid}>
            {Array.from({ length: 35 }).map((_, i) => {
              const d = i + 1;
              if (d > 31) return <View key={i} style={styles.cellEmpty} />;
              const on = (bymonthday ?? []).includes(d);
              return (
                <Pressable
                  key={i}
                  onPress={() => toggleDay(d)}
                  style={[styles.cell, { backgroundColor: on ? hueColor : T.surface, borderColor: on ? hueColor : T.border }]}
                >
                  <Text style={{ fontFamily: fontFamily.mono, fontSize: 13, fontWeight: '600', color: on ? '#fff' : T.fgMuted }}>{d}</Text>
                </Pressable>
              );
            })}
          </View>
          <Pressable
            onPress={toggleLastDay}
            style={[styles.lastDayRow, { backgroundColor: isLastDay ? (hueSoftColor ?? T.surface) : T.surface, borderColor: isLastDay ? hueColor : T.border }]}
          >
            <View style={[styles.checkbox, { borderColor: isLastDay ? hueColor : T.borderStrong, backgroundColor: isLastDay ? hueColor : 'transparent' }]} />
            <Text style={[typeStyles.body, { color: isLastDay ? hueColor : T.fgMuted, fontSize: 13 }]}>Last day of month</Text>
          </Pressable>
        </View>
      ) : (
        <View style={{ gap: spacing[2], marginTop: spacing[2] }}>
          <Text style={[typeStyles.micro, { color: T.fgSubtle, letterSpacing: 0.6 }]}>ORDINAL</Text>
          <View style={styles.row}>
            {ORDS.map((label, i) => {
              const o = i + 1;
              const on = o === ord;
              return (
                <Pressable key={label} onPress={() => setDow(o, dow)} style={[styles.pillBtn, { backgroundColor: on ? hueColor : T.surface, borderColor: on ? hueColor : T.border }]}>
                  <Text style={[typeStyles.caption, { color: on ? '#fff' : T.fgMuted, fontWeight: '600' }]}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
          <Text style={[typeStyles.micro, { color: T.fgSubtle, letterSpacing: 0.6, marginTop: spacing[2] }]}>WEEKDAY</Text>
          <View style={styles.row}>
            {DOW_LABELS.map((label, i) => {
              const on = i === dow;
              return (
                <Pressable key={label} onPress={() => setDow(ord, i)} style={[styles.pillBtn, { backgroundColor: on ? hueColor : T.surface, borderColor: on ? hueColor : T.border }]}>
                  <Text style={[typeStyles.caption, { color: on ? '#fff' : T.fgMuted, fontWeight: '600' }]}>{label}</Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
}

function parseDow(token: string | undefined): { ord: number; dow: number } | null {
  if (!token) return null;
  const m = token.match(/^(-?\d+)([A-Z]{2})$/);
  if (!m) return null;
  const ordNum = Number(m[1]);
  const ord = ordNum === -1 ? 5 : ordNum;
  const dow = DOWS.indexOf(m[2] as typeof DOWS[number]);
  return dow >= 0 ? { ord, dow } : null;
}

const styles = StyleSheet.create({
  card: { marginTop: spacing[2], padding: spacing[3], borderRadius: radius.md, borderWidth: 1 },
  segmented: { flexDirection: 'row', padding: 2, borderRadius: radius.md, borderWidth: 1, marginBottom: spacing[3] },
  segBtn: { flex: 1, paddingVertical: spacing[2], borderRadius: radius.sm, alignItems: 'center' },
  gridWrap: {},
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[1] },
  cell: { width: 36, height: 36, borderRadius: radius.sm, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  cellEmpty: { width: 36, height: 36 },
  lastDayRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[2], padding: spacing[2], borderRadius: radius.md, borderWidth: 1, marginTop: spacing[2] },
  checkbox: { width: 14, height: 14, borderRadius: 3, borderWidth: 1.5 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: spacing[1] },
  pillBtn: { paddingHorizontal: spacing[3], paddingVertical: spacing[2], borderRadius: radius.pill, borderWidth: 1 },
});
