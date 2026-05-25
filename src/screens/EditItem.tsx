import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme,
} from 'react-native';
import { LabelChip } from '../components/LabelChip';
import { CommaListRow } from '../components/forms/CommaListRow';
import { GoalEditorSheet } from '../components/forms/GoalEditorSheet';
import { NumRow } from '../components/forms/NumRow';
import { RadioRow } from '../components/forms/RadioRow';
import * as goalsDao from '../db/goalsDao';
import type { CreateGoalInput } from '../db/goalsDao';
import {
  applyAssignmentToggle,
  getAssignedLabels,
  listLabelTypes,
  listLabelsByType,
} from '../db/labelsDao';
import { listItemProperties } from '../db/itemPropertiesDao';
import { getItemById, listItems, updateItem } from '../db/itemsDao';
import {
  MembershipError,
  addMembership,
  listParents,
  removeMembershipByPair,
} from '../db/membershipsDao';
import { recordAction } from '../db/writePath';
import { primaryBehavior } from '../lib/behavior';
import { DEFAULT_USER_ID } from '../lib/user';
import {
  behaviorHue,
  colors,
  radius,
  spacing,
  type as typeStyles,
  type ColorTokens,
} from '../theme/tokens';
import type {
  Goal,
  ID,
  Item,
  JSONValue,
  Label,
  LabelType,
  RecordActionFieldInput,
} from '../types';

interface Props {
  itemId: ID;
  onBack: () => void;
  onSaved: () => void;
  onOpenLogFields?: (itemId: ID, itemName: string) => void;
}

const STATUS_BAR_HEIGHT =
  Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;

// Maps internal label_type names → user-facing section headers (decision 0001).
const SECTION_TITLES: Record<string, string> = {
  tag: 'TAGS',
  priority: 'PRIORITY',
  status: 'STATUS',
};

interface LoadedTypeData {
  type: LabelType;
  options: Label[];
}

// Goals list summary line. Format: "name · target / period · until YYYY-MM-DD"
// or "· default" when no window. Name omitted when blank.
function goalLabel(g: Goal): string {
  const tail = g.is_default
    ? ' · default'
    : g.starts_at && g.ends_at
      ? ` · until ${g.ends_at.slice(0, 10)}`
      : '';
  const name = g.name ? `${g.name} · ` : '';
  return `${name}${g.target} / ${g.period}${tail}`;
}

// Layer-2 unified edit (decision 0006). Lets the user rename, set Tags,
// Priority, Status, and lists membership in one place. The dirty-flag pattern
// mirrors a form: edits stage in local state, Save commits sequentially,
// Cancel discards.
export function EditItem({ itemId, onBack, onSaved, onOpenLogFields }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const styles = useMemo(() => makeStyles(T), [T]);
  const [item, setItem] = useState<Item | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [name, setName] = useState('');
  const [origName, setOrigName] = useState('');

  // labelTypeId → Set of selected label_ids
  const [selected, setSelected] = useState<Map<ID, Set<ID>>>(new Map());
  const [original, setOriginal] = useState<Map<ID, Set<ID>>>(new Map());
  const [typeData, setTypeData] = useState<LoadedTypeData[]>([]);

  const [parentIds, setParentIds] = useState<Set<ID>>(new Set());
  const [origParentIds, setOrigParentIds] = useState<Set<ID>>(new Set());
  const [pickerOpen, setPickerOpen] = useState(false);
  const [allParentLookup, setAllParentLookup] = useState<Map<ID, Item>>(
    new Map()
  );

  // Xc advanced section — per-log-fields + alertable.
  const [intent, setIntent] = useState<'tracker' | 'habit' | null>(null);
  const [origIntent, setOrigIntent] = useState<'tracker' | 'habit' | null>(null);
  const [thresholdHours, setThresholdHours] = useState<number | null>(null);
  const [origThresholdHours, setOrigThresholdHours] = useState<number | null>(null);
  const [trackerCadences, setTrackerCadences] = useState<string[]>([]);
  const [origTrackerCadences, setOrigTrackerCadences] = useState<string[]>([]);

  // Goals — list + editor sheet state.
  const [goals, setGoals] = useState<Goal[]>([]);
  const [goalEditorOpen, setGoalEditorOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<Goal | null>(null);

  useEffect(() => {
    let cancelled = false;
    setLoadError(null);
    (async () => {
      try {
        const it = await getItemById(itemId);
        if (cancelled) return;
        if (!it) {
          setLoadError('Item not found.');
          return;
        }
        const types = await listLabelTypes(DEFAULT_USER_ID);
        const optionsByType = await Promise.all(
          types.map(async (t) => ({ type: t, options: await listLabelsByType(t.id) }))
        );
        const assigned = await getAssignedLabels(itemId, 'item');
        const parents = await listParents(itemId);

        // Xc — seed advanced section state from item_properties.
        const props = await listItemProperties(itemId);
        const propsById = new Map(props.map((p) => [p.property_def_id, p]));
        const initialIntent =
          (propsById.get('pd-intent')?.value_text as 'tracker' | 'habit' | undefined) ?? null;
        const initialThresholdMin = propsById.get('pd-late_threshold_min')?.value_num ?? null;
        const initialThresholdHours =
          initialThresholdMin != null ? initialThresholdMin / 60 : null;
        const initialCadences =
          (propsById.get('pd-tracker_cadences')?.value_json as string[] | undefined) ?? [];

        // Build initial selected map from assigned + types — every type gets
        // an entry so the rendering loop doesn't need null checks.
        const initialSelected = new Map<ID, Set<ID>>();
        for (const t of types) initialSelected.set(t.id, new Set());
        for (const a of assigned) {
          initialSelected.get(a.label_type_id)?.add(a.id);
        }
        const initialSelectedClone = new Map<ID, Set<ID>>();
        for (const [k, v] of initialSelected) initialSelectedClone.set(k, new Set(v));

        const parentSet = new Set(parents.map((p) => p.id));
        const parentMap = new Map<ID, Item>();
        for (const p of parents) parentMap.set(p.id, p);

        if (cancelled) return;
        setItem(it);
        setName(it.name);
        setOrigName(it.name);
        setTypeData(optionsByType);
        setSelected(initialSelected);
        setOriginal(initialSelectedClone);
        setParentIds(parentSet);
        setOrigParentIds(new Set(parentSet));
        setAllParentLookup(parentMap);
        setIntent(initialIntent);
        setOrigIntent(initialIntent);
        setThresholdHours(initialThresholdHours);
        setOrigThresholdHours(initialThresholdHours);
        setTrackerCadences(initialCadences);
        setOrigTrackerCadences(initialCadences);

        const gs = await goalsDao.listGoalsForItem(it.id);
        if (cancelled) return;
        setGoals(gs);
      } catch (err: unknown) {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : String(err));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [itemId]);

  const orderedTypeData = useMemo(() => {
    // Render order: priority, status, tags, then any user-added types.
    const priority = ['priority', 'status', 'tag'];
    const score = (t: LabelType) => {
      const i = priority.indexOf(t.name);
      return i === -1 ? priority.length : i;
    };
    return [...typeData].sort((a, b) => score(a.type) - score(b.type));
  }, [typeData]);

  const dirty = useMemo(() => {
    if (name.trim() !== origName) return true;
    for (const [typeId, set] of selected) {
      const orig = original.get(typeId) ?? new Set<ID>();
      if (set.size !== orig.size) return true;
      for (const id of set) if (!orig.has(id)) return true;
    }
    if (parentIds.size !== origParentIds.size) return true;
    for (const id of parentIds) if (!origParentIds.has(id)) return true;
    if (intent !== origIntent) return true;
    if (thresholdHours !== origThresholdHours) return true;
    if (trackerCadences.length !== origTrackerCadences.length) return true;
    for (let i = 0; i < trackerCadences.length; i++) {
      if (trackerCadences[i] !== origTrackerCadences[i]) return true;
    }
    return false;
  }, [
    name,
    origName,
    selected,
    original,
    parentIds,
    origParentIds,
    intent,
    origIntent,
    thresholdHours,
    origThresholdHours,
    trackerCadences,
    origTrackerCadences,
  ]);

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

  function removeParent(parentId: ID) {
    setParentIds((prev) => {
      const next = new Set(prev);
      next.delete(parentId);
      return next;
    });
  }

  function addParent(parent: Item) {
    setParentIds((prev) => {
      const next = new Set(prev);
      next.add(parent.id);
      return next;
    });
    setAllParentLookup((prev) => {
      if (prev.has(parent.id)) return prev;
      const next = new Map(prev);
      next.set(parent.id, parent);
      return next;
    });
    setPickerOpen(false);
  }

  const handleGoalSave = useCallback(
    async (fields: Omit<CreateGoalInput, 'item_id' | 'user_id' | 'skipTx'>) => {
      if (!item) return;
      if (editingGoal) {
        await goalsDao.updateGoal({
          goal_id: editingGoal.id,
          user_id: item.user_id,
          changes: fields as never,
        });
      } else {
        await goalsDao.createGoal({
          ...fields,
          item_id: item.id,
          user_id: item.user_id,
        });
      }
      setEditingGoal(null);
      const refreshed = await goalsDao.listGoalsForItem(item.id);
      setGoals(refreshed);
    },
    [item, editingGoal],
  );

  const handleGoalArchive = useCallback(async () => {
    if (!editingGoal || !item) return;
    await goalsDao.archiveGoal({
      goal_id: editingGoal.id,
      user_id: item.user_id,
    });
    setEditingGoal(null);
    setGoalEditorOpen(false);
    const refreshed = await goalsDao.listGoalsForItem(item.id);
    setGoals(refreshed);
  }, [editingGoal, item]);

  const handleSave = useCallback(async () => {
    if (!item) return;
    if (saving) return;
    // Bail early if nothing changed — goals write through goalsDao separately,
    // so the user can hit Save to exit even when batched diff is empty.
    if (!dirty) {
      onSaved();
      return;
    }
    const trimmed = name.trim();
    if (!trimmed) {
      Alert.alert('Name required', 'Give the item a name first.');
      return;
    }
    setSaving(true);
    try {
      // 1. Rename
      if (trimmed !== origName) {
        await updateItem({ id: item.id, name: trimmed });
      }

      // 2. Label diffs — apply per-type so radio replacement stays scoped.
      for (const [typeId, set] of selected) {
        const orig = original.get(typeId) ?? new Set<ID>();
        const toAdd = [...set].filter((id) => !orig.has(id));
        const toRemove = [...orig].filter((id) => !set.has(id));
        if (toAdd.length === 0 && toRemove.length === 0) continue;
        await applyAssignmentToggle({
          entity_id: item.id,
          entity_type: 'item',
          toAdd,
          toRemove,
        });
      }

      // 3. List membership diffs.
      const parentsToAdd = [...parentIds].filter((id) => !origParentIds.has(id));
      const parentsToRemove = [...origParentIds].filter((id) => !parentIds.has(id));
      for (const pid of parentsToRemove) {
        await removeMembershipByPair(pid, item.id);
      }
      for (const pid of parentsToAdd) {
        try {
          await addMembership({ parent_id: pid, child_id: item.id });
        } catch (err: unknown) {
          // Cycles or duplicates here mean the user picked something the DAO
          // rejected — surface with a recoverable message and continue.
          const msg =
            err instanceof MembershipError
              ? err.message
              : err instanceof Error
                ? err.message
                : String(err);
          Alert.alert('Could not add to list', msg);
        }
      }

      // 4. Xc property writes — diff against original to skip no-ops.
      const xcFields: RecordActionFieldInput[] = [];
      if (intent !== origIntent && intent != null) {
        xcFields.push({ property_def_id: 'pd-intent', value_text: intent });
      }
      if (thresholdHours !== origThresholdHours) {
        const minutes = thresholdHours != null ? thresholdHours * 60 : null;
        if (minutes != null) {
          xcFields.push({ property_def_id: 'pd-late_threshold_min', value_num: minutes });
        }
      }
      const cadencesChanged =
        trackerCadences.length !== origTrackerCadences.length ||
        trackerCadences.some((c, i) => c !== origTrackerCadences[i]);
      if (cadencesChanged) {
        xcFields.push({
          property_def_id: 'pd-tracker_cadences',
          value_json: trackerCadences as unknown as JSONValue,
        });
      }
      if (xcFields.length > 0) {
        await recordAction({
          item_id: item.id,
          user_id: DEFAULT_USER_ID,
          source: 'manual',
          behavior: item.behaviors.includes('per-log-fields') ? 'per-log-fields' : 'alertable',
          fields: xcFields,
        });
      }

      onSaved();
    } catch (err: unknown) {
      Alert.alert('Save failed', err instanceof Error ? err.message : String(err));
      setSaving(false);
    }
  }, [
    item,
    name,
    origName,
    selected,
    original,
    parentIds,
    origParentIds,
    saving,
    onSaved,
    intent,
    origIntent,
    thresholdHours,
    origThresholdHours,
    trackerCadences,
    origTrackerCadences,
    dirty,
  ]);

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={onBack} accessibilityRole="button" hitSlop={8}>
          <Text style={[typeStyles.body, { color: T.fgMuted }]}>Cancel</Text>
        </Pressable>
        <Text style={[typeStyles.h2, { color: T.fg }]}>Edit item</Text>
        <Pressable
          onPress={handleSave}
          disabled={saving}
          accessibilityRole="button"
          hitSlop={8}
        >
          <Text
            style={[
              typeStyles.body,
              { color: !saving ? T.teal : T.fgFaint, fontWeight: '600' },
            ]}
          >
            Save
          </Text>
        </Pressable>
      </View>

      {loadError && (
        <View style={styles.errorBox}>
          <Text style={[typeStyles.body, { color: T.danger }]}>{loadError}</Text>
        </View>
      )}

      {!item && !loadError && (
        <View style={styles.center}>
          <ActivityIndicator />
        </View>
      )}

      {item && (
        <ScrollView contentContainerStyle={styles.body}>
          <Text style={[typeStyles.micro, styles.sectionLabel, { color: T.fgSubtle }]}>
            NAME
          </Text>
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="Item name"
            placeholderTextColor={T.fgFaint}
            style={[typeStyles.body, styles.input, { color: T.fg, borderColor: T.border }]}
            returnKeyType="done"
          />

          {orderedTypeData.map(({ type, options }) => {
            const selectedSet = selected.get(type.id) ?? new Set<ID>();
            const sectionTitle = SECTION_TITLES[type.name] ?? type.name.toUpperCase();
            return (
              <View key={type.id}>
                <Text
                  style={[
                    typeStyles.micro,
                    styles.sectionLabel,
                    { color: T.fgSubtle, marginTop: spacing[5] },
                  ]}
                >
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

          {item.behaviors.includes('per-log-fields') && (
            <>
              <Text
                style={[
                  typeStyles.micro,
                  styles.sectionLabel,
                  { color: T.fgSubtle, marginTop: spacing[5] },
                ]}
              >
                INTENT
              </Text>
              <RadioRow
                options={[
                  { value: 'tracker', label: 'Tracker' },
                  { value: 'habit', label: 'Habit' },
                ]}
                selected={intent}
                onSelect={(v) => setIntent(v as 'tracker' | 'habit')}
              />

              <Text
                style={[
                  typeStyles.micro,
                  styles.sectionLabel,
                  { color: T.fgSubtle, marginTop: spacing[5] },
                ]}
              >
                CADENCE
              </Text>
              <CommaListRow
                value={trackerCadences}
                onChange={setTrackerCadences}
                placeholder="e.g. daily, weekly"
              />

              <Pressable
                onPress={() => onOpenLogFields?.(itemId, item.name)}
                style={styles.addToListBtn}
              >
                <Text style={[typeStyles.body, { color: T.teal, fontWeight: '600' }]}>
                  Build log template
                </Text>
              </Pressable>
            </>
          )}

          {item.behaviors.includes('alertable') && (
            <>
              <Text
                style={[
                  typeStyles.micro,
                  styles.sectionLabel,
                  { color: T.fgSubtle, marginTop: spacing[5] },
                ]}
              >
                THRESHOLD (HOURS)
              </Text>
              <NumRow
                value={thresholdHours}
                onChange={setThresholdHours}
                min={0}
                max={168}
              />
            </>
          )}

          <Text
            style={[
              typeStyles.micro,
              styles.sectionLabel,
              { color: T.fgSubtle, marginTop: spacing[5] },
            ]}
          >
            GOALS
          </Text>
          {goals.length === 0 ? (
            <Text
              style={[
                typeStyles.caption,
                { color: T.fgFaint, marginBottom: spacing[2] },
              ]}
            >
              No goals yet.
            </Text>
          ) : (
            <View>
              {goals.map((g) => (
                <Pressable
                  key={g.id}
                  onPress={() => {
                    setEditingGoal(g);
                    setGoalEditorOpen(true);
                  }}
                  style={({ pressed }) => [
                    styles.parentRow,
                    pressed && { backgroundColor: T.surface2 },
                  ]}
                >
                  <Text style={[typeStyles.body, { color: T.fg, flex: 1 }]}>
                    {goalLabel(g)}
                  </Text>
                  <Text style={[typeStyles.body, { color: T.fgFaint }]}>›</Text>
                </Pressable>
              ))}
            </View>
          )}
          <Pressable
            onPress={() => {
              setEditingGoal(null);
              setGoalEditorOpen(true);
            }}
            style={styles.addToListBtn}
          >
            <Text style={[typeStyles.body, { color: T.teal, fontWeight: '600' }]}>
              Add goal
            </Text>
          </Pressable>

          <Text
            style={[
              typeStyles.micro,
              styles.sectionLabel,
              { color: T.fgSubtle, marginTop: spacing[5] },
            ]}
          >
            LISTS
          </Text>
          {parentIds.size === 0 ? (
            <Text style={[typeStyles.caption, { color: T.fgFaint, marginBottom: spacing[2] }]}>
              Not in any lists.
            </Text>
          ) : (
            <View style={styles.parentBox}>
              {[...parentIds].map((pid) => {
                const parent = allParentLookup.get(pid);
                return (
                  <View key={pid} style={styles.parentRow}>
                    <Text style={[typeStyles.body, styles.parentName, { color: T.fg }]}>
                      {parent?.name ?? pid}
                    </Text>
                    <Pressable
                      onPress={() => removeParent(pid)}
                      accessibilityLabel={`Remove from ${parent?.name ?? 'list'}`}
                      hitSlop={6}
                    >
                      <Text style={[typeStyles.body, { color: T.danger }]}>
                        Remove
                      </Text>
                    </Pressable>
                  </View>
                );
              })}
            </View>
          )}
          <Pressable
            onPress={() => setPickerOpen(true)}
            style={({ pressed }) => [
              styles.addToListBtn,
              pressed && { backgroundColor: T.surface2 },
            ]}
          >
            <Text style={[typeStyles.body, { color: T.teal, fontWeight: '600' }]}>
              + Add to list
            </Text>
          </Pressable>
        </ScrollView>
      )}

      <ListPicker
        visible={pickerOpen}
        excludedIds={
          item
            ? new Set<ID>([item.id, ...parentIds])
            : new Set<ID>()
        }
        onCancel={() => setPickerOpen(false)}
        onPick={addParent}
      />

      <GoalEditorSheet
        visible={goalEditorOpen}
        initial={editingGoal ?? undefined}
        onSave={handleGoalSave}
        onClose={() => {
          setGoalEditorOpen(false);
          setEditingGoal(null);
        }}
        onArchive={editingGoal ? handleGoalArchive : undefined}
      />
    </View>
  );
}

// Modal picker showing every list the item isn't already in (and not the
// item itself). Cycle-creating picks are still possible here — the DAO
// rejects them on Save with a recoverable alert, matching ListDetail's pattern.
function ListPicker({
  visible,
  excludedIds,
  onCancel,
  onPick,
}: {
  visible: boolean;
  excludedIds: Set<ID>;
  onCancel: () => void;
  onPick: (item: Item) => void;
}) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;
  const styles = useMemo(() => makeStyles(T), [T]);
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!visible) {
      setItems(null);
      return;
    }
    let cancelled = false;
    setError(null);
    (async () => {
      try {
        const all = await listItems({ user_id: DEFAULT_USER_ID });
        if (cancelled) return;
        const lists = all.filter(
          (i) => i.behaviors.includes('list') && !excludedIds.has(i.id)
        );
        setItems(lists);
      } catch (err: unknown) {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [visible, excludedIds]);

  return (
    <Modal
      visible={visible}
      animationType="slide"
      onRequestClose={onCancel}
      transparent={false}
    >
      <View style={styles.pickerScreen}>
        <View style={styles.pickerHeader}>
          <Pressable onPress={onCancel} accessibilityRole="button" hitSlop={8}>
            <Text style={[typeStyles.body, { color: T.fgMuted }]}>Cancel</Text>
          </Pressable>
          <Text
            style={[typeStyles.h2, styles.pickerTitle, { color: T.fg }]}
            numberOfLines={1}
          >
            Add to list
          </Text>
          <View style={styles.pickerHeaderSpacer} />
        </View>

        {error && (
          <View style={styles.errorBox}>
            <Text style={[typeStyles.body, { color: T.danger }]}>{error}</Text>
          </View>
        )}

        {items === null && !error && (
          <View style={styles.center}>
            <ActivityIndicator />
          </View>
        )}

        {items !== null && items.length === 0 && (
          <View style={styles.empty}>
            <Text style={[typeStyles.body, { color: T.fgSubtle }]}>
              No eligible lists.
            </Text>
            <Text style={[typeStyles.caption, { color: T.fgFaint, marginTop: 4 }]}>
              Either there are no lists yet, or this item is already in all of them.
            </Text>
          </View>
        )}

        {items !== null && items.length > 0 && (
          <FlatList
            data={items}
            keyExtractor={(i) => i.id}
            renderItem={({ item }) => (
              <Pressable
                onPress={() => onPick(item)}
                android_disableSound
                style={({ pressed }) => [
                  styles.pickerRow,
                  pressed && { backgroundColor: T.surface2 },
                ]}
              >
                <View
                  style={[
                    styles.hueBar,
                    {
                      backgroundColor: primaryBehavior(item)
                        ? T[behaviorHue[primaryBehavior(item)!]]
                        : T.slate,
                    },
                  ]}
                />
                <Text
                  style={[typeStyles.body, styles.pickerRowName, { color: T.fg }]}
                  numberOfLines={1}
                >
                  {item.name}
                </Text>
              </Pressable>
            )}
          />
        )}
      </View>
    </Modal>
  );
}

function makeStyles(T: ColorTokens) {
  return StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: T.bg,
      paddingTop: STATUS_BAR_HEIGHT,
    },
    header: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing[4],
      paddingVertical: spacing[3],
      borderBottomWidth: 1,
      borderBottomColor: T.divider,
      backgroundColor: T.surface,
    },
    body: {
      padding: spacing[5],
      paddingBottom: spacing[8],
    },
    errorBox: {
      paddingHorizontal: spacing[5],
      paddingVertical: spacing[3],
    },
    center: {
      flex: 1,
      alignItems: 'center',
      justifyContent: 'center',
    },
    empty: {
      paddingHorizontal: spacing[6],
      paddingVertical: spacing[8],
      alignItems: 'center',
    },
    sectionLabel: {
      marginBottom: spacing[2],
    },
    input: {
      borderWidth: 1,
      borderRadius: radius.md,
      paddingHorizontal: spacing[3],
      paddingVertical: spacing[3],
      backgroundColor: T.surface,
    },
    chipRow: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      gap: spacing[2],
    },
    parentBox: {
      backgroundColor: T.surface,
      borderTopWidth: 1,
      borderBottomWidth: 1,
      borderColor: T.border,
      marginBottom: spacing[2],
    },
    parentRow: {
      flexDirection: 'row',
      alignItems: 'center',
      paddingHorizontal: spacing[3],
      paddingVertical: spacing[3],
      borderBottomWidth: 1,
      borderBottomColor: T.divider,
    },
    parentName: {
      flex: 1,
    },
    addToListBtn: {
      paddingVertical: spacing[3],
      paddingHorizontal: spacing[3],
      alignSelf: 'flex-start',
    },
    pickerScreen: {
      flex: 1,
      backgroundColor: T.bg,
      paddingTop: STATUS_BAR_HEIGHT,
    },
    pickerHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      paddingHorizontal: spacing[4],
      paddingVertical: spacing[3],
      borderBottomWidth: 1,
      borderBottomColor: T.divider,
      backgroundColor: T.surface,
    },
    pickerTitle: {
      flex: 1,
      paddingHorizontal: spacing[3],
      textAlign: 'center',
    },
    pickerHeaderSpacer: {
      width: 60,
    },
    pickerRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing[3],
      paddingHorizontal: spacing[4],
      paddingVertical: spacing[3],
      backgroundColor: T.surface,
      borderBottomWidth: 1,
      borderBottomColor: T.divider,
    },
    pickerRowName: {
      flex: 1,
    },
    hueBar: {
      width: 4,
      alignSelf: 'stretch',
      borderRadius: 2,
    },
  });
}
