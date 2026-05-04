import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import {
  createLabel,
  deleteLabel,
  getLabelTypeByName,
  listLabelsByType,
  updateLabel,
} from '../db/labelsDao';
import { DEFAULT_USER_ID } from '../lib/user';
import {
  colors,
  radius,
  spacing,
  type as typeStyles,
} from '../theme/tokens';
import type { ID, Label, LabelType } from '../types';

interface Props {
  // Internal label_type name ('tag' | 'priority' | 'status' | future user types).
  // The screen looks the type up by name so navigation isn't tied to a seed UUID.
  typeName: string;
  onBack: () => void;
}

const T = colors.light;
const STATUS_BAR_HEIGHT =
  Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;

// Decision 0001 — the user never sees "label". The labels system is internal;
// each type appears as its own user-facing feature.
const USER_FACING_TITLES: Record<string, string> = {
  tag: 'Tags',
  priority: 'Priority',
  status: 'Status',
};

// Default palette for new labels, drawn from src/theme/tokens.ts so the chips
// match the rest of the app. Order intentionally puts neutrals last.
const SWATCHES = [
  '#2a8c87', // teal
  '#4a5cc7', // indigo
  '#b8731a', // amber
  '#8a4a8e', // plum
  '#6b8a3a', // olive
  '#b84a3e', // danger
  '#5a6b7d', // slate
  '#3a4a5c', // fgMuted (neutral dark)
] as const;

export function ManageLabels({ typeName, onBack }: Props) {
  const [labelType, setLabelType] = useState<LabelType | null>(null);
  const [labels, setLabels] = useState<Label[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [editor, setEditor] = useState<EditorState>({ kind: 'closed' });

  useEffect(() => {
    let cancelled = false;
    setError(null);
    (async () => {
      try {
        const lt = await getLabelTypeByName(DEFAULT_USER_ID, typeName);
        if (cancelled) return;
        if (!lt) {
          setError(`No "${typeName}" type found. Run migrations.`);
          return;
        }
        const ls = await listLabelsByType(lt.id);
        if (cancelled) return;
        setLabelType(lt);
        setLabels(ls);
      } catch (err: unknown) {
        if (!cancelled) setError(err instanceof Error ? err.message : String(err));
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [typeName, reloadKey]);

  const refresh = useCallback(() => setReloadKey((k) => k + 1), []);

  const userTitle = USER_FACING_TITLES[typeName] ?? capitalize(typeName);

  const ruleHint = useMemo(() => {
    if (!labelType) return '';
    return labelType.allows_multiple
      ? 'Items can have any number of these.'
      : 'Items can have one of these at a time.';
  }, [labelType]);

  function openCreate() {
    setEditor({ kind: 'create', name: '', color: SWATCHES[0] });
  }
  function openEdit(label: Label) {
    setEditor({
      kind: 'edit',
      id: label.id,
      name: label.name,
      color: label.color ?? SWATCHES[0],
    });
  }
  function closeEditor() {
    setEditor({ kind: 'closed' });
  }

  const commit = useCallback(async () => {
    if (editor.kind === 'closed') return;
    if (!labelType) return;
    const name = editor.name.trim();
    if (!name) return;
    try {
      if (editor.kind === 'create') {
        await createLabel({
          user_id: DEFAULT_USER_ID,
          label_type_id: labelType.id,
          name,
          color: editor.color,
        });
      } else {
        await updateLabel({ id: editor.id, name, color: editor.color });
      }
      closeEditor();
      refresh();
    } catch (err: unknown) {
      Alert.alert('Save failed', err instanceof Error ? err.message : String(err));
    }
  }, [editor, labelType, refresh]);

  const askDelete = useCallback(
    (label: Label) => {
      Alert.alert(
        `Delete "${label.name}"?`,
        'Removes it from any items it was assigned to. Other values stay.',
        [
          { text: 'Cancel', style: 'cancel' },
          {
            text: 'Delete',
            style: 'destructive',
            onPress: async () => {
              try {
                await deleteLabel(label.id);
                closeEditor();
                refresh();
              } catch (err: unknown) {
                Alert.alert(
                  'Delete failed',
                  err instanceof Error ? err.message : String(err)
                );
              }
            },
          },
        ]
      );
    },
    [refresh]
  );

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
        <Text style={[typeStyles.h2, { color: T.fg, flex: 1 }]}>{userTitle}</Text>
      </View>

      {error && (
        <View style={styles.errorBox}>
          <Text style={[typeStyles.body, { color: T.danger }]}>{error}</Text>
        </View>
      )}

      {!labels && !error && (
        <View style={styles.center}>
          <ActivityIndicator />
        </View>
      )}

      {labels && (
        <ScrollView style={{ flex: 1 }}>
          <Text style={[typeStyles.caption, styles.ruleHint, { color: T.fgSubtle }]}>
            {ruleHint}
          </Text>

          {labels.length === 0 ? (
            <View style={styles.empty}>
              <Text style={[typeStyles.body, { color: T.fgSubtle }]}>
                No values yet.
              </Text>
              <Text style={[typeStyles.caption, { color: T.fgFaint, marginTop: 4 }]}>
                Tap the “+ Add” row to create one.
              </Text>
            </View>
          ) : (
            <View style={styles.groupBox}>
              {labels.map((l) => (
                <Pressable
                  key={l.id}
                  onPress={() => openEdit(l)}
                  style={({ pressed }) => [
                    styles.row,
                    pressed && { backgroundColor: T.surface2 },
                  ]}
                >
                  <View
                    style={[
                      styles.dot,
                      { backgroundColor: l.color ?? T.fgFaint },
                    ]}
                  />
                  <Text style={[typeStyles.body, styles.rowName, { color: T.fg }]}>
                    {l.name}
                  </Text>
                  <Text style={[styles.chevron, { color: T.fgFaint }]}>›</Text>
                </Pressable>
              ))}
            </View>
          )}

          <Pressable
            onPress={openCreate}
            style={({ pressed }) => [
              styles.addRow,
              pressed && { backgroundColor: T.surface2 },
            ]}
          >
            <Text style={[typeStyles.body, { color: T.teal, fontWeight: '600' }]}>
              + Add
            </Text>
          </Pressable>
        </ScrollView>
      )}

      <Editor
        state={editor}
        canDelete={editor.kind === 'edit'}
        onChange={setEditor}
        onCancel={closeEditor}
        onCommit={commit}
        onDelete={() => {
          if (editor.kind === 'edit') {
            const lbl = labels?.find((l) => l.id === editor.id);
            if (lbl) askDelete(lbl);
          }
        }}
      />
    </View>
  );
}

type EditorState =
  | { kind: 'closed' }
  | { kind: 'create'; name: string; color: string }
  | { kind: 'edit'; id: ID; name: string; color: string };

interface EditorProps {
  state: EditorState;
  canDelete: boolean;
  onChange: (next: EditorState) => void;
  onCancel: () => void;
  onCommit: () => void;
  onDelete: () => void;
}

function Editor({ state, canDelete, onChange, onCancel, onCommit, onDelete }: EditorProps) {
  const visible = state.kind !== 'closed';
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onCancel}
      statusBarTranslucent
    >
      <Pressable style={styles.editorBackdrop} onPress={onCancel}>
        <Pressable style={styles.editorCard} onPress={(e) => e.stopPropagation()}>
          <Text style={[typeStyles.h2, { color: T.fg }]}>
            {state.kind === 'create' ? 'New value' : 'Edit value'}
          </Text>

          <Text style={[typeStyles.micro, styles.editorLabel, { color: T.fgSubtle }]}>
            NAME
          </Text>
          <TextInput
            value={state.kind === 'closed' ? '' : state.name}
            onChangeText={(name) => {
              if (state.kind !== 'closed') onChange({ ...state, name });
            }}
            placeholder="e.g. Health"
            placeholderTextColor={T.fgFaint}
            style={[
              typeStyles.body,
              styles.editorInput,
              { color: T.fg, borderColor: T.border },
            ]}
            autoFocus
          />

          <Text style={[typeStyles.micro, styles.editorLabel, { color: T.fgSubtle }]}>
            COLOR
          </Text>
          <View style={styles.swatchRow}>
            {SWATCHES.map((c) => {
              const active = state.kind !== 'closed' && state.color === c;
              return (
                <Pressable
                  key={c}
                  onPress={() => {
                    if (state.kind !== 'closed') onChange({ ...state, color: c });
                  }}
                  style={[
                    styles.swatch,
                    { backgroundColor: c },
                    active && { borderColor: T.fg },
                  ]}
                  accessibilityLabel={c}
                />
              );
            })}
          </View>

          <View style={styles.editorActions}>
            {canDelete && (
              <Pressable
                onPress={onDelete}
                style={({ pressed }) => [
                  styles.editorBtn,
                  pressed && { opacity: 0.85 },
                ]}
              >
                <Text style={[typeStyles.body, { color: T.danger }]}>Delete</Text>
              </Pressable>
            )}
            <View style={{ flex: 1 }} />
            <Pressable
              onPress={onCancel}
              style={({ pressed }) => [
                styles.editorBtn,
                pressed && { opacity: 0.85 },
              ]}
            >
              <Text style={[typeStyles.body, { color: T.fgMuted }]}>Cancel</Text>
            </Pressable>
            <Pressable
              onPress={onCommit}
              style={({ pressed }) => [
                styles.editorBtn,
                pressed && { opacity: 0.85 },
              ]}
            >
              <Text style={[typeStyles.body, { color: T.teal, fontWeight: '600' }]}>
                Save
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function capitalize(s: string): string {
  return s.length === 0 ? s : s[0].toUpperCase() + s.slice(1);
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
  ruleHint: {
    paddingHorizontal: spacing[5],
    paddingTop: spacing[4],
    paddingBottom: spacing[2],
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
    paddingVertical: spacing[6],
    alignItems: 'center',
  },
  groupBox: {
    backgroundColor: T.surface,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: T.border,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: T.divider,
  },
  dot: {
    width: 14,
    height: 14,
    borderRadius: 7,
  },
  rowName: {
    flex: 1,
  },
  chevron: {
    fontSize: 18,
  },
  addRow: {
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[4],
    backgroundColor: T.surface,
    borderBottomWidth: 1,
    borderBottomColor: T.border,
  },
  editorBackdrop: {
    flex: 1,
    backgroundColor: T.overlay,
    alignItems: 'center',
    justifyContent: 'center',
    padding: spacing[5],
  },
  editorCard: {
    width: '100%',
    maxWidth: 420,
    backgroundColor: T.surface,
    borderRadius: radius.md,
    padding: spacing[5],
  },
  editorLabel: {
    marginTop: spacing[4],
    marginBottom: spacing[2],
  },
  editorInput: {
    borderWidth: 1,
    borderRadius: radius.md,
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[3],
    backgroundColor: T.surface,
  },
  swatchRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
  },
  swatch: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 2,
    borderColor: 'transparent',
  },
  editorActions: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing[5],
    gap: spacing[2],
  },
  editorBtn: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
  },
});
