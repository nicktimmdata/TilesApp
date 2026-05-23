// Bottom-sheet form for create/edit Goal. M1-S7 Task 9.
// Composes BottomSheet + form-row primitives (NumRow / RadioRow / DateTimeRow /
// TextRow / MoreOptions / FieldLabel) per the s7-goal-editor-sheet.html mock.
//
// DateTimeRow Starts/Ends tiles open DateTimePickerSheet (mode='date') —
// dogfood fix D, resolves s7_phone_smoke_findings #4 (formerly stub per
// dec-0024 key_lock #3).
//
// M1-S7.5: Starts promoted to top-level (out of MoreOptions). New goals
// default starts_at to today; past-date pick = backfillable goal.

import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { BottomSheet } from '../BottomSheet';
import { NumRow } from './NumRow';
import { RadioRow } from './RadioRow';
import { DateTimeRow } from './DateTimeRow';
import { DateTimePickerSheet } from './DateTimePickerSheet';
import { TextRow } from './TextRow';
import { FieldLabel } from './FieldLabel';
import { MoreOptions } from './MoreOptions';
import { colors, spacing, type as typeStyles } from '../../theme/tokens';
import { todayLocalMidnightISO } from '../../lib/dates';
import type { Goal, Period, GoalDirection } from '../../types';
import type { CreateGoalInput } from '../../db/goalsDao';

export interface GoalEditorSheetProps {
  visible: boolean;
  initial?: Partial<Goal>;
  onSave: (
    fields: Omit<CreateGoalInput, 'item_id' | 'user_id' | 'skipTx'>,
  ) => void | Promise<void>;
  onClose: () => void;
  onArchive?: () => void;
}

function resolveInitialStarts(initial: Partial<Goal> | undefined): string | null {
  if (initial?.id) return initial.starts_at ?? null;
  return initial?.starts_at ?? todayLocalMidnightISO();
}

export function GoalEditorSheet({
  visible,
  initial,
  onSave,
  onClose,
  onArchive,
}: GoalEditorSheetProps) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;

  const [target, setTarget] = useState<number>(initial?.target ?? 1);
  const [period, setPeriod] = useState<Period>(initial?.period ?? 'day');
  const [direction, setDirection] = useState<GoalDirection>(
    initial?.direction ?? 'higher',
  );
  const [startsAt, setStartsAt] = useState<string | null>(
    resolveInitialStarts(initial),
  );
  const [endsAt, setEndsAt] = useState<string | null>(initial?.ends_at ?? null);
  const [excusedMode, setExcusedMode] = useState<boolean>(
    initial?.excused_mode_enabled ?? false,
  );
  const [name, setName] = useState<string>(initial?.name ?? '');
  const [moreOpen, setMoreOpen] = useState<boolean>(!!initial?.ends_at);
  const [pickerTarget, setPickerTarget] = useState<'starts' | 'ends' | null>(
    null,
  );

  useEffect(() => {
    setTarget(initial?.target ?? 1);
    setPeriod(initial?.period ?? 'day');
    setDirection(initial?.direction ?? 'higher');
    setStartsAt(resolveInitialStarts(initial));
    setEndsAt(initial?.ends_at ?? null);
    setExcusedMode(initial?.excused_mode_enabled ?? false);
    setName(initial?.name ?? '');
    setMoreOpen(!!initial?.ends_at);
  }, [initial]);

  const handleSave = async () => {
    await onSave({
      name: name.trim() === '' ? null : name.trim(),
      period,
      target,
      direction,
      starts_at: startsAt,
      ends_at: endsAt,
      is_default: initial?.is_default ?? !startsAt,
      excused_mode_enabled: excusedMode,
    });
    onClose();
  };

  return (
    <BottomSheet visible={visible} onClose={onClose}>
      <View style={[styles.body, { backgroundColor: T.bg }]}>
        <Text
          style={[
            typeStyles.h2,
            { color: T.fg, marginBottom: spacing[3] },
          ]}
        >
          {initial?.id ? 'Edit goal' : 'New goal'}
        </Text>

        <FieldLabel>Target</FieldLabel>
        <NumRow value={target} onChange={setTarget} min={1} />

        <FieldLabel>Period</FieldLabel>
        <RadioRow<Period>
          options={[
            { value: 'day', label: 'Daily' },
            { value: 'week', label: 'Weekly' },
            { value: 'month', label: 'Monthly' },
          ]}
          selected={period}
          onSelect={setPeriod}
        />

        <FieldLabel>Direction</FieldLabel>
        <RadioRow<GoalDirection>
          options={[
            { value: 'higher', label: 'Higher' },
            { value: 'lower', label: 'Lower' },
          ]}
          selected={direction}
          onSelect={setDirection}
        />

        <FieldLabel>Starts</FieldLabel>
        <DateTimeRow
          label="Start"
          valueLabel={startsAt ? startsAt.slice(0, 10) : null}
          placeholder="Pick a date"
          onPress={() => setPickerTarget('starts')}
        />

        <MoreOptions open={moreOpen} onToggle={() => setMoreOpen(v => !v)} />
        {moreOpen && (
          <>
            <FieldLabel optional>Ends</FieldLabel>
            <DateTimeRow
              label="End"
              valueLabel={endsAt ? endsAt.slice(0, 10) : null}
              placeholder="Pick a date"
              onPress={() => setPickerTarget('ends')}
            />

            <FieldLabel>Excused mode</FieldLabel>
            <RadioRow<'off' | 'on'>
              options={[
                { value: 'off', label: 'Off' },
                { value: 'on', label: 'On' },
              ]}
              selected={excusedMode ? 'on' : 'off'}
              onSelect={v => setExcusedMode(v === 'on')}
            />

            <FieldLabel optional>Name</FieldLabel>
            <TextRow
              value={name}
              onChangeText={setName}
              placeholder="optional"
            />
          </>
        )}

        <View style={[styles.footer, { borderTopColor: T.border }]}>
          {onArchive && initial?.id && (
            <Pressable
              onPress={onArchive}
              accessibilityRole="button"
              style={styles.archiveBtn}
            >
              <Text style={[typeStyles.body, { color: T.danger }]}>
                Archive
              </Text>
            </Pressable>
          )}
          <View style={{ flex: 1 }} />
          <Pressable
            onPress={onClose}
            accessibilityRole="button"
            style={styles.cancelBtn}
          >
            <Text style={[typeStyles.body, { color: T.fgSubtle }]}>
              Cancel
            </Text>
          </Pressable>
          <Pressable
            onPress={handleSave}
            accessibilityRole="button"
            style={[styles.saveBtn, { backgroundColor: T.fg }]}
          >
            <Text
              style={[
                typeStyles.body,
                { color: T.surface, fontWeight: '600' },
              ]}
            >
              Save
            </Text>
          </Pressable>
        </View>
      </View>
      <DateTimePickerSheet
        visible={pickerTarget !== null}
        initial={
          pickerTarget === 'starts' && startsAt
            ? new Date(startsAt)
            : pickerTarget === 'ends' && endsAt
              ? new Date(endsAt)
              : undefined
        }
        mode="date"
        onConfirm={iso => {
          if (pickerTarget === 'starts') setStartsAt(iso);
          if (pickerTarget === 'ends') setEndsAt(iso);
          setPickerTarget(null);
        }}
        onCancel={() => setPickerTarget(null)}
      />
    </BottomSheet>
  );
}

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[5],
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    marginTop: spacing[5],
    paddingTop: spacing[4],
    borderTopWidth: 1,
  },
  archiveBtn: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
  },
  cancelBtn: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
  },
  saveBtn: {
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[2],
    borderRadius: 6,
  },
});
