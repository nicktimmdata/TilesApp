import {
  Modal,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { colors, radius, shadow, spacing, type as typeStyles } from '../../theme/tokens';

export interface ContextMenuItem {
  id: string;
  name: string;
  hint?: string;
  glyph?: string;
  onPress?: () => void;
}

export interface ContextMenuSection {
  label: string;
  items: ContextMenuItem[];
}

export interface ContextMenuConfig {
  title: string;
  sections: ContextMenuSection[];
}

interface Props {
  visible: boolean;
  config: ContextMenuConfig;
  onClose: () => void;
}

const T = colors.light;
const STATUS_BAR_HEIGHT =
  Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;

// Top-right popover. Tapping the backdrop closes; tapping an item runs its
// onPress and then closes the menu (standard action-menu behavior — pressing
// the action is a commit, not a "leave the menu open and pick another").
export function ContextMenu({ visible, config, onClose }: Props) {
  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable
          style={[styles.popover, { top: STATUS_BAR_HEIGHT + 56 }]}
          onPress={(e) => e.stopPropagation()}
        >
          <View style={styles.header}>
            <Text style={[typeStyles.micro, { color: T.fgFaint }]}>OPTIONS FOR</Text>
            <Text style={[typeStyles.body, { color: T.fg, fontWeight: '600' }]}>
              {config.title}
            </Text>
          </View>
          {config.sections.map((sec) => (
            <View key={sec.label}>
              <Text style={[typeStyles.micro, styles.sectionLabel, { color: T.fgFaint }]}>
                {sec.label.toUpperCase()}
              </Text>
              {sec.items.map((it) => (
                <Pressable
                  key={it.id}
                  onPress={() => {
                    it.onPress?.();
                    onClose();
                  }}
                  style={({ pressed }) => [
                    styles.row,
                    pressed && { backgroundColor: T.surface2 },
                  ]}
                >
                  <Text style={[styles.glyph, { color: T.fgSubtle }]}>
                    {it.glyph ?? '·'}
                  </Text>
                  <Text style={[typeStyles.body, { color: T.fg, flex: 1 }]}>
                    {it.name}
                  </Text>
                  {it.hint && (
                    <Text style={[typeStyles.mono, { color: T.fgFaint }]}>{it.hint}</Text>
                  )}
                </Pressable>
              ))}
            </View>
          ))}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
  },
  popover: {
    position: 'absolute',
    right: spacing[3],
    width: 280,
    backgroundColor: T.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: T.border,
    overflow: 'hidden',
    ...shadow.lg,
  },
  header: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[3],
    paddingBottom: spacing[2],
  },
  sectionLabel: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[3],
    paddingBottom: spacing[1],
    letterSpacing: 0.6,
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
  glyph: {
    width: 22,
    textAlign: 'center',
    fontSize: 14,
  },
});
