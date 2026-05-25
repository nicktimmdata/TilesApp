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
import { Pressable, ScrollView, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { BehaviorChip } from '../components/BehaviorChip';
import { BottomSheet } from '../components/BottomSheet';
import { Chip } from '../components/forms/Chip';
import { ChipRow } from '../components/forms/ChipRow';
import { DateTimeRow } from '../components/forms/DateTimeRow';
import { DateTimePickerSheet } from '../components/forms/DateTimePickerSheet';
import { EDRowField } from '../components/forms/EDRowField';
import { FieldLabel } from '../components/forms/FieldLabel';
import { FormShell } from '../components/forms/FormShell';
import { MonthlySubPicker } from '../components/forms/MonthlySubPicker';
import { MoreOptions } from '../components/forms/MoreOptions';
import { NumRow } from '../components/forms/NumRow';
import { RadioRow } from '../components/forms/RadioRow';
import { SlotEditorSheet } from '../components/forms/SlotEditorSheet';
import { TextAreaRow } from '../components/forms/TextAreaRow';
import { TextRow } from '../components/forms/TextRow';
import { WeeklySubPicker } from '../components/forms/WeeklySubPicker';
import { LabelChip } from '../components/LabelChip';
import { type EntryId, pickerEntry } from '../components/picker/PickerEntries';
import { getDatabase } from '../db/db';
import { createItem } from '../db/itemsDao';
import {
  applyAssignmentToggle,
  listLabelTypes,
  listLabelsByType,
} from '../db/labelsDao';
import { createScoped } from '../db/propertyDefsDao';
import { recordAction } from '../db/writePath';
import { CUSTOM_FIELD_TYPE_TO_PD_TYPE } from '../lib/customFieldTypes';
import { formatDateTime12h } from '../lib/dates';
import { newId } from '../lib/id';
import { presetFor } from '../lib/pickerPresets';
import { type QuickPickToken, quickPickResolve } from '../lib/quickPickResolve';
import { recurrenceBuild } from '../lib/recurrenceBuild';
import { hhmmToBucket } from '../lib/timeBuckets';
import { DEFAULT_USER_ID } from '../lib/user';
import { LogFieldsBuilder, type PendingCustomField } from './LogFieldsBuilder';
import { colors, fontFamily, spacing, type as typeStyles } from '../theme/tokens';
import type { DatetimeValue, ID, JSONValue, Label, LabelType, RecordActionFieldInput, RuleObj, Slot } from '../types';

interface Props {
  entryId: EntryId;
  initialName?: string;
  onCancel: () => void;
  onCreated: () => void;
  onCustomRecurrence?: (slots: Slot[], initial: RuleObj | undefined, onSave: (rules: RuleObj[]) => void) => void;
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

const REPEAT_OPTIONS = [
  { value: 'never', label: 'Never' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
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

export function CreateItem({ entryId, initialName, onCancel, onCreated, onCustomRecurrence }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const entry = pickerEntry(entryId);
  const preset = presetFor(entryId);

  const [name, setName] = useState(initialName ?? '');
  const [notes, setNotes] = useState('');
  const [advanced, setAdvanced] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Per-entry rich-row state — Xb wires scheduling; Xc wires counts / intent.
  const [repeat, setRepeat] = useState<string | null>('never');
  const [checklist, setChecklist] = useState<string[]>([]);
  const [listItems, setListItems] = useState<string[]>([]);

  // Xc Quantity/Intent state (M1-S6.14): tracker_cadences free-text list,
  // pd-count_target numeric, pending custom-field defs captured by the
  // LogFieldsBuilder sheet pre-create. All persist via the atomic Save tx.
  const [trackerCadences, setTrackerCadences] = useState<string[]>([]);
  const [countTarget, setCountTarget] = useState<number | null>(null);
  const [pendingCustomFields, setPendingCustomFields] = useState<PendingCustomField[]>([]);
  const [logFieldsSheetOpen, setLogFieldsSheetOpen] = useState(false);

  // Routine scheduling state (Xb)
  const [recurrenceKind, setRecurrenceKind] = useState<'daily' | 'weekly' | 'monthly' | 'custom' | null>(null);
  const [byday, setByday] = useState<number[]>([]);
  const [bymonthday, setBymonthday] = useState<number[]>([]);
  const [customRules, setCustomRules] = useState<RuleObj[] | null>(null);
  const [slots, setSlots] = useState<Slot[]>([]);
  const [editingSlotIdx, setEditingSlotIdx] = useState<number | null>(null);
  const [slotSheetVisible, setSlotSheetVisible] = useState(false);

  // Datetime state for event / reminder / todo (wired in 5.3-5.5)
  const [startDt, setStartDt] = useState<DatetimeValue | null>(null);
  const [endDt, setEndDt] = useState<DatetimeValue | null>(null);
  const [dueDt, setDueDt] = useState<DatetimeValue | null>(null);
  const [pickerOpen, setPickerOpen] = useState<null | 'start' | 'end' | 'due'>(null);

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
      const handle = await getDatabase();
      // R3 (plan Resolutions 2026-05-20): all writes atomic. Inner DAOs
      // pass skipTx:true — expo-sqlite's withTransactionAsync issues a
      // literal BEGIN, so nesting throws.
      await handle.withTransactionAsync(async () => {
        // 1. Create the item row.
        const created = await createItem({
          user_id: DEFAULT_USER_ID,
          name: trimmed,
          notes: entryId === 'note' && notes.trim() ? notes : null,
          behaviors: preset.behaviors,
        });

        // 2. Per-pending createScoped — capture the freshly-minted pdIds so
        // we can write pd-tracked_properties via recordAction below.
        const createdPdIds: string[] = [];
        for (const cf of pendingCustomFields) {
          const pdId = `pd-${newId()}`;
          const validation: Record<string, JSONValue> = {
            fieldType: cf.config.type,
            required: cf.required,
          };
          if (cf.config.type === 'scale') {
            validation.min = cf.config.min;
            validation.max = cf.config.max;
          }
          if (cf.config.type === 'number' && cf.config.unit) {
            validation.unit = cf.config.unit;
          }
          if (cf.config.type === 'multitag') {
            validation.options = cf.config.options;
          }
          await createScoped({
            id: pdId,
            name: cf.name,
            type: CUSTOM_FIELD_TYPE_TO_PD_TYPE[cf.config.type],
            parent_item_id: created.id,
            validation,
          });
          createdPdIds.push(pdId);
        }

        // 3. recordAction — Xb scheduling pds + Xc intent / count / cadences /
        //    tracked_properties. Single occurrence_id spans all field writes.
        const fields: RecordActionFieldInput[] = [];

        if (entryId === 'routine') {
          const rules: RuleObj[] = customRules ?? buildRoutineRules(recurrenceKind, byday, bymonthday, slots);
          if (rules.length > 0) {
            fields.push({ property_def_id: 'pd-recurrence', value_json: rules as unknown as JSONValue });
          }
        }

        if (entryId === 'event') {
          if (startDt) fields.push({ property_def_id: 'pd-start_datetime', value_json: startDt as unknown as JSONValue });
          if (endDt)   fields.push({ property_def_id: 'pd-end_datetime',   value_json: endDt as unknown as JSONValue });
        }

        if (entryId === 'reminder') {
          if (startDt) fields.push({ property_def_id: 'pd-start_datetime', value_json: startDt as unknown as JSONValue });
        }

        if (entryId === 'todo') {
          if (dueDt) fields.push({ property_def_id: 'pd-due_datetime', value_json: dueDt as unknown as JSONValue });
          if (checklist.length > 0) {
            fields.push({ property_def_id: 'pd-checklist', value_json: checklist as unknown as JSONValue });
          }
        }

        // pd-intent inferred from preset (Tracker / Habit). dec-0015.
        if (preset.intent) {
          fields.push({ property_def_id: 'pd-intent', value_text: preset.intent });
        }

        // Habit + Tracker — pd-count_target + pd-tracker_cadences. dec-0024.
        if ((entryId === 'habit' || entryId === 'tracker') && countTarget != null) {
          fields.push({ property_def_id: 'pd-count_target', value_num: countTarget });
        }
        if ((entryId === 'habit' || entryId === 'tracker') && trackerCadences.length > 0) {
          fields.push({ property_def_id: 'pd-tracker_cadences', value_json: trackerCadences as unknown as JSONValue });
        }

        // pd-tracked_properties — the freshly-created scoped pdIds. Empty
        // pendingCustomFields → skip; behavior_config projection handles
        // absence correctly.
        if (createdPdIds.length > 0) {
          fields.push({ property_def_id: 'pd-tracked_properties', value_json: createdPdIds as unknown as JSONValue });
        }

        if (fields.length > 0) {
          await recordAction({
            item_id: created.id,
            user_id: DEFAULT_USER_ID,
            source: 'manual',
            behavior: preset.behaviors[0] ?? null,
            fields,
            // skipTx: outer withTransactionAsync already holds BEGIN.
            skipTx: true,
          });
        }

        // 4. Label assignments — preserved from pre-Xc.
        for (const [, set] of selected) {
          if (set.size === 0) continue;
          await applyAssignmentToggle({
            entity_id: created.id,
            entity_type: 'item',
            toAdd: [...set],
            toRemove: [],
            skipTx: true,
          });
        }
      });
      setSaving(false);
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
        scheme,
        notes,
        setNotes,
        listItems,
        setListItems,
        checklist,
        setChecklist,
        hue: entry.hue,
        recurrenceKind,
        setRecurrenceKind,
        byday,
        setByday,
        bymonthday,
        setBymonthday,
        customRules,
        setCustomRules,
        slots,
        setSlots,
        setEditingSlotIdx,
        setSlotSheetVisible,
        onCustomRecurrence: () => onCustomRecurrence?.(slots, customRules?.[0], (rules) => { setCustomRules(rules); setRecurrenceKind('custom'); }),
        startDt,
        setStartDt,
        endDt,
        setEndDt,
        dueDt,
        setDueDt,
        pickerOpen,
        setPickerOpen,
        trackerCadences,
        setTrackerCadences,
        countTarget,
        setCountTarget,
        pendingCustomFieldCount: pendingCustomFields.length,
        onOpenLogFields: () => setLogFieldsSheetOpen(true),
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
            repeat,
            setRepeat,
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
    <>
      <FormShell
        entryId={entryId}
        canSave={canSave}
        saveLabel={saveLabel}
        onCancel={onCancel}
        onSave={handleSave}
      >
        {body}
      </FormShell>
      <SlotEditorSheet
        visible={slotSheetVisible}
        initial={editingSlotIdx !== null ? slots[editingSlotIdx] : undefined}
        hue="teal"
        onCancel={() => { setSlotSheetVisible(false); setEditingSlotIdx(null); }}
        onSave={(slot) => {
          if (editingSlotIdx !== null) {
            setSlots(slots.map((s, i) => i === editingSlotIdx ? slot : s));
          } else {
            setSlots([...slots, slot]);
          }
          setSlotSheetVisible(false);
          setEditingSlotIdx(null);
        }}
      />
      <DateTimePickerSheet
        visible={pickerOpen !== null}
        initial={pickerOpen === 'start' && startDt ? new Date(startDt.at) :
                 pickerOpen === 'end' && endDt ? new Date(endDt.at) :
                 pickerOpen === 'due' && dueDt ? new Date(dueDt.at) :
                 undefined}
        mode="datetime"
        onConfirm={(iso) => {
          if (pickerOpen === 'start') setStartDt({ at: iso });
          if (pickerOpen === 'end')   setEndDt({ at: iso });
          if (pickerOpen === 'due')   setDueDt({ at: iso });
          setPickerOpen(null);
        }}
        onCancel={() => setPickerOpen(null)}
      />
      {/* R3 (plan Resolutions 2026-05-20): LogFieldsBuilder mounted as a
          BottomSheet — NOT a route push, NOT pre-save. Pending fields live
          in CreateItem state; the atomic Save tx persists them. */}
      <BottomSheet
        visible={logFieldsSheetOpen}
        onClose={() => setLogFieldsSheetOpen(false)}
      >
        <LogFieldsBuilder
          mode="pre-create"
          itemName={trimmed || 'this item'}
          pendingCustomFields={pendingCustomFields}
          setPendingCustomFields={setPendingCustomFields}
          onClose={() => setLogFieldsSheetOpen(false)}
        />
      </BottomSheet>
    </>
  );
}

interface PrimaryProps {
  entryId: EntryId;
  scheme: ReturnType<typeof useColorScheme>;
  notes: string;
  setNotes: (v: string) => void;
  listItems: string[];
  setListItems: (v: string[]) => void;
  checklist: string[];
  setChecklist: (v: string[]) => void;
  hue: ReturnType<typeof pickerEntry>['hue'];
  // Routine scheduling (Xb)
  recurrenceKind: 'daily' | 'weekly' | 'monthly' | 'custom' | null;
  setRecurrenceKind: (v: 'daily' | 'weekly' | 'monthly' | 'custom' | null) => void;
  byday: number[];
  setByday: (v: number[]) => void;
  bymonthday: number[];
  setBymonthday: (v: number[]) => void;
  customRules: RuleObj[] | null;
  setCustomRules: (v: RuleObj[] | null) => void;
  slots: Slot[];
  setSlots: (v: Slot[]) => void;
  setEditingSlotIdx: (v: number | null) => void;
  setSlotSheetVisible: (v: boolean) => void;
  onCustomRecurrence: () => void;
  // Datetime (Xb — event / reminder / todo)
  startDt: DatetimeValue | null;
  setStartDt: (v: DatetimeValue) => void;
  endDt: DatetimeValue | null;
  setEndDt: (v: DatetimeValue) => void;
  dueDt: DatetimeValue | null;
  setDueDt: (v: DatetimeValue) => void;
  pickerOpen: null | 'start' | 'end' | 'due';
  setPickerOpen: (v: null | 'start' | 'end' | 'due') => void;
  // Xc Quantity/Intent (Tracker + Habit)
  trackerCadences: string[];
  setTrackerCadences: (v: string[]) => void;
  countTarget: number | null;
  setCountTarget: (v: number) => void;
  pendingCustomFieldCount: number;
  onOpenLogFields: () => void;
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
    case 'todo': {
      return (
        <>
          <FieldLabel optional>Deadline</FieldLabel>
          <EDRowField
            label="Date · time"
            value={p.dueDt ? formatDtForDisplay(p.dueDt.at) : null}
            placeholder="Pick a date"
            icon="◷"
            onPress={() => p.setPickerOpen('due')}
          />
          <ChipRow>
            {DEADLINE_QUICK.map((q) => (
              <Chip key={q.value} hue="plum" onPress={() => {
                const iso = quickPickResolve(q.value as QuickPickToken, new Date());
                p.setDueDt({ at: iso, token: q.value });
              }}>
                {q.label}
              </Chip>
            ))}
          </ChipRow>
          <FieldLabel optional>Checklist</FieldLabel>
          <ChecklistField value={p.checklist} onChange={p.setChecklist} />
          <FieldLabel optional>Notes</FieldLabel>
          <TextAreaRow
            value={p.notes}
            onChangeText={p.setNotes}
            placeholder="Anything to remember…"
          />
        </>
      );
    }
    case 'event': {
      return (
        <>
          <FieldLabel>Starts</FieldLabel>
          <EDRowField
            label="Date · time"
            value={p.startDt ? formatDtForDisplay(p.startDt.at) : null}
            placeholder="Pick a time"
            icon="◷"
            onPress={() => p.setPickerOpen('start')}
          />
          <FieldLabel optional>Ends</FieldLabel>
          <EDRowField
            label="Date · time"
            value={p.endDt ? formatDtForDisplay(p.endDt.at) : null}
            placeholder="Pick a time"
            icon="◷"
            onPress={() => p.setPickerOpen('end')}
          />
        </>
      );
    }
    case 'list':
      // Members added via edit-list after creation. Surfacing an item picker
      // inside Create would duplicate that flow; Xa ships empty-list creation
      // and the user adds members from the list detail screen.
      return null;
    case 'reminder': {
      return (
        <>
          <FieldLabel>When</FieldLabel>
          <DateTimeRow
            label="Date · time"
            valueLabel={p.startDt ? formatDtForDisplay(p.startDt.at) : null}
            placeholder="Pick a time"
            onPress={() => p.setPickerOpen('start')}
          />
          <View style={styles.gap8}>
            <ChipRow>
              {REMINDER_QUICK.map((q) => (
                <Chip key={q.value} hue="amber" onPress={() => {
                  const iso = quickPickResolve(q.value as QuickPickToken, new Date());
                  p.setStartDt({ at: iso, token: q.value });
                }}>
                  {q.label}
                </Chip>
              ))}
            </ChipRow>
          </View>
        </>
      );
    }
    case 'routine': {
      const scheme = p.scheme;
      const handleRecurrencePick = (k: 'daily' | 'weekly' | 'monthly' | 'custom') => {
        if (k === 'custom') {
          p.onCustomRecurrence();
          return;
        }
        p.setRecurrenceKind(k);
        p.setCustomRules(null);
      };
      return (
        <>
          <FieldLabel>Recurrence</FieldLabel>
          <ChipRow>
            {(['daily', 'weekly', 'monthly'] as const).map(k => (
              <Chip key={k} on={p.recurrenceKind === k && p.customRules === null} hue="teal" onPress={() => handleRecurrencePick(k)}>
                {k[0].toUpperCase() + k.slice(1)}
              </Chip>
            ))}
            <Chip on={p.customRules !== null} hue="teal" onPress={() => handleRecurrencePick('custom')}>Custom…</Chip>
          </ChipRow>
          {p.recurrenceKind === 'weekly' && p.customRules === null && (
            <WeeklySubPicker selected={p.byday} onChange={p.setByday} hue="teal" />
          )}
          {p.recurrenceKind === 'monthly' && p.customRules === null && (
            <MonthlySubPicker
              bymonthday={p.bymonthday}
              byday={p.byday.map(i => (['SU','MO','TU','WE','TH','FR','SA'] as const)[i])}
              onChange={(next) => {
                if (next.bymonthday !== undefined) { p.setBymonthday(next.bymonthday); p.setByday([]); }
                if (next.byday !== undefined) {
                  const DOW = ['SU','MO','TU','WE','TH','FR','SA'];
                  const idxs = next.byday.map(t => DOW.indexOf(t.replace(/^-?\d+/, '')));
                  p.setByday(idxs.filter(i => i >= 0)); p.setBymonthday([]);
                }
              }}
              hue="teal"
            />
          )}

          <FieldLabel optional>Times</FieldLabel>
          {p.slots.length === 0 && (
            <View style={[styles.emptySlotCard, { borderColor: scheme === 'dark' ? colors.dark.borderStrong : colors.light.borderStrong }]}>
              <Text style={[typeStyles.caption, { color: scheme === 'dark' ? colors.dark.fgSubtle : colors.light.fgSubtle, textAlign: 'center' }]}>
                No specific times — fires daily, no reminders
              </Text>
            </View>
          )}
          {p.slots.map((s, i) => (
            <Pressable key={i} onPress={() => { p.setEditingSlotIdx(i); p.setSlotSheetVisible(true); }} style={[styles.slotRow, { backgroundColor: scheme === 'dark' ? colors.dark.surface : colors.light.surface, borderColor: scheme === 'dark' ? colors.dark.border : colors.light.border }]}>
              <View style={[styles.slotGlyph, { backgroundColor: s.kind === 'anytime' ? (scheme === 'dark' ? colors.dark.surface2 : colors.light.surface2) : (scheme === 'dark' ? colors.dark.tealSoft : colors.light.tealSoft) }]}>
                <Text style={{ color: s.kind === 'anytime' ? (scheme === 'dark' ? colors.dark.fgSubtle : colors.light.fgSubtle) : (scheme === 'dark' ? colors.dark.teal : colors.light.teal) }}>{s.kind === 'anytime' ? '∞' : '◷'}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ fontFamily: fontFamily.mono, fontSize: 16, fontWeight: '600', color: scheme === 'dark' ? colors.dark.fg : colors.light.fg }}>
                  {s.kind === 'anytime' ? 'Anytime' : s.hhmm}
                </Text>
                {s.kind === 'specific' && (
                  <Text style={[typeStyles.caption, { color: scheme === 'dark' ? colors.dark.fgSubtle : colors.light.fgSubtle }]}>{hhmmToBucket(s.hhmm)}</Text>
                )}
              </View>
              <Pressable onPress={() => p.setSlots(p.slots.filter((_, idx) => idx !== i))}>
                <Text style={{ color: scheme === 'dark' ? colors.dark.fgFaint : colors.light.fgFaint, fontSize: 16, padding: 4 }}>✕</Text>
              </Pressable>
            </Pressable>
          ))}
          <Pressable onPress={() => { p.setEditingSlotIdx(null); p.setSlotSheetVisible(true); }} style={[styles.addSlotRow, { borderColor: scheme === 'dark' ? colors.dark.borderStrong : colors.light.borderStrong }]}>
            <Text style={{ color: scheme === 'dark' ? colors.dark.teal : colors.light.teal, fontWeight: '600' }}>+ Add time</Text>
          </Pressable>
        </>
      );
    }
    case 'tracker':
      return (
        <>
          <FieldLabel optional>Cadence</FieldLabel>
          <TrackerCadenceField
            value={p.trackerCadences}
            onChange={p.setTrackerCadences}
            hue="olive"
          />
          <FieldLabel optional>Target per log</FieldLabel>
          <NumRow value={p.countTarget} onChange={p.setCountTarget} min={0} max={9999} />
          <LogFieldsTile
            entryId="tracker"
            pendingCount={p.pendingCustomFieldCount}
            onPress={p.onOpenLogFields}
          />
        </>
      );
    case 'habit':
      return (
        <>
          <FieldLabel optional>Cadence</FieldLabel>
          <TrackerCadenceField
            value={p.trackerCadences}
            onChange={p.setTrackerCadences}
            hue="teal"
          />
          <FieldLabel optional>Target per log</FieldLabel>
          <NumRow value={p.countTarget} onChange={p.setCountTarget} min={0} max={9999} />
          <LogFieldsTile
            entryId="habit"
            pendingCount={p.pendingCustomFieldCount}
            onPress={p.onOpenLogFields}
          />
        </>
      );
  }
}

interface AdvancedProps {
  entryId: EntryId;
  repeat: string | null;
  setRepeat: (v: string) => void;
}

function renderEntryAdvanced(p: AdvancedProps) {
  switch (p.entryId) {
    case 'note':
      return null;
    case 'todo':
      return null;
    case 'event':
      return null;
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
    case 'routine':
    case 'habit':
    case 'list':
      return null;
  }
}

interface LogFieldsTileProps {
  entryId: 'tracker' | 'habit';
  pendingCount?: number;
  onPress?: () => void;
}

function LogFieldsTile({ entryId, pendingCount = 0, onPress }: LogFieldsTileProps) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const title = entryId === 'tracker' ? 'Log fields' : 'Log template';
  const subtitle =
    pendingCount > 0
      ? `${pendingCount} field${pendingCount === 1 ? '' : 's'} pending — tap to edit`
      : entryId === 'tracker'
        ? 'What to capture each time you log'
        : 'Optional — capture details on each tap';
  const ctaLabel = pendingCount > 0 ? 'Edit' : 'Set up';
  const tile = (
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
          {ctaLabel}
        </Text>
      </View>
    </View>
  );
  return onPress ? (
    <Pressable onPress={onPress} accessibilityRole="button">
      {tile}
    </Pressable>
  ) : (
    tile
  );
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
  event: 'labels',
  list: 'labels',
  reminder: 'repeat · labels',
  routine: 'labels',
  tracker: 'labels',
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
  emptySlotCard: { padding: 14, borderWidth: 1, borderRadius: 8, borderStyle: 'dashed', marginTop: spacing[2] },
  slotRow: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 12, borderWidth: 1, borderRadius: 8, marginTop: spacing[2] },
  slotGlyph: { width: 28, height: 28, borderRadius: 4, alignItems: 'center', justifyContent: 'center' },
  addSlotRow: { padding: 10, borderWidth: 1, borderRadius: 8, borderStyle: 'dashed', alignItems: 'center', marginTop: spacing[2] },
});

// ScrollView import kept silent — FormBody supplies the scroll; this file
// references ScrollView only for the rare embedded-scroll case (none today).
void ScrollView;

function formatDtForDisplay(iso: string): string {
  return formatDateTime12h(iso);
}

function buildRoutineRules(
  kind: 'daily' | 'weekly' | 'monthly' | 'custom' | null,
  bydayIdxs: number[],
  bymonthday: number[],
  slots: Slot[]
): RuleObj[] {
  if (kind === null || kind === 'custom') return [];
  const DOW_TOKENS = ['SU', 'MO', 'TU', 'WE', 'TH', 'FR', 'SA'];
  const form = { kind, slots } as Parameters<typeof recurrenceBuild>[0];
  if (kind === 'weekly' && bydayIdxs.length > 0)   form.byday = bydayIdxs.map(i => DOW_TOKENS[i]);
  if (kind === 'monthly' && bymonthday.length > 0) form.bymonthday = bymonthday;
  return recurrenceBuild(form, newId);
}

// Native checklist row — replaces CommaListRow for the To-do variant per
// dec-0026 ("checklist/listItems/trackerCadences move to native field shape").
// To-do is always slate-hued (per fieldConfigFor + pickerEntry).
function ChecklistField({
  value,
  onChange,
}: {
  value: string[];
  onChange: (next: string[]) => void;
}) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;

  function update(i: number, text: string) {
    onChange(value.map((v, idx) => (idx === i ? text : v)));
  }
  function add() {
    onChange([...value, '']);
  }
  function remove(i: number) {
    onChange(value.filter((_, idx) => idx !== i));
  }

  return (
    <View>
      {value.map((v, i) => (
        <View
          key={i}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            marginBottom: 6,
          }}
        >
          <View style={{ flex: 1 }}>
            <TextRow
              value={v}
              onChangeText={(t) => update(i, t)}
              placeholder="Item…"
            />
          </View>
          <Pressable onPress={() => remove(i)} hitSlop={8}>
            <Text style={{ color: T.fgFaint, fontSize: 16 }}>✕</Text>
          </Pressable>
        </View>
      ))}
      <Pressable
        onPress={add}
        style={{
          paddingVertical: 10,
          paddingHorizontal: 12,
          borderWidth: 1,
          borderRadius: 8,
          borderStyle: 'dashed',
          borderColor: T.borderStrong,
          alignItems: 'center',
        }}
      >
        <Text style={{ color: T.slate, fontWeight: '600' }}>+ Add item</Text>
      </Pressable>
    </View>
  );
}

// Native tracker-cadence row — replaces CommaListRow for Habit + Tracker per
// dec-0026. Hue passed by caller (Habit=teal, Tracker=olive).
// Extracted to its own file in T15.
function TrackerCadenceField({
  value,
  onChange,
  hue,
}: {
  value: string[];
  onChange: (next: string[]) => void;
  hue: 'teal' | 'olive';
}) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;

  function update(i: number, text: string) {
    onChange(value.map((v, idx) => (idx === i ? text : v)));
  }
  function add() {
    onChange([...value, '']);
  }
  function remove(i: number) {
    onChange(value.filter((_, idx) => idx !== i));
  }

  return (
    <View>
      {value.map((v, i) => (
        <View
          key={i}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: 8,
            marginBottom: 6,
          }}
        >
          <View style={{ flex: 1 }}>
            <TextRow
              value={v}
              onChangeText={(t) => update(i, t)}
              placeholder="e.g. daily"
            />
          </View>
          <Pressable onPress={() => remove(i)} hitSlop={8}>
            <Text style={{ color: T.fgFaint, fontSize: 16 }}>✕</Text>
          </Pressable>
        </View>
      ))}
      <Pressable
        onPress={add}
        style={{
          paddingVertical: 10,
          paddingHorizontal: 12,
          borderWidth: 1,
          borderRadius: 8,
          borderStyle: 'dashed',
          borderColor: T.borderStrong,
          alignItems: 'center',
        }}
      >
        <Text style={{ color: T[hue], fontWeight: '600' }}>+ Add cadence</Text>
      </Pressable>
    </View>
  );
}
