// src/screens/CustomRecurrenceScreen.tsx
// Custom recurrence editor — full-screen escape per CQ-A design lock 2026-05-19.
// Sheet overlay rejected (Custom… chip already shouts loudest; sheet would
// double-stack). Owns: interval stepper + period segmented + sub-picker + Ends.
//
// Returns RuleObj[] via onSave; caller writes pd-recurrence.

import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { WeeklySubPicker } from '../components/forms/WeeklySubPicker';
import { MonthlySubPicker } from '../components/forms/MonthlySubPicker';
import { Chip } from '../components/forms/Chip';
import { ChipRow } from '../components/forms/ChipRow';
import { FieldLabel } from '../components/forms/FieldLabel';
import { NumRow } from '../components/forms/NumRow';
import { colors, fontFamily, radius, spacing, type as typeStyles } from '../theme/tokens';
import { recurrenceBuild, type RecurrenceForm } from '../lib/recurrenceBuild';
import { newId } from '../lib/id';
import type { RuleObj, Slot } from '../types';

type Period = 'days' | 'weeks' | 'months' | 'years';
type EndsKind = 'never' | 'on' | 'after';

interface Props {
  initial?: RuleObj;
  slots: Slot[]; // slots come from the parent form; Custom doesn't own them
  onCancel: () => void;
  onSave: (rules: RuleObj[]) => void;
}

const PERIODS: Period[] = ['days', 'weeks', 'months', 'years'];

export function CustomRecurrenceScreen({ initial, slots, onCancel, onSave }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;

  const [interval, setInterval] = useState<number>(initial?.interval ?? 3);
  const [period, setPeriod] = useState<Period>('weeks');
  const [byday, setByday] = useState<string[]>(initial?.byday ?? []);
  const [bymonthday, setBymonthday] = useState<number[]>(initial?.bymonthday ?? []);
  const [endsKind, setEndsKind] = useState<EndsKind>(initial?.until ? 'on' : initial?.count ? 'after' : 'never');
  const [endsCount, setEndsCount] = useState<number>(initial?.count ?? 5);

  function handleDone() {
    const form: RecurrenceForm = {
      kind: 'custom',
      interval,
      period,
      slots,
    };
    if (period === 'weeks' && byday.length > 0) form.byday = byday;
    if (period === 'months') {
      if (bymonthday.length > 0) form.bymonthday = bymonthday;
      if (byday.length > 0) form.byday = byday;
    }
    if (endsKind === 'after') form.ends = { kind: 'after', count: endsCount };
    onSave(recurrenceBuild(form, newId));
  }

  const DOW_TOKENS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  const weekdayIdxs = byday.map(t => DOW_TOKENS.indexOf(t)).filter(i => i >= 0);

  return (
    <View style={{ flex: 1, backgroundColor: T.bg }}>
      <View style={[styles.header, { backgroundColor: T.surface, borderBottomColor: T.border }]}>
        <Pressable onPress={onCancel}><Text style={{ color: T.fgSubtle }}>← Cancel</Text></Pressable>
        <Text style={[typeStyles.body, { color: T.fg, fontWeight: '600' }]}>Custom recurrence</Text>
        <Pressable onPress={handleDone} style={[styles.doneBtn, { backgroundColor: T.teal }]}>
          <Text style={{ color: '#fff', fontWeight: '600' }}>Done</Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={{ padding: spacing[4], gap: spacing[3] }}>
        <View style={[styles.previewCard, { backgroundColor: T.tealSoft, borderColor: T.teal + '33' }]}>
          <Text style={{ fontFamily: fontFamily.mono, fontSize: 13, color: T.teal, fontWeight: '600' }}>
            Every {interval} {period}{period === 'weeks' && byday.length > 0 ? ` on ${byday.join(', ')}` : ''}
            {endsKind === 'after' ? ` · after ${endsCount} times` : ''}
          </Text>
        </View>

        <FieldLabel>Repeats</FieldLabel>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing[3] }}>
          <Text style={[typeStyles.body, { color: T.fgMuted }]}>Every</Text>
          <NumRow value={interval} onChange={setInterval} min={1} max={365} />
          <View style={[styles.periodSeg, { backgroundColor: T.surface, borderColor: T.border }]}>
            {PERIODS.map(p => (
              <Pressable key={p} onPress={() => setPeriod(p)} style={[styles.periodBtn, period === p && { backgroundColor: T.teal }]}>
                <Text style={[typeStyles.caption, { color: period === p ? '#fff' : T.fgMuted, fontWeight: '600' }]}>{p}</Text>
              </Pressable>
            ))}
          </View>
        </View>

        {period === 'weeks' && (
          <>
            <FieldLabel>On</FieldLabel>
            <WeeklySubPicker
              selected={weekdayIdxs}
              onChange={(next) => setByday(next.map(i => DOW_TOKENS[i]))}
            />
          </>
        )}

        {period === 'months' && (
          <>
            <FieldLabel>On</FieldLabel>
            <MonthlySubPicker
              bymonthday={bymonthday}
              byday={byday}
              onChange={(next) => {
                if (next.bymonthday !== undefined) { setBymonthday(next.bymonthday); setByday([]); }
                if (next.byday !== undefined)      { setByday(next.byday);           setBymonthday([]); }
              }}
            />
          </>
        )}

        <FieldLabel>Ends</FieldLabel>
        <ChipRow>
          <Chip on={endsKind === 'never'} hue="teal" onPress={() => setEndsKind('never')}>Never</Chip>
          <Chip on={endsKind === 'on'}    hue="teal" onPress={() => setEndsKind('on')}>On date…</Chip>
          <Chip on={endsKind === 'after'} hue="teal" onPress={() => setEndsKind('after')}>After…</Chip>
        </ChipRow>
        {endsKind === 'after' && (
          <NumRow value={endsCount} onChange={setEndsCount} min={1} max={999} />
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: spacing[3], borderBottomWidth: 1, paddingTop: spacing[5] },
  doneBtn: { paddingHorizontal: spacing[3], paddingVertical: spacing[2], borderRadius: radius.pill },
  previewCard: { padding: spacing[3], borderRadius: radius.md, borderWidth: 1 },
  periodSeg: { flex: 1, flexDirection: 'row', padding: 2, borderRadius: radius.md, borderWidth: 1 },
  periodBtn: { flex: 1, paddingVertical: spacing[1], borderRadius: radius.sm, alignItems: 'center' },
});
