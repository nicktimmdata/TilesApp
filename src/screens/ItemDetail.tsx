import { useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { BehaviorChip } from '../components/BehaviorChip';
import { LabelChip } from '../components/LabelChip';
import { NavShell } from '../components/nav/NavShell';
import type { ContextMenuConfig } from '../components/nav/ContextMenu';
import { getItemById } from '../db/itemsDao';
import { getAssignedLabels, type AssignedLabel } from '../db/labelsDao';
import { listParents } from '../db/membershipsDao';
import { colors, spacing, type as typeStyles } from '../theme/tokens';
import type { ID, Item } from '../types';

interface Props {
  itemId: ID;
  onBack: () => void;
  onOpenList: (listId: ID) => void;
  onEdit: (itemId: ID) => void;
}

const T = colors.light;

// Decision 0001 — internal label_type.name → user-facing section header.
const SECTION_TITLES: Record<string, string> = {
  tag: 'TAGS',
  priority: 'PRIORITY',
  status: 'STATUS',
};

// Render order for label sections; user-added types fall to the end.
const TYPE_ORDER = ['priority', 'status', 'tag'];

// Layer-1 read-only drill-through (decision 0006). Shows the item's labels
// as chips, lists membership, and a context-menu Edit entry that pushes
// EditItem.
export function ItemDetail({ itemId, onBack, onOpenList, onEdit }: Props) {
  const [item, setItem] = useState<Item | null>(null);
  const [parents, setParents] = useState<Item[] | null>(null);
  const [labels, setLabels] = useState<AssignedLabel[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    (async () => {
      try {
        const [it, ps, lbls] = await Promise.all([
          getItemById(itemId),
          listParents(itemId),
          getAssignedLabels(itemId, 'item'),
        ]);
        if (cancelled) return;
        setItem(it);
        setParents(ps);
        setLabels(lbls);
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

  const labelsByType = useMemo(() => {
    const out = new Map<string, AssignedLabel[]>();
    if (!labels) return out;
    for (const l of labels) {
      const list = out.get(l.type_name) ?? [];
      list.push(l);
      out.set(l.type_name, list);
    }
    return out;
  }, [labels]);

  const sectionOrder = useMemo(() => {
    const types = Array.from(labelsByType.keys());
    return types.sort((a, b) => {
      const ai = TYPE_ORDER.indexOf(a);
      const bi = TYPE_ORDER.indexOf(b);
      const an = ai === -1 ? TYPE_ORDER.length : ai;
      const bn = bi === -1 ? TYPE_ORDER.length : bi;
      return an - bn;
    });
  }, [labelsByType]);

  const title = item?.name ?? 'Item';

  const contextMenu: ContextMenuConfig = useMemo(
    () => ({
      title,
      sections: [
        {
          label: 'Edit',
          items: [
            {
              id: 'edit-item',
              name: 'Edit item',
              hint: 'Name, labels, lists',
              glyph: '✎',
              onPress: () => onEdit(itemId),
            },
          ],
        },
      ],
    }),
    [title, itemId, onEdit]
  );

  return (
    <NavShell mode="stacked" title={title} onBack={onBack} contextMenu={contextMenu}>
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

          {sectionOrder.map((typeName) => {
            const list = labelsByType.get(typeName) ?? [];
            return (
              <View key={typeName}>
                <SectionLabel>
                  {SECTION_TITLES[typeName] ?? typeName.toUpperCase()}
                </SectionLabel>
                <View style={styles.chipRow}>
                  {list.map((l) => (
                    <LabelChip key={l.id} label={l} />
                  ))}
                </View>
              </View>
            );
          })}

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
