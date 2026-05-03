import { useEffect, useRef, useState } from 'react';
import {
  Alert,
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
import { getTagByUid, registerTag } from '../db/nfcTagsDao';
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

  // Mirror items so the prefilledUid effect's promise callback can read the
  // latest list (the closure captured `items` at effect-run time, which may
  // have been null if scan-while-load).
  const itemsRef = useRef<Item[] | null>(null);
  itemsRef.current = items;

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

  // prefilledUid handling — three distinct cases:
  //   1. Initial mount with prefilledUid: explicit edit-from-Manage-NFC tap.
  //      Load the existing binding directly so the form is editable.
  //   2. Scan-while-open, new UID has NO existing binding: sync the input
  //      and show "Tag UID updated" feedback.
  //   3. Scan-while-open, new UID has an existing binding: PROMPT before
  //      mutating form state. User chose to scan a different tag, but that
  //      tag is already registered — silent overwrite would (a) clobber the
  //      current form's in-progress edits and (b) make Save look like a
  //      no-op when it actually upserts the scanned tag's existing data.
  const isFirstRender = useRef(true);
  useEffect(() => {
    const isInitial = isFirstRender.current;
    isFirstRender.current = false;

    if (!prefilledUid) return;

    let cancelled = false;
    getTagByUid(prefilledUid)
      .then((existing) => {
        if (cancelled) return;

        if (isInitial) {
          // Case 1: edit flow. Load whatever binding the DB has.
          setTagUid(prefilledUid);
          if (existing?.item_id) setSelectedItemId(existing.item_id);
          if (existing?.label) setLabel(existing.label);
          return;
        }

        if (!existing) {
          // Case 2: scanned a fresh tag while open. Sync + feedback.
          setTagUid(prefilledUid);
          Alert.alert('Tag UID updated', `New: ${prefilledUid}`);
          return;
        }

        // Case 3: scanned a tag that's already registered. Prompt.
        const boundItem = itemsRef.current?.find(
          (i) => i.id === existing.item_id
        );
        const itemDesc = boundItem ? `"${boundItem.name}"` : 'an item';
        const labelDesc = existing.label
          ? `\nLabel: "${existing.label}"`
          : '';
        Alert.alert(
          'Tag already registered',
          `${prefilledUid} is bound to ${itemDesc}.${labelDesc}\n\nSwitch to editing it? (Cancel keeps your current edits.)`,
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Switch',
              onPress: () => {
                setTagUid(prefilledUid);
                if (existing.item_id) setSelectedItemId(existing.item_id);
                setLabel(existing.label ?? '');
              },
            },
          ]
        );
      })
      .catch(() => {
        // Lookup failed — fall back to the simple sync so the user can keep
        // working manually.
        if (!cancelled && !isInitial) setTagUid(prefilledUid);
      });
    return () => {
      cancelled = true;
    };
  }, [prefilledUid]);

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
      // Explicit save feedback. Without this, edit flows look like a no-op
      // (no toast, no visible diff in Manage NFC if the saved data matched
      // what was already there). User dismisses → navigate back.
      const boundItem = itemsRef.current?.find((i) => i.id === selectedItemId);
      const itemDesc = boundItem ? `"${boundItem.name}"` : 'item';
      const labelDesc = trimmedLabel ? `\nLabel: "${trimmedLabel}"` : '';
      Alert.alert(
        'Saved',
        `Tag ${trimmedUid} → ${itemDesc}${labelDesc}`,
        [{ text: 'OK', onPress: onRegistered }]
      );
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
          Tap a tag to fill its UID here, or paste/type one manually.
          Drawer › DEV — SIMULATE SCAN supplies stub UIDs in dev builds.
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
