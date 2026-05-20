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
import {
  colors,
  radius,
  spacing,
  type as typeStyles,
} from '../theme/tokens';

interface Props {
  onBack: () => void;
  onOpenManageTags: () => void;
  // typeName matches label_types.name ('tag' | 'priority' | 'status').
  onOpenManageLabels: (typeName: string) => void;
  onOpenWidgetStub: () => void;
  onOpenActivityLog: () => void;
}

const T = colors.light;
const STATUS_BAR_HEIGHT =
  Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;

interface Row {
  id: string;
  name: string;
  hint?: string;
  glyph: string;
  onPress?: () => void; // absent = stub
}

interface Group {
  label: string;
  items: Row[];
}

// Per docs/design/ Direction C — fullscreen page with grouped sections.
// Most rows are stubs for now (Appearance, Notifications, etc.). Manage NFC
// tags is the only real route in S4.5; more wire up as their features land.
export function GlobalSettings({
  onBack,
  onOpenManageTags,
  onOpenManageLabels,
  onOpenWidgetStub,
  onOpenActivityLog,
}: Props) {
  const groups: Group[] = [
    {
      label: 'App',
      items: [
        { id: 'theme', name: 'Appearance', hint: 'Light · density · fonts', glyph: '◐' },
        { id: 'notif', name: 'Notifications', hint: 'Quiet hours, channels', glyph: '◷' },
        { id: 'modules', name: 'Modules', hint: 'Enable / disable', glyph: '▤' },
      ],
    },
    {
      label: 'Data',
      items: [
        {
          id: 'nfc',
          name: 'Manage NFC tags',
          hint: 'Registered tag bindings',
          glyph: '◉',
          onPress: onOpenManageTags,
        },
        // Decision 0001 — three user-visible features ("Tags", "Priority",
        // "Status") sharing one code-side labels system. Never the word "label"
        // here.
        {
          id: 'tags',
          name: 'Tags',
          hint: 'Vocabulary you assign to items',
          glyph: '#',
          onPress: () => onOpenManageLabels('tag'),
        },
        {
          id: 'priority',
          name: 'Priority',
          hint: 'Low / Medium / High',
          glyph: '!',
          onPress: () => onOpenManageLabels('priority'),
        },
        {
          id: 'status',
          name: 'Status',
          hint: 'Open / Done',
          glyph: '◷',
          onPress: () => onOpenManageLabels('status'),
        },
        { id: 'export', name: 'Import / export', hint: 'JSON snapshot', glyph: '↗' },
      ],
    },
    {
      label: 'Dev',
      items: [
        {
          id: 'practice-widget',
          name: 'Practice widget',
          hint: 'Tap-stub for the upcoming home-screen widget',
          glyph: '▤',
          onPress: onOpenWidgetStub,
        },
        {
          id: 'activity-log',
          name: 'Activity log',
          hint: 'Recent action_logs rows (debug)',
          glyph: '≣',
          onPress: onOpenActivityLog,
        },
      ],
    },
    {
      label: 'About',
      items: [
        { id: 'help', name: 'Help', glyph: '?' },
        { id: 'about', name: 'About TilesApp', hint: 'v0.1 · local', glyph: '◇' },
      ],
    },
  ];

  function handleRow(row: Row) {
    if (row.onPress) row.onPress();
    else Alert.alert(row.name, 'Coming in a later session.');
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
        <Text style={[typeStyles.h2, { color: T.fg, flex: 1 }]}>Global settings</Text>
      </View>

      <ScrollView style={{ flex: 1 }}>
        {groups.map((g) => (
          <View key={g.label}>
            <Text style={[typeStyles.micro, styles.sectionLabel, { color: T.fgFaint }]}>
              {g.label.toUpperCase()}
            </Text>
            <View style={styles.groupBox}>
              {g.items.map((it) => (
                <Pressable
                  key={it.id}
                  onPress={() => handleRow(it)}
                  style={({ pressed }) => [
                    styles.row,
                    pressed && { backgroundColor: T.surface2 },
                  ]}
                >
                  <View style={styles.glyphBox}>
                    <Text style={[styles.glyph, { color: T.fgSubtle }]}>{it.glyph}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={[typeStyles.body, { color: T.fg }]}>{it.name}</Text>
                    {it.hint && (
                      <Text style={[typeStyles.caption, { color: T.fgSubtle }]}>
                        {it.hint}
                      </Text>
                    )}
                  </View>
                  <Text style={[styles.chevron, { color: T.fgFaint }]}>›</Text>
                </Pressable>
              ))}
            </View>
          </View>
        ))}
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
  sectionLabel: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[5],
    paddingBottom: spacing[2],
    letterSpacing: 0.6,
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
  glyphBox: {
    width: 24,
    height: 24,
    borderRadius: radius.sm,
    backgroundColor: T.surface2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glyph: {
    fontSize: 13,
  },
  chevron: {
    fontSize: 18,
  },
});
