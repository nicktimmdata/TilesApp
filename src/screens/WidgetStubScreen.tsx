import { useCallback, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { listChildren } from '../db/membershipsDao';
import { getItemById } from '../db/itemsDao';
import { getDatabase } from '../db/db';
import { resolveUiSetting } from '../lib/uiSettingsResolver';
import { colors, radius, spacing, type as typeStyles } from '../theme/tokens';
import type { ID, Item } from '../types';

const PRACTICE_ORGANIZER_ID: ID = 'it-practice-organizer';
const WIDGET_OBJECT_ID: ID = 'obj-practice-widget';

interface Props {
  onBack: () => void;
}

interface MemberRow {
  item: Item;
  accent: string | null;
}

const T = colors.light;
const STATUS_BAR_HEIGHT =
  Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;

// F5 stub. Validates uiSettingsResolver per-(item × surface) chain on real
// dogfood data (Practice Organizer list seeded via migration_016).
// NOT a tap-to-log screen. Render-only — no archive, no checklist UI, no
// completable_within_list semantics. Those land in S7+.
export function WidgetStubScreen({ onBack }: Props) {
  const [list, setList] = useState<Item | null>(null);
  const [rows, setRows] = useState<MemberRow[] | null>(null);
  const [hideCompleted, setHideCompleted] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const parent = await getItemById(PRACTICE_ORGANIZER_ID);
      if (!parent) {
        setError(
          `Practice Organizer not found (id=${PRACTICE_ORGANIZER_ID}). Did migration_016 run?`
        );
        return;
      }
      setList(parent);

      const children = await listChildren(PRACTICE_ORGANIZER_ID);

      const hide = await resolveUiSetting<number | null>({
        key: 'hide_completed_on_surface',
        ctx: { item_id: parent.id, object_id: WIDGET_OBJECT_ID },
        default: null,
      });
      setHideCompleted(hide === 1);

      const completedIds = hide === 1 ? await loadCompletedIds(children.map((c) => c.item.id)) : new Set<ID>();

      const memberRows: MemberRow[] = [];
      for (const { item } of children) {
        if (completedIds.has(item.id)) continue;
        const accent = await resolveUiSetting<string | null>({
          key: 'accent_color',
          ctx: { item_id: item.id, object_id: WIDGET_OBJECT_ID },
          default: null,
        });
        memberRows.push({ item, accent });
      }
      setRows(memberRows);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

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
        <Text style={[typeStyles.h2, { color: T.fg, flex: 1 }]} numberOfLines={1}>
          {list?.name ?? 'Practice Widget'}
        </Text>
      </View>

      {error && (
        <View style={styles.message}>
          <Text style={[typeStyles.bodyR, { color: T.danger }]}>{error}</Text>
        </View>
      )}

      {!error && !rows && (
        <View style={styles.message}>
          <ActivityIndicator />
        </View>
      )}

      {!error && rows && (
        <FlatList
          data={rows}
          keyExtractor={(r) => r.item.id}
          contentContainerStyle={styles.listBody}
          ListHeaderComponent={
            <Text style={[typeStyles.caption, styles.hint, { color: T.fgSubtle }]}>
              {rows.length} member{rows.length === 1 ? '' : 's'} ·
              hide_completed_on_surface = {hideCompleted ? 'on' : 'off'}
            </Text>
          }
          renderItem={({ item: row }) => (
            <View style={styles.row}>
              <View
                style={[
                  styles.accentBar,
                  { backgroundColor: row.accent ?? T.border },
                ]}
              />
              <View style={{ flex: 1 }}>
                <Text style={[typeStyles.body, { color: T.fg }]}>
                  {row.item.name}
                </Text>
                <Text style={[typeStyles.caption, { color: T.fgFaint }]}>
                  {row.item.behaviors.join(' · ') || 'no behaviors'}
                </Text>
              </View>
              {row.accent && (
                <Text style={[typeStyles.mono, { color: T.fgFaint, fontSize: 11 }]}>
                  {row.accent}
                </Text>
              )}
            </View>
          )}
        />
      )}
    </View>
  );
}

async function loadCompletedIds(itemIds: ID[]): Promise<Set<ID>> {
  if (itemIds.length === 0) return new Set();
  const db = await getDatabase();
  const placeholders = itemIds.map(() => '?').join(', ');
  const rows = await db.getAllAsync<{ item_id: string }>(
    `SELECT item_id FROM item_properties
      WHERE property_def_id = 'pd-complete'
        AND value_num = 1
        AND item_id IN (${placeholders})`,
    ...itemIds
  );
  return new Set(rows.map((r) => r.item_id));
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
  message: {
    padding: spacing[4],
    alignItems: 'center',
    gap: spacing[2],
  },
  listBody: {
    paddingVertical: spacing[2],
  },
  hint: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[2],
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: T.divider,
    backgroundColor: T.surface,
  },
  accentBar: {
    width: 4,
    height: 28,
    borderRadius: radius.sm,
  },
});
