import { useEffect, useState } from 'react';
import {
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { BehaviorChip } from '../components/BehaviorChip';
import { LabelChip } from '../components/LabelChip';
import { createItem } from '../db/itemsDao';
import {
  applyAssignmentToggle,
  listLabelTypes,
  listLabelsByType,
} from '../db/labelsDao';
import { DEFAULT_USER_ID } from '../lib/user';
import {
  ALL_BEHAVIORS,
  colors,
  radius,
  spacing,
  type as typeStyles,
} from '../theme/tokens';
import type { BehaviorName, ID, Label, LabelType } from '../types';

interface Props {
  onCancel: () => void;
  onCreated: () => void;
}

const T = colors.light;
const STATUS_BAR_HEIGHT =
  Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;

const SECTION_TITLES: Record<string, string> = {
  tag: 'TAGS',
  priority: 'PRIORITY',
  status: 'STATUS',
};

interface LoadedTypeData {
  type: LabelType;
  options: Label[];
}

export function CreateItem({ onCancel, onCreated }: Props) {
  const [name, setName] = useState('');
  const [behaviors, setBehaviors] = useState<BehaviorName[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [typeData, setTypeData] = useState<LoadedTypeData[]>([]);
  // labelTypeId → Set of selected label_ids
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
        // Non-fatal — user can still create the item without labels.
      }
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const trimmed = name.trim();
  const canSave = trimmed.length > 0 && behaviors.length > 0 && !saving;

  function toggleBehavior(b: BehaviorName) {
    setBehaviors((prev) =>
      prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]
    );
  }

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
        behaviors,
      });
      // Apply label assignments per type. Each type's set is independent so
      // the radio replacement logic only needs to run within one type at a
      // time — but on a fresh item there's nothing to remove.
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

  // Render order: priority, status, tags, then any user-added types.
  const orderedTypeData = (() => {
    const priority = ['priority', 'status', 'tag'];
    const score = (t: LabelType) => {
      const i = priority.indexOf(t.name);
      return i === -1 ? priority.length : i;
    };
    return [...typeData].sort((a, b) => score(a.type) - score(b.type));
  })();

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable onPress={onCancel} accessibilityRole="button" hitSlop={8}>
          <Text style={[typeStyles.body, { color: T.fgMuted }]}>Cancel</Text>
        </Pressable>
        <Text style={[typeStyles.h2, { color: T.fg }]}>New item</Text>
        <Pressable
          onPress={handleSave}
          disabled={!canSave}
          accessibilityRole="button"
          hitSlop={8}
        >
          <Text
            style={[
              typeStyles.body,
              { color: canSave ? T.teal : T.fgFaint, fontWeight: '600' },
            ]}
          >
            Save
          </Text>
        </Pressable>
      </View>

      <ScrollView contentContainerStyle={styles.body}>
        <Text style={[typeStyles.micro, styles.sectionLabel, { color: T.fgSubtle }]}>
          NAME
        </Text>
        <TextInput
          value={name}
          onChangeText={setName}
          placeholder="e.g. Take amoxicillin"
          placeholderTextColor={T.fgFaint}
          style={[typeStyles.body, styles.input, { color: T.fg, borderColor: T.border }]}
          autoFocus
          returnKeyType="done"
          onSubmitEditing={handleSave}
        />

        <Text
          style={[typeStyles.micro, styles.sectionLabel, { color: T.fgSubtle, marginTop: spacing[5] }]}
        >
          BEHAVIORS
        </Text>
        <Text style={[typeStyles.caption, { color: T.fgFaint, marginBottom: spacing[2] }]}>
          Pick at least one. Behaviors drive what the item does.
        </Text>
        <View style={styles.chipRow}>
          {ALL_BEHAVIORS.map((b) => (
            <BehaviorChip
              key={b}
              behavior={b}
              selected={behaviors.includes(b)}
              onPress={() => toggleBehavior(b)}
            />
          ))}
        </View>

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

        {error && (
          <Text style={[typeStyles.body, styles.error, { color: T.danger }]}>
            {error}
          </Text>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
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
  error: {
    marginTop: spacing[4],
  },
});
