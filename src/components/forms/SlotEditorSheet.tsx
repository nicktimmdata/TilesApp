// src/components/forms/SlotEditorSheet.tsx
// Bottom-sheet for picking a Routine slot. Port of HybridSheet successor
// from docs/design/project/routine-slots.jsx:493 — bucket chips seed HH:MM,
// ±5min nudge buttons refine, 'Save as Anytime' radio at bottom is the
// explicit escape per Anytime C lock.
//
// reminder_offset_min chip-row renders but does NOT persist (M1-S8 territory).

import { useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { Chip } from './Chip';
import { ChipRow } from './ChipRow';
import { colors, fontFamily, radius, spacing, type as typeStyles } from '../../theme/tokens';
import { hhmmToBucket, type Bucket } from '../../lib/timeBuckets';
import type { Slot } from '../../types';

interface Props {
  visible: boolean;
  initial?: Slot;
  hue?: 'teal' | 'plum' | 'amber';
  onSave: (slot: Slot) => void;
  onCancel: () => void;
}

const BUCKET_SEEDS: Record<Bucket, string> = {
  morning:   '07:00',
  afternoon: '14:00',
  evening:   '19:30',
  night:     '22:00',
};

const BUCKETS: Bucket[] = ['morning', 'afternoon', 'evening', 'night'];
const REMINDER_OFFSETS = [
  { value: 'at',    label: 'At time' },
  { value: '-5',    label: '−5 min' },
  { value: '-15',   label: '−15 min' },
  { value: 'off',   label: 'Off' },
] as const;

export function SlotEditorSheet({ visible, initial, hue = 'teal', onSave, onCancel }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;

  const initialKind = initial?.kind ?? 'specific';
  const initialHhmm = initial?.kind === 'specific' ? initial.hhmm : '07:00';
  const [kind, setKind] = useState<'specific' | 'anytime'>(initialKind);
  const [hhmm, setHhmm] = useState(initialHhmm);
  const [reminderOffset, setReminderOffset] = useState<string>('at');

  const bucket = hhmmToBucket(hhmm);

  const hueColor = T[hue as keyof typeof T] as string;
  const hueSoftColor = T[(hue + 'Soft') as keyof typeof T] as string;

  function selectBucket(b: Bucket) {
    setKind('specific');
    setHhmm(BUCKET_SEEDS[b]);
  }

  function nudge(delta: number) {
    const [h, m] = hhmm.split(':').map(Number);
    const totalMin = (h * 60 + m + delta + 24 * 60) % (24 * 60);
    const nh = String(Math.floor(totalMin / 60)).padStart(2, '0');
    const nm = String(totalMin % 60).padStart(2, '0');
    setHhmm(`${nh}:${nm}`);
  }

  function handleSave() {
    if (kind === 'anytime') {
      onSave({ kind: 'anytime' });
    } else {
      onSave({ kind: 'specific', hhmm });
    }
  }

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onCancel}>
      <View style={styles.overlay}>
        <View style={[styles.sheet, { backgroundColor: T.surface, borderTopColor: hueColor }]}>
          <View style={styles.grabber}>
            <View style={[styles.grabberBar, { backgroundColor: T.borderStrong }]} />
          </View>
          <View style={styles.headerRow}>
            <Text style={[typeStyles.h2, { color: T.fg, fontSize: 17 }]}>Add slot</Text>
            <Text style={[typeStyles.caption, { color: T.fgSubtle, marginLeft: spacing[2] }]}>bucket → time</Text>
            <View style={{ flex: 1 }} />
            <Pressable onPress={onCancel} accessibilityRole="button">
              <Text style={{ color: T.fgSubtle, fontSize: 20 }}>×</Text>
            </Pressable>
          </View>

          {/* Bucket chips */}
          <Text style={[typeStyles.micro, styles.label, { color: T.fgSubtle }]}>PICK A BUCKET</Text>
          <ChipRow>
            {BUCKETS.map(b => (
              <Chip key={b} on={kind === 'specific' && bucket === b} hue={hue} onPress={() => selectBucket(b)}>
                {b[0].toUpperCase() + b.slice(1)}
              </Chip>
            ))}
          </ChipRow>

          {/* Time preview + nudges */}
          {kind === 'specific' && (
            <View style={[styles.timeCard, { backgroundColor: hueSoftColor, borderColor: hueColor + '33' }]}>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fontFamily.mono, fontSize: 36, color: hueColor, fontWeight: '600' }}>{hhmm}</Text>
                <Text style={[typeStyles.caption, { color: T.fgSubtle, fontSize: 11, marginTop: 4, textTransform: 'uppercase', letterSpacing: 0.4 }]}>{bucket}</Text>
              </View>
              <View style={styles.nudgeCol}>
                <Pressable onPress={() => nudge(-5)} style={[styles.nudgeBtn, { backgroundColor: T.surface, borderColor: T.border }]}>
                  <Text style={{ color: T.fgSubtle, fontWeight: '600' }}>−5</Text>
                </Pressable>
                <Pressable onPress={() => nudge(+5)} style={[styles.nudgeBtn, { backgroundColor: T.surface, borderColor: T.border }]}>
                  <Text style={{ color: T.fgSubtle, fontWeight: '600' }}>+5</Text>
                </Pressable>
              </View>
            </View>
          )}

          {/* Reminder offset (M1-S8 stub — not persisted) */}
          {kind === 'specific' && (
            <>
              <Text style={[typeStyles.micro, styles.label, { color: T.fgSubtle }]}>REMIND ME</Text>
              <ChipRow>
                {REMINDER_OFFSETS.map(r => (
                  <Chip key={r.value} on={reminderOffset === r.value} hue={hue} onPress={() => setReminderOffset(r.value)}>
                    {r.label}
                  </Chip>
                ))}
              </ChipRow>
            </>
          )}

          {/* Anytime escape */}
          <Pressable onPress={() => setKind('anytime')} style={[styles.anytimeRow, { borderTopColor: T.divider }]}>
            <View style={[styles.radio, { borderColor: kind === 'anytime' ? hueColor : T.fgFaint, backgroundColor: kind === 'anytime' ? hueColor : 'transparent' }]} />
            <Text style={[typeStyles.body, { fontSize: 13, color: T.fgMuted }]}>
              <Text style={{ color: T.fg, fontWeight: '600' }}>Save as Anytime</Text>
              <Text style={{ color: T.fgSubtle }}> · no specific time, no reminders</Text>
            </Text>
          </Pressable>

          {/* Footer */}
          <View style={[styles.footer, { borderTopColor: T.divider }]}>
            <Pressable onPress={onCancel} style={[styles.footerBtn, { backgroundColor: T.surface2, borderColor: T.border }]}>
              <Text style={[typeStyles.body, { color: T.fgMuted, fontWeight: '600' }]}>Cancel</Text>
            </Pressable>
            <Pressable onPress={handleSave} style={[styles.footerBtn, styles.footerSave, { backgroundColor: hueColor }]}>
              <Text style={[typeStyles.body, { color: '#fff', fontWeight: '600' }]}>{kind === 'anytime' ? 'Save Anytime' : 'Add slot'}</Text>
            </Pressable>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)', justifyContent: 'flex-end' },
  sheet: { borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, paddingBottom: spacing[4], borderTopWidth: 2 },
  grabber: { alignItems: 'center', paddingTop: spacing[2] },
  grabberBar: { width: 36, height: 4, borderRadius: 2 },
  headerRow: { flexDirection: 'row', alignItems: 'baseline', paddingHorizontal: spacing[4], paddingTop: spacing[3] },
  label: { marginTop: spacing[3], marginHorizontal: spacing[4], marginBottom: spacing[2], letterSpacing: 0.6 },
  timeCard: { flexDirection: 'row', alignItems: 'center', padding: spacing[3], marginHorizontal: spacing[4], marginTop: spacing[2], borderRadius: radius.md, borderWidth: 1 },
  nudgeCol: { flexDirection: 'column', gap: spacing[1] },
  nudgeBtn: { width: 36, height: 28, borderRadius: radius.sm, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  anytimeRow: { flexDirection: 'row', alignItems: 'center', gap: spacing[2], padding: spacing[3], marginTop: spacing[3], borderTopWidth: 1 },
  radio: { width: 14, height: 14, borderRadius: 7, borderWidth: 1.5 },
  footer: { flexDirection: 'row', gap: spacing[2], padding: spacing[3], borderTopWidth: 1 },
  footerBtn: { flex: 1, paddingVertical: spacing[3], borderRadius: radius.md, borderWidth: 1, alignItems: 'center' },
  footerSave: { flex: 2 },
});
