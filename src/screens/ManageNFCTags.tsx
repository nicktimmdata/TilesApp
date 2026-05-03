import { useEffect, useState } from 'react';
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { listItems } from '../db/itemsDao';
import { deleteTag, listTags } from '../db/nfcTagsDao';
import { DEFAULT_USER_ID } from '../lib/user';
import {
  colors,
  radius,
  spacing,
  type as typeStyles,
} from '../theme/tokens';
import type { ID, Item, NFCTag } from '../types';

interface Props {
  onBack: () => void;
  onAddTag: () => void;
  onEditTag: (tagUid: string) => void;
}

const T = colors.light;
const STATUS_BAR_HEIGHT =
  Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;

export function ManageNFCTags({ onBack, onAddTag, onEditTag }: Props) {
  const [tags, setTags] = useState<NFCTag[] | null>(null);
  const [itemsById, setItemsById] = useState<Map<ID, Item>>(new Map());
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    (async () => {
      try {
        const [tagRows, itemRows] = await Promise.all([
          listTags(DEFAULT_USER_ID),
          // Include archived items so an archived item still shows its tag binding.
          listItems({ user_id: DEFAULT_USER_ID, include_archived: true }),
        ]);
        if (cancelled) return;
        const map = new Map<ID, Item>();
        for (const it of itemRows) map.set(it.id, it);
        setTags(tagRows);
        setItemsById(map);
      } catch (err: unknown) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshKey]);

  function confirmDelete(tag: NFCTag) {
    Alert.alert(
      'Delete tag binding?',
      `UID ${tag.tag_uid} will no longer be bound to any item. Future scans will prompt to register it again.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            try {
              await deleteTag(tag.id);
              setRefreshKey((k) => k + 1);
            } catch (err: unknown) {
              const msg = err instanceof Error ? err.message : String(err);
              Alert.alert('Delete failed', msg);
            }
          },
        },
      ]
    );
  }

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <Pressable
          onPress={onBack}
          accessibilityLabel="Back"
          hitSlop={6}
          style={({ pressed }) => [
            styles.backButton,
            pressed && { backgroundColor: T.surface2 },
          ]}
        >
          <Text style={[styles.backGlyph, { color: T.fgSubtle }]}>‹</Text>
        </Pressable>
        <View style={{ flex: 1 }}>
          <Text style={[typeStyles.micro, { color: T.fgFaint }]}>
            GLOBAL SETTINGS ›
          </Text>
          <Text style={[typeStyles.h2, { color: T.fg }]}>NFC tags</Text>
        </View>
        <Pressable
          onPress={onAddTag}
          accessibilityRole="button"
          hitSlop={6}
          style={({ pressed }) => [
            styles.addButton,
            pressed && { opacity: 0.85 },
          ]}
        >
          <Text style={styles.addLabel}>+ New</Text>
        </Pressable>
      </View>

      {error && (
        <View style={styles.errorBox}>
          <Text style={[typeStyles.body, { color: T.danger }]}>
            Failed to load: {error}
          </Text>
        </View>
      )}

      <ScrollView style={{ flex: 1 }} contentContainerStyle={styles.scrollBody}>
        {tags === null && (
          <Text style={[typeStyles.body, styles.empty, { color: T.fgSubtle }]}>
            Loading…
          </Text>
        )}
        {tags !== null && tags.length === 0 && !error && (
          <View style={styles.emptyBox}>
            <Text style={[typeStyles.body, { color: T.fgSubtle }]}>
              No tags registered yet.
            </Text>
            <Text style={[typeStyles.caption, { color: T.fgFaint, marginTop: 4 }]}>
              Tap "+ New" to register one.
            </Text>
          </View>
        )}
        {tags?.map((tag) => {
          const boundItem = tag.item_id ? itemsById.get(tag.item_id) : null;
          const itemDisplay = !tag.item_id
            ? 'Orphaned (item deleted)'
            : boundItem
              ? boundItem.is_archived
                ? `${boundItem.name} (archived)`
                : boundItem.name
              : 'Unknown item';
          return (
            <View key={tag.id} style={styles.tagRow}>
              <Pressable
                style={{ flex: 1 }}
                onPress={() => onEditTag(tag.tag_uid)}
                accessibilityRole="button"
              >
                <Text style={[typeStyles.body, { color: T.fg }]}>
                  {tag.label || itemDisplay}
                </Text>
                {tag.label && (
                  <Text style={[typeStyles.caption, { color: T.fgSubtle }]}>
                    → {itemDisplay}
                  </Text>
                )}
                <Text style={[typeStyles.mono, { color: T.fgFaint, marginTop: 2 }]}>
                  {tag.tag_uid} · {fmtRelative(tag.created_at)}
                </Text>
              </Pressable>
              <Pressable
                onPress={() => confirmDelete(tag)}
                accessibilityLabel={`Delete tag ${tag.tag_uid}`}
                hitSlop={8}
                style={({ pressed }) => [
                  styles.trashButton,
                  pressed && { backgroundColor: T.surface2 },
                ]}
              >
                <Text style={[styles.trashGlyph, { color: T.danger }]}>🗑</Text>
              </Pressable>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}

function fmtRelative(iso: string): string {
  const ms = Date.now() - new Date(iso).getTime();
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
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
    gap: spacing[1],
    paddingHorizontal: spacing[2],
    paddingVertical: spacing[2],
    borderBottomWidth: 1,
    borderBottomColor: T.border,
    backgroundColor: T.surface,
  },
  backButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backGlyph: {
    fontSize: 24,
    lineHeight: 24,
  },
  addButton: {
    backgroundColor: T.teal,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.md,
  },
  addLabel: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  scrollBody: {
    padding: spacing[4],
  },
  empty: {
    textAlign: 'center',
    marginTop: spacing[6],
  },
  emptyBox: {
    alignItems: 'center',
    marginTop: spacing[10],
  },
  errorBox: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
  },
  tagRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    backgroundColor: T.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: T.border,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[3],
    marginBottom: spacing[2],
  },
  trashButton: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  trashGlyph: {
    fontSize: 16,
  },
});
