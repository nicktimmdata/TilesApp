import { useState } from 'react';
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
import { createItem } from '../db/itemsDao';
import { DEFAULT_USER_ID } from '../lib/user';
import {
  ALL_BEHAVIORS,
  colors,
  radius,
  spacing,
  type as typeStyles,
} from '../theme/tokens';
import type { BehaviorName } from '../types';

interface Props {
  onCancel: () => void;
  onCreated: () => void;
}

const T = colors.light;
const STATUS_BAR_HEIGHT =
  Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;

export function CreateItem({ onCancel, onCreated }: Props) {
  const [name, setName] = useState('');
  const [behaviors, setBehaviors] = useState<BehaviorName[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const trimmed = name.trim();
  const canSave = trimmed.length > 0 && behaviors.length > 0 && !saving;

  function toggleBehavior(b: BehaviorName) {
    setBehaviors((prev) =>
      prev.includes(b) ? prev.filter((x) => x !== b) : [...prev, b]
    );
  }

  async function handleSave() {
    if (!canSave) return;
    setSaving(true);
    setError(null);
    try {
      await createItem({
        user_id: DEFAULT_USER_ID,
        name: trimmed,
        behaviors,
      });
      onCreated();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
      setSaving(false);
    }
  }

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
