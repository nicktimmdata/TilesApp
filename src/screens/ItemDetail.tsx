import { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BehaviorChip } from '../components/BehaviorChip';
import { NavShell } from '../components/nav/NavShell';
import { getItemById } from '../db/itemsDao';
import { listParents } from '../db/membershipsDao';
import { colors, spacing, type as typeStyles } from '../theme/tokens';
import type { ID, Item } from '../types';

interface Props {
  itemId: ID;
  onBack: () => void;
  onOpenList: (listId: ID) => void;
}

const T = colors.light;

// Bare placeholder. The shape is intentionally minimal — name, behaviors,
// "Lists this item is in" row. Per-behavior detail surfaces (history,
// goals, log calendar) come in later sessions; each behavior contributes
// its own fragment here. See CLAUDE.md > Design > Interaction model.
export function ItemDetail({ itemId, onBack, onOpenList }: Props) {
  const [item, setItem] = useState<Item | null>(null);
  const [parents, setParents] = useState<Item[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    (async () => {
      try {
        const [it, ps] = await Promise.all([
          getItemById(itemId),
          listParents(itemId),
        ]);
        if (cancelled) return;
        setItem(it);
        setParents(ps);
      } catch (err: unknown) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : String(err));
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [itemId]);

  const title = item?.name ?? 'Item';

  return (
    <NavShell mode="stacked" title={title} onBack={onBack}>
      {error && (
        <View style={styles.errorBox}>
          <Text style={[typeStyles.body, { color: T.danger }]}>
            Failed to load: {error}
          </Text>
        </View>
      )}

      {!item && !error && (
        <View style={styles.center}>
          <ActivityIndicator />
        </View>
      )}

      {item && (
        <ScrollView contentContainerStyle={styles.body}>
          <Text style={[typeStyles.title, { color: T.fg }]}>{item.name}</Text>

          {item.behaviors.length > 0 && (
            <View style={styles.chipRow}>
              {item.behaviors.map((b) => (
                <BehaviorChip key={b} behavior={b} />
              ))}
            </View>
          )}

          <SectionLabel>LISTS</SectionLabel>
          {parents === null ? null : parents.length === 0 ? (
            <Text style={[typeStyles.body, { color: T.fgFaint }]}>
              Not in any lists yet.
            </Text>
          ) : (
            <View style={styles.parentsBox}>
              {parents.map((p) => (
                <Pressable
                  key={p.id}
                  onPress={() => onOpenList(p.id)}
                  style={({ pressed }) => [
                    styles.parentRow,
                    pressed && { backgroundColor: T.surface2 },
                  ]}
                >
                  <Text style={[typeStyles.body, { color: T.fg }]}>{p.name}</Text>
                  <Text style={[typeStyles.body, { color: T.fgFaint }]}>›</Text>
                </Pressable>
              ))}
            </View>
          )}
        </ScrollView>
      )}
    </NavShell>
  );
}

function SectionLabel({ children }: { children: string }) {
  return (
    <Text
      style={[
        typeStyles.micro,
        { color: T.fgSubtle, marginTop: spacing[5], marginBottom: spacing[2] },
      ]}
    >
      {children}
    </Text>
  );
}

const styles = StyleSheet.create({
  body: {
    padding: spacing[5],
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  errorBox: {
    paddingHorizontal: spacing[5],
    paddingVertical: spacing[3],
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
    marginTop: spacing[3],
  },
  parentsBox: {
    borderTopWidth: 1,
    borderTopColor: T.divider,
  },
  parentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[2],
    borderBottomWidth: 1,
    borderBottomColor: T.divider,
  },
});
