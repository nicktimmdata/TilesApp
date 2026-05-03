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
import { listItems } from '../db/itemsDao';
import { registerTag } from '../db/nfcTagsDao';
import { primaryBehavior } from '../lib/behavior';
import { DEFAULT_USER_ID } from '../lib/user';
import {
  behaviorHue,
  behaviorMeta,
  colors,
  radius,
  spacing,
  type as typeStyles,
} from '../theme/tokens';
import type { ID, Item } from '../types';

interface Props {
  onCancel: () => void;
  onRegistered: () => void;
  prefilledUid?: string;
}

const T = colors.light;
const STATUS_BAR_HEIGHT =
  Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;

export function RegisterTag({ onCancel, onRegistered, prefilledUid }: Props) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [tagUid, setTagUid] = useState(prefilledUid ?? '');
  const [selectedItemId, setSelectedItemId] = useState<ID | null>(null);
  const [label, setLabel] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    listItems({ user_id: DEFAULT_USER_ID })
      .then((rows) => {
        if (!cancelled) setItems(rows);
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
        }
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const trimmedUid = tagUid.trim();
  const trimmedLabel = label.trim();
  const canSave = trimmedUid.length > 0 && selectedItemId !== null && !saving;

  async function handleSave() {
    if (!canSave || !selectedItemId) return;
    setSaving(true);
    setError(null);
    try {
      await registerTag({
        tag_uid: trimmedUid,
        item_id: selectedItemId,
        user_id: DEFAULT_USER_ID,
        label: trimmedLabel || null,
      });
      onRegistered();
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
        <Text style={[typeStyles.h2, { color: T.fg }]}>Register tag</Text>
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
          TAG UID
        </Text>
        <TextInput
          value={tagUid}
          onChangeText={setTagUid}
          placeholder="Scan a tag or paste a UID"
          placeholderTextColor={T.fgFaint}
          style={[typeStyles.mono, styles.input, { color: T.fg, borderColor: T.border }]}
          autoCapitalize="none"
          autoCorrect={false}
          autoFocus={!prefilledUid}
        />
        <Text style={[typeStyles.caption, { color: T.fgFaint, marginTop: spacing[1] }]}>
          Phase 1 stub: live NFC scan ships at end of session. Use the dev "Simulate scan" dropdown on the dashboard to generate UIDs.
        </Text>

        <Text
          style={[
            typeStyles.micro,
            styles.sectionLabel,
            { color: T.fgSubtle, marginTop: spacing[5] },
          ]}
        >
          LABEL (OPTIONAL)
        </Text>
        <TextInput
          value={label}
          onChangeText={setLabel}
          placeholder='e.g. "On the medicine bottle"'
          placeholderTextColor={T.fgFaint}
          style={[typeStyles.body, styles.input, { color: T.fg, borderColor: T.border }]}
        />

        <Text
          style={[
            typeStyles.micro,
            styles.sectionLabel,
            { color: T.fgSubtle, marginTop: spacing[5] },
          ]}
        >
          BIND TO ITEM
        </Text>
        {items === null && (
          <Text style={[typeStyles.body, { color: T.fgSubtle }]}>Loading…</Text>
        )}
        {items !== null && items.length === 0 && (
          <Text style={[typeStyles.body, { color: T.fgSubtle }]}>
            No items yet. Create one first.
          </Text>
        )}
        {items !== null &&
          items.map((it) => {
            const primary = primaryBehavior(it);
            const hue = primary ? T[behaviorHue[primary]] : T.slate;
            const selected = selectedItemId === it.id;
            return (
              <Pressable
                key={it.id}
                onPress={() => setSelectedItemId(it.id)}
                style={[
                  styles.itemRow,
                  {
                    borderColor: selected ? T.teal : T.border,
                    backgroundColor: selected ? T.tealSoft : T.surface,
                  },
                ]}
              >
                <View style={[styles.hueBar, { backgroundColor: hue }]} />
                <View style={styles.itemBody}>
                  <Text style={[typeStyles.body, { color: T.fg }]}>{it.name}</Text>
                  <Text style={[typeStyles.caption, { color: T.fgSubtle }]}>
                    {it.behaviors.map((b) => behaviorMeta[b].label).join(' · ') ||
                      'no behaviors'}
                  </Text>
                </View>
              </Pressable>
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
  itemRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[3],
    gap: spacing[3],
    marginBottom: spacing[2],
  },
  hueBar: {
    width: 4,
    borderRadius: 2,
  },
  itemBody: {
    flex: 1,
    gap: 2,
  },
  error: {
    marginTop: spacing[4],
  },
});
