// CreateItem — entryId-routed creation screen.
//
// The 8-picker (PickerSheet) routes here with an EntryId and an optional typed
// name. This screen mounts the entry-specific form layout (title + per-entry
// primary fields + optional "More options" disclosure), seeds the new item's
// behaviors from PICKER_PRESETS (dec-0017), and writes the row via createItem.
//
// Scope per dec-0024 Xa Foundation: title + notes (Note body) + behavior
// preset + label assignments persist; rich-row state (recurrence, cadence,
// target, deadline, etc.) is rendered as the visual primitive but NOT yet
// pushed to the DB — those wires land in Xb (scheduling) and Xc (intent /
// counts / per-log-fields). Labels keep working as in the pre-refactor form.

import { useEffect, useMemo, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { BehaviorChip } from '../components/BehaviorChip';
import { Chip } from '../components/forms/Chip';
import { ChipRow } from '../components/forms/ChipRow';
import { CommaListRow } from '../components/forms/CommaListRow';
import { DateTimeRow } from '../components/forms/DateTimeRow';
import { FieldLabel } from '../components/forms/FieldLabel';
import { FormShell } from '../components/forms/FormShell';
import { MoreOptions } from '../components/forms/MoreOptions';
import { NumRow } from '../components/forms/NumRow';
import { RadioRow } from '../components/forms/RadioRow';
import { TextAreaRow } from '../components/forms/TextAreaRow';
import { TextRow } from '../components/forms/TextRow';
import { LabelChip } from '../components/LabelChip';
import { type EntryId, pickerEntry } from '../components/picker/PickerEntries';
import { createItem } from '../db/itemsDao';
import {
  applyAssignmentToggle,
  listLabelTypes,
  listLabelsByType,
} from '../db/labelsDao';
import { presetFor } from '../lib/pickerPresets';
import { DEFAULT_USER_ID } from '../lib/user';
import { colors, spacing, type as typeStyles } from '../theme/tokens';
import type { ID, Label, LabelType } from '../types';

interface Props {
  entryId: EntryId;
  initialName?: string;
  onCancel: () => void;
  onCreated: () => void;
}

interface LoadedTypeData {
  type: LabelType;
  options: Label[];
}

const SECTION_TITLES: Record<string, string> = {
  tag: 'TAGS',
  priority: 'PRIORITY',
  status: 'STATUS',
};

const RECURRENCE_OPTIONS = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
] as const;

const TIME_OF_DAY_OPTIONS = [
  { value: 'morning', label: 'Morning' },
  { value: 'afternoon', label: 'Afternoon' },
  { value: 'evening', label: 'Evening' },
  { value: 'anytime', label: 'Anytime' },
] as const;

const HABIT_CADENCE_OPTIONS = [
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
] as const;

const RESET_CADENCE_OPTIONS = [
  { value: 'never', label: 'Never' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
] as const;

const REPEAT_OPTIONS = [
  { value: 'never', label: 'Never' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
] as const;

const ALERT_OPTIONS = [
  { value: 'none', label: 'None' },
  { value: 'ten', label: '10 min before' },
  { value: 'attime', label: 'At time' },
] as const;

const DEADLINE_QUICK = [
  { value: 'today', label: 'Today' },
  { value: 'tomorrow', label: 'Tomorrow' },
  { value: 'this-week', label: 'This week' },
] as const;

const REMINDER_QUICK = [
  { value: 'in15', label: 'in 15 min' },
  { value: 'in1h', label: 'in 1 hour' },
  { value: 'tonight', label: 'tonight' },
  { value: 'tomorrow', label: 'tomorrow' },
] as const;

export function CreateItem({ entryId, initialName, onCancel, onCreated }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const entry = pickerEntry(entryId);
  const preset = presetFor(entryId);

  const [name, setName] = useState(initialName ?? '');
  const [notes, setNotes] = useState('');
  const [advanced, setAdvanced] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Per-entry rich-row state — Xa renders the visual primitive; persistence
  // for these lands in Xb (scheduling) and Xc (counts / intent).
  const [recurrence, setRecurrence] = useState<string | null>(null);
  const [timeOfDay, setTimeOfDay] = useState<string | null>(null);
  const [cadence, setCadence] = useState<string | null>(null);
  const [resetCadence, setResetCadence] = useState<string | null>('never');
  const [repeat, setRepeat] = useState<string | null>('never');
  const [alertWhen, setAlertWhen] = useState<string | null>('none');
  const [deadline, setDeadline] = useState<string | null>(null);
  const [reminderQuick, setReminderQuick] = useState<string | null>(null);
  const [target, setTarget] = useState<number | null>(null);
  const [checklist, setChecklist] = useState<string[]>([]);
  const [listItems, setListItems] = useState<string[]>([]);

  // Labels — preserved from pre-refactor form.
  const [typeData, setTypeData] = useState<LoadedTypeData[]>([]);
  const [selected, setSelected] = useState<Map<ID, Set<ID>>>(new Map());

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const types = await listLabelTypes(DEFAULT_USER_ID);
        const optionsByType = await Promise.all(
          types.map(async (t) => ({ type: t, options: await listLabelsByType(t.id) }))
        );
        if (cancelled) return;
        setTypeData(optionsByType);
        const initial = new Map<ID, Set<ID>>();
        for (const t of types) initial.set(t.id, new Set());
        setSelected(initial);
      } catch {
        // Non-fatal — user can still create without labels.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const trimmed = name.trim();
  const canSave = trimmed.length > 0 && !saving;

  function toggleLabel(typeId: ID, labelId: ID, allowsMultiple: boolean) {
    setSelected((prev) => {
      const next = new Map<ID, Set<ID>>();
      for (const [k, v] of prev) next.set(k, new Set(v));
      const set = next.get(typeId) ?? new Set();
      if (set.has(labelId)) {
        set.delete(labelId);
      } else {
        if (!allowsMultiple) set.clear();
        set.add(labelId);
      }
      next.set(typeId, set);
      return next;
    });
  }

  async function handleSave() {
    if (!canSave) return;
    setSaving(true);
    setError(null);
    try {
      const created = await createItem({
        user_id: DEFAULT_USER_ID,
        name: trimmed,
        notes: entryId === 'note' && notes.trim() ? notes : null,
        behaviors: preset.behaviors,
      });
      for (const [, set] of selected) {
        if (set.size === 0) continue;
        await applyAssignmentToggle({
          entity_id: created.id,
          entity_type: 'item',
          toAdd: [...set],
          toRemove: [],
        });
      }
      onCreated();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
      setSaving(false);
    }
  }

  const orderedTypeData = useMemo(() => {
    const priority = ['priority', 'status', 'tag'];
    const score = (t: LabelType) => {
      const i = priority.indexOf(t.name);
      return i === -1 ? priority.length : i;
    };
    return [...typeData].sort((a, b) => score(a.type) - score(b.type));
  }, [typeData]);

  const saveLabel =
    entryId === 'tracker' || entryId === 'habit' ? 'Save & set up log' : 'Save';

  const titlePlaceholder = TITLE_PLACEHOLDERS[entryId];

  const body = (
    <>
      <FieldLabel>Title</FieldLabel>
      <TextRow
        value={name}
        onChangeText={setName}
        placeholder={titlePlaceholder}
        autoFocus
        large
      />

      {preset.behaviors.length > 0 && (
        <View style={styles.behaviorPreview}>
          {preset.behaviors.map((b) => (
            <BehaviorChip key={b} behavior={b} selected />
          ))}
          {preset.intent && (
            <Text
              style={[
                typeStyles.micro,
                { color: T.fgFaint, alignSelf: 'center', letterSpacing: 0.4 },
              ]}
            >
              · INTENT: {preset.intent.toUpperCase()}
            </Text>
          )}
        </View>
      )}

      {renderEntryPrimary({
        entryId,
        notes,
        setNotes,
        recurrence,
        setRecurrence,
        timeOfDay,
        setTimeOfDay,
        cadence,
        setCadence,
        target,
        setTarget,
        deadline,
        setDeadline,
        reminderQuick,
        setReminderQuick,
        listItems,
        setListItems,
        checklist,
        setChecklist,
        hue: entry.hue,
      })}

      <MoreOptions
        open={advanced}
        count={MORE_COUNT[entryId]}
        onToggle={() => setAdvanced((v) => !v)}
      />

      {advanced && (
        <>
          {renderEntryAdvanced({
            entryId,
            resetCadence,
            setResetCadence,
            repeat,
            setRepeat,
            alertWhen,
            setAlertWhen,
          })}

          {orderedTypeData.map(({ type, options }) => {
            const selectedSet = selected.get(type.id) ?? new Set<ID>();
            const sectionTitle =
              SECTION_TITLES[type.name] ?? type.name.toUpperCase();
            return (
              <View key={type.id} style={styles.labelSection}>
                <Text style={[typeStyles.micro, { color: T.fgSubtle }]}>
                  {sectionTitle}
                </Text>
                {options.length === 0 ? (
                  <Text style={[typeStyles.caption, { color: T.fgFaint }]}>
                    {type.name === 'tag'
                      ? 'No tags yet. Add some in Settings → Tags.'
                      : 'No values yet.'}
                  </Text>
                ) : (
                  <View style={styles.chipRow}>
                    {options.map((l) => (
                      <LabelChip
                        key={l.id}
                        label={l}
                        selected={selectedSet.has(l.id)}
                        onPress={() =>
                          toggleLabel(type.id, l.id, type.allows_multiple)
                        }
                      />
                    ))}
                  </View>
                )}
              </View>
            );
          })}
        </>
      )}

      {error && (
        <Text style={[typeStyles.body, styles.error, { color: T.danger }]}>
          {error}
        </Text>
      )}
    </>
  );

  return (
    <FormShell
      entryId={entryId}
      canSave={canSave}
      saveLabel={saveLabel}
      onCancel={onCancel}
      onSave={handleSave}
    >
      {body}
    </FormShell>
  );
}

interface PrimaryProps {
  entryId: EntryId;
  notes: string;
  setNotes: (v: string) => void;
  recurrence: string | null;
  setRecurrence: (v: string) => void;
  timeOfDay: string | null;
  setTimeOfDay: (v: string) => void;
  cadence: string | null;
  setCadence: (v: string) => void;
  target: number | null;
  setTarget: (v: number) => void;
  deadline: string | null;
  setDeadline: (v: string) => void;
  reminderQuick: string | null;
  setReminderQuick: (v: string) => void;
  listItems: string[];
  setListItems: (v: string[]) => void;
  checklist: string[];
  setChecklist: (v: string[]) => void;
  hue: ReturnType<typeof pickerEntry>['hue'];
}

function renderEntryPrimary(p: PrimaryProps) {
  switch (p.entryId) {
    case 'note':
      return (
        <>
          <FieldLabel optional>Body</FieldLabel>
          <TextAreaRow
            value={p.notes}
            onChangeText={p.setNotes}
            placeholder="Write…"
          />
        </>
      );
    case 'todo':
      return (
        <>
          <FieldLabel optional>Deadline</FieldLabel>
          <ChipRow>
            {DEADLINE_QUICK.map((q) => (
              <Chip
                key={q.value}
                on={p.deadline === q.value}
                hue="plum"
                onPress={() => p.setDeadline(q.value)}
              >
                {q.label}
              </Chip>
            ))}
            <Chip onPress={() => stubPick('Pick date…')}>Pick date…</Chip>
          </ChipRow>
          <FieldLabel optional>Checklist</FieldLabel>
          <CommaListRow
            value={p.checklist}
            onChange={p.setChecklist}
            placeholder="One per line"
          />
        </>
      );
    case 'event':
      return (
        <>
          <FieldLabel>Starts</FieldLabel>
          <DateTimeRow
            label="Date · time"
            placeholder="Pick a time"
            onPress={() => stubPick('Pick event start')}
          />
        </>
      );
    case 'list':
      // Members added via edit-list after creation. Surfacing an item picker
      // inside Create would duplicate that flow; Xa ships empty-list creation
      // and the user adds members from the list detail screen.
      return null;
    case 'reminder':
      return (
        <>
          <FieldLabel>When</FieldLabel>
          <DateTimeRow
            label="Date · time"
            placeholder="Pick a time"
            onPress={() => stubPick('Pick reminder time')}
          />
          <View style={styles.gap8}>
            <ChipRow>
              {REMINDER_QUICK.map((q) => (
                <Chip
                  key={q.value}
                  on={p.reminderQuick === q.value}
                  hue="amber"
                  onPress={() => p.setReminderQuick(q.value)}
                >
                  {q.label}
                </Chip>
              ))}
            </ChipRow>
          </View>
        </>
      );
    case 'routine':
      return (
        <>
          <FieldLabel>Recurrence</FieldLabel>
          <RadioRow
            options={RECURRENCE_OPTIONS}
            selected={p.recurrence}
            onSelect={p.setRecurrence}
            hue="teal"
          />
          <FieldLabel optional>Time of day</FieldLabel>
          <RadioRow
            options={TIME_OF_DAY_OPTIONS}
            selected={p.timeOfDay}
            onSelect={p.setTimeOfDay}
            hue="teal"
          />
        </>
      );
    case 'tracker':
      return <LogFieldsTile entryId="tracker" />;
    case 'habit':
      return (
        <>
          <FieldLabel>Cadence</FieldLabel>
          <RadioRow
            options={HABIT_CADENCE_OPTIONS}
            selected={p.cadence}
            onSelect={p.setCadence}
            hue="teal"
          />
          <FieldLabel optional>Target per day</FieldLabel>
          <NumRow value={p.target} onChange={p.setTarget} min={0} max={99} />
          <LogFieldsTile entryId="habit" />
        </>
      );
  }
}

interface AdvancedProps {
  entryId: EntryId;
  resetCadence: string | null;
  setResetCadence: (v: string) => void;
  repeat: string | null;
  setRepeat: (v: string) => void;
  alertWhen: string | null;
  setAlertWhen: (v: string) => void;
}

function renderEntryAdvanced(p: AdvancedProps) {
  switch (p.entryId) {
    case 'note':
      return null;
    case 'todo':
      return null;
    case 'event':
      return (
        <>
          <FieldLabel optional>Repeat</FieldLabel>
          <RadioRow
            options={REPEAT_OPTIONS}
            selected={p.repeat}
            onSelect={p.setRepeat}
            hue="plum"
          />
          <FieldLabel optional>Alert</FieldLabel>
          <RadioRow
            options={ALERT_OPTIONS}
            selected={p.alertWhen}
            onSelect={p.setAlertWhen}
            hue="amber"
          />
        </>
      );
    case 'reminder':
      return (
        <>
          <FieldLabel optional>Repeat</FieldLabel>
          <RadioRow
            options={REPEAT_OPTIONS}
            selected={p.repeat}
            onSelect={p.setRepeat}
          />
        </>
      );
    case 'tracker':
      return (
        <>
          <FieldLabel optional>Reset cadence</FieldLabel>
          <RadioRow
            options={RESET_CADENCE_OPTIONS}
            selected={p.resetCadence}
            onSelect={p.setResetCadence}
          />
        </>
      );
    case 'routine':
    case 'habit':
    case 'list':
      return null;
  }
}

function LogFieldsTile({ entryId }: { entryId: 'tracker' | 'habit' }) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const title = entryId === 'tracker' ? 'Log fields' : 'Log template';
  const subtitle =
    entryId === 'tracker'
      ? 'What to capture each time you log'
      : 'Optional — capture details on each tap';
  return (
    <View
      style={[
        styles.logTile,
        { backgroundColor: T.surface, borderColor: T.border, marginTop: spacing[4] },
      ]}
    >
      <View
        style={[
          styles.logGlyph,
          { backgroundColor: T.oliveSoft },
        ]}
      >
        <Text style={[styles.logGlyphText, { color: T.olive }]}>◇</Text>
      </View>
      <View style={styles.logCol}>
        <Text style={[typeStyles.body, { color: T.fg, fontWeight: '600' }]}>
          {title}
        </Text>
        <Text style={[typeStyles.caption, { color: T.fgSubtle, marginTop: 2 }]}>
          {subtitle}
        </Text>
      </View>
      <View
        style={[
          styles.logCta,
          { borderColor: T.olive + '55', backgroundColor: T.oliveSoft },
        ]}
      >
        <Text
          style={[typeStyles.caption, { color: T.olive, fontWeight: '600' }]}
        >
          Set up
        </Text>
      </View>
    </View>
  );
}

function stubPick(label: string) {
  Alert.alert(label, 'Picker UI ships in Xb.');
}

const TITLE_PLACEHOLDERS: Record<EntryId, string> = {
  note: "What's on your mind?",
  todo: 'What needs to be done?',
  event: "What's the event?",
  list: 'Name this list',
  reminder: 'Remind me to…',
  routine: "What's the routine?",
  tracker: 'What are you tracking?',
  habit: 'What habit are you building?',
};

const MORE_COUNT: Record<EntryId, string | undefined> = {
  note: 'labels',
  todo: 'labels',
  event: 'repeat · alert · labels',
  list: 'labels',
  reminder: 'repeat · labels',
  routine: 'labels',
  tracker: 'reset cadence · labels',
  habit: 'labels',
};

const styles = StyleSheet.create({
  gap8: {
    marginTop: 8,
  },
  behaviorPreview: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 10,
  },
  labelSection: {
    marginTop: spacing[5],
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
    marginTop: spacing[2],
  },
  error: {
    marginTop: spacing[4],
  },
  logTile: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 12,
    borderWidth: 1,
    borderRadius: 8,
  },
  logGlyph: {
    width: 28,
    height: 28,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logGlyphText: {
    fontSize: 14,
    fontWeight: '600',
  },
  logCol: {
    flex: 1,
  },
  logCta: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
});

// ScrollView import kept silent — FormBody supplies the scroll; this file
// references ScrollView only for the rare embedded-scroll case (none today).
void ScrollView;
