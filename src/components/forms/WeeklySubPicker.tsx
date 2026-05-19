// src/components/forms/WeeklySubPicker.tsx
// Weekly B lock: preset row (Every / Weekdays / Weekends) writes through to
// per-day state. 7-day round chips below allow override. Tinted sub-card
// frames both per docs/design/project/recurrence-helpers.jsx RHSubCard.

import { Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { Chip } from './Chip';
import { ChipRow } from './ChipRow';
import { colors, radius, spacing, type as typeStyles } from '../../theme/tokens';

interface Props {
  selected: number[]; // 0=Sun..6=Sat
  onChange: (next: number[]) => void;
  hue?: 'teal' | 'plum' | 'amber';
}

const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S'];
const ALL = [0, 1, 2, 3, 4, 5, 6];
const WEEKDAYS = [1, 2, 3, 4, 5];
const WEEKENDS = [0, 6];

function sameSet(a: number[], b: number[]): boolean {
  if (a.length !== b.length) return false;
  const sa = new Set(a);
  for (const x of b) if (!sa.has(x)) return false;
  return true;
}

export function WeeklySubPicker({ selected, onChange, hue = 'teal' }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;

  const hueColor     = T[hue as keyof typeof T] as string;
  const hueSoftColor = T[(hue + 'Soft') as keyof typeof T] as string;

  const isEvery    = sameSet(selected, ALL);
  const isWeekdays = sameSet(selected, WEEKDAYS);
  const isWeekends = sameSet(selected, WEEKENDS);

  function toggleDay(i: number) {
    const next = selected.includes(i) ? selected.filter(d => d !== i) : [...selected, i].sort();
    onChange(next);
  }

  return (
    <View style={[styles.card, { backgroundColor: hueSoftColor + '99', borderColor: hueColor + '33' }]}>
      <Text style={[typeStyles.micro, { color: T.fgSubtle, letterSpacing: 0.6, marginBottom: spacing[2] }]}>QUICK PRESET</Text>
      <ChipRow>
        <Chip on={isEvery}    hue={hue} onPress={() => onChange(ALL)}>     Every day</Chip>
        <Chip on={isWeekdays} hue={hue} onPress={() => onChange(WEEKDAYS)}>Weekdays</Chip>
        <Chip on={isWeekends} hue={hue} onPress={() => onChange(WEEKENDS)}>Weekends</Chip>
      </ChipRow>

      <Text style={[typeStyles.micro, { color: T.fgSubtle, letterSpacing: 0.6, marginTop: spacing[3], marginBottom: spacing[2] }]}>OR PICK DAYS</Text>
      <View style={styles.dayRow}>
        {DAY_LABELS.map((l, i) => {
          const on = selected.includes(i);
          return (
            <Pressable
              key={i}
              onPress={() => toggleDay(i)}
              style={[styles.dayChip, {
                backgroundColor: on ? hueColor : T.surface,
                borderColor:     on ? hueColor : T.border,
              }]}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
            >
              <Text style={[typeStyles.body, { color: on ? '#fff' : T.fgMuted, fontWeight: '600', fontSize: 13 }]}>{l}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { marginTop: spacing[2], padding: spacing[3], borderRadius: radius.md, borderWidth: 1 },
  dayRow: { flexDirection: 'row', justifyContent: 'space-between', gap: spacing[1] },
  dayChip: { width: 34, height: 34, borderRadius: 17, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});
