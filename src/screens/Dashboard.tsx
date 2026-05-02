import { useEffect, useState } from 'react';
import {
  FlatList,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { ItemRow } from '../components/ItemRow';
import { listItems } from '../db/itemsDao';
import { DEFAULT_USER_ID } from '../lib/user';
import { colors, radius, spacing, type as typeStyles } from '../theme/tokens';
import type { Item } from '../types';

interface Props {
  onAddItem: () => void;
  refreshKey: number;
}

const T = colors.light;
const STATUS_BAR_HEIGHT =
  Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;

export function Dashboard({ onAddItem, refreshKey }: Props) {
  const [items, setItems] = useState<Item[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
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
  }, [refreshKey]);

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <View>
          <Text style={[typeStyles.title, { color: T.fg }]}>Items</Text>
          <Text style={[typeStyles.caption, { color: T.fgSubtle }]}>
            {items === null
              ? 'Loading…'
              : `${items.length} ${items.length === 1 ? 'item' : 'items'}`}
          </Text>
        </View>
        <Pressable
          onPress={onAddItem}
          accessibilityRole="button"
          style={({ pressed }) => [
            styles.addButton,
            pressed && { opacity: 0.7 },
          ]}
        >
          <Text style={styles.addButtonLabel}>+ New</Text>
        </Pressable>
      </View>

      {error && (
        <View style={styles.errorBox}>
          <Text style={[typeStyles.body, { color: T.danger }]}>
            Failed to load: {error}
          </Text>
        </View>
      )}

      {items !== null && items.length === 0 && !error && (
        <View style={styles.empty}>
          <Text style={[typeStyles.body, { color: T.fgSubtle }]}>
            No items yet.
          </Text>
          <Text style={[typeStyles.caption, { color: T.fgFaint, marginTop: 4 }]}>
            Tap “+ New” to create your first one.
          </Text>
        </View>
      )}

      {items !== null && items.length > 0 && (
        <FlatList
          data={items}
          keyExtractor={(it) => it.id}
          renderItem={({ item }) => <ItemRow item={item} />}
        />
      )}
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
    paddingHorizontal: spacing[5],
    paddingTop: spacing[5],
    paddingBottom: spacing[3],
  },
  addButton: {
    backgroundColor: T.teal,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: radius.md,
  },
  addButtonLabel: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '600',
  },
  errorBox: {
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[3],
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing[6],
  },
});
