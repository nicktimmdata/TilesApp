import { useState } from 'react';
import {
  Modal,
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
  shadow,
  spacing,
  type as typeStyles,
} from '../../theme/tokens';
import {
  MODULES,
  VIEWS,
  moduleForView,
  type ModuleId,
  type ViewId,
} from '../../lib/nav';

interface Props {
  visible: boolean;
  activeViewId: ViewId;
  onClose: () => void;
  onPickView: (id: ViewId) => void;
  onOpenGlobalSettings: () => void;
  // App-level scan funnel. Optional — when set, renders the __DEV__ DEV
  // section near the bottom with one row per fake UID. Delete the section
  // (and DEV_FAKE_UIDS) once live NFC scans are trusted.
  onSimScan?: (uid: string) => void;
}

const T = colors.light;
const STATUS_BAR_HEIGHT =
  Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;

// Stub UIDs for the __DEV__ "Simulate scan" entries. Mirrors what
// react-native-nfc-manager will hand us at runtime — a UID string.
// FAKE-UID-01..03 should be registered to real items; FAKE-UID-UNBOUND
// exercises the unbound-tag alert path.
const DEV_FAKE_UIDS = [
  'FAKE-UID-01',
  'FAKE-UID-02',
  'FAKE-UID-03',
  'FAKE-UID-UNBOUND',
] as const;

// Left-edge drawer per docs/design/ Direction C. Module-led: each row is a
// module that expands to show its views. The active view's module starts
// expanded; everything else collapsed.
export function Drawer({
  visible,
  activeViewId,
  onClose,
  onPickView,
  onOpenGlobalSettings,
  onSimScan,
}: Props) {
  const initialOpenId = moduleForView(activeViewId)?.id ?? MODULES[0].id;
  const [expanded, setExpanded] = useState<Set<ModuleId>>(
    new Set([initialOpenId])
  );

  const toggle = (id: ModuleId) => {
    setExpanded((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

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
          style={styles.panel}
          onPress={(e) => e.stopPropagation()}
        >
          {/* Brand row + global settings entry */}
          <View style={styles.brandRow}>
            <View style={{ flex: 1 }}>
              <Text style={[typeStyles.title, { color: T.fg, fontSize: 20 }]}>
                TilesApp
              </Text>
              <Text style={[typeStyles.caption, { color: T.fgSubtle }]}>
                local · v0.1
              </Text>
            </View>
            <Pressable
              onPress={() => {
                onClose();
                onOpenGlobalSettings();
              }}
              accessibilityLabel="Open global settings"
              style={({ pressed }) => [
                styles.gearButton,
                pressed && { backgroundColor: T.surface2 },
              ]}
            >
              <Text style={[styles.gearGlyph, { color: T.fgSubtle }]}>⚙</Text>
            </Pressable>
          </View>

          {/* Modules */}
          <ScrollView style={{ flex: 1 }}>
            <Text style={[typeStyles.micro, styles.sectionLabel, { color: T.fgFaint }]}>
              MODULES
            </Text>
            {MODULES.map((m) => {
              const isOpen = expanded.has(m.id);
              const containsActive = m.views.includes(activeViewId);
              const moduleHue = T[m.hue];
              return (
                <View key={m.id}>
                  <Pressable
                    onPress={() => toggle(m.id)}
                    style={({ pressed }) => [
                      styles.moduleRow,
                      (pressed || (containsActive && !isOpen)) && {
                        backgroundColor: T.surface2,
                      },
                    ]}
                  >
                    <View
                      style={[
                        styles.moduleGlyphBox,
                        { backgroundColor: moduleHue + '22' },
                      ]}
                    >
                      <Text style={[styles.moduleGlyph, { color: moduleHue }]}>
                        {m.glyph}
                      </Text>
                    </View>
                    <Text style={[typeStyles.body, styles.moduleName, { color: T.fg }]}>
                      {m.name}
                    </Text>
                    <Text
                      style={[
                        styles.chevron,
                        {
                          color: T.fgFaint,
                          transform: [{ rotate: isOpen ? '90deg' : '0deg' }],
                        },
                      ]}
                    >
                      ›
                    </Text>
                  </Pressable>
                  {isOpen &&
                    m.views.map((vid) => {
                      const v = VIEWS[vid];
                      const isActive = vid === activeViewId;
                      const hue = T[v.hue];
                      return (
                        <Pressable
                          key={vid}
                          onPress={() => {
                            onClose();
                            onPickView(vid);
                          }}
                          style={({ pressed }) => [
                            styles.viewRow,
                            (pressed || isActive) && {
                              backgroundColor: T.surface2,
                            },
                          ]}
                        >
                          <Text style={[styles.viewGlyph, { color: hue }]}>
                            {v.glyph}
                          </Text>
                          <Text
                            style={[
                              typeStyles.body,
                              {
                                color: T.fg,
                                flex: 1,
                                fontSize: 13.5,
                                fontWeight: isActive ? '600' : '500',
                              },
                            ]}
                          >
                            {v.name}
                          </Text>
                          {v.hint && (
                            <Text
                              style={[typeStyles.caption, { color: T.fgFaint }]}
                            >
                              {v.hint}
                            </Text>
                          )}
                        </Pressable>
                      );
                    })}
                </View>
              );
            })}

            {/* __DEV__-only NFC simulator. Renders one row per stub UID so we
                bypass Alert.alert's 3-button cap on Android. Each row funnels
                through the App-level runScan, same as live NFC will. Delete
                this whole block (and DEV_FAKE_UIDS) once live scans are
                trusted. */}
            {__DEV__ && onSimScan && (
              <View>
                <Text
                  style={[
                    typeStyles.micro,
                    styles.sectionLabel,
                    { color: T.fgFaint },
                  ]}
                >
                  DEV — SIMULATE SCAN
                </Text>
                {DEV_FAKE_UIDS.map((uid) => (
                  <Pressable
                    key={uid}
                    onPress={() => {
                      onClose();
                      onSimScan(uid);
                    }}
                    style={({ pressed }) => [
                      styles.viewRow,
                      pressed && { backgroundColor: T.surface2 },
                    ]}
                  >
                    <Text style={[styles.viewGlyph, { color: T.fgFaint }]}>
                      ◉
                    </Text>
                    <Text
                      style={[
                        typeStyles.mono,
                        { color: T.fgMuted, flex: 1, fontSize: 12 },
                      ]}
                    >
                      {uid}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )}
          </ScrollView>

          {/* Footer */}
          <View style={styles.footer}>
            <Text style={[typeStyles.body, { color: T.fgSubtle, flex: 1 }]}>
              ＋ Browse modules
            </Text>
            <Text style={[typeStyles.body, { color: T.fgFaint }]}>›</Text>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: T.overlay,
  },
  panel: {
    width: 320,
    height: '100%',
    backgroundColor: T.surface,
    // statusBarTranslucent makes the modal cover the status bar; pad it back
    // so the brand row isn't hidden behind it. Bottom padding gives the
    // footer breathing room above the gesture/nav bar.
    paddingTop: STATUS_BAR_HEIGHT,
    paddingBottom: spacing[4],
    ...shadow.lg,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing[2],
    paddingHorizontal: spacing[4],
    paddingTop: spacing[5],
    paddingBottom: spacing[3],
    borderBottomWidth: 1,
    borderBottomColor: T.border,
  },
  gearButton: {
    width: 36,
    height: 36,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  gearGlyph: {
    fontSize: 18,
  },
  sectionLabel: {
    paddingHorizontal: spacing[4],
    paddingTop: spacing[4],
    paddingBottom: spacing[1],
    letterSpacing: 0.6,
  },
  moduleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[3],
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
  },
  moduleGlyphBox: {
    width: 22,
    height: 22,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  moduleGlyph: {
    fontSize: 13,
  },
  moduleName: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
  },
  chevron: {
    fontSize: 14,
  },
  viewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    paddingLeft: 50,
    paddingRight: spacing[4],
    paddingVertical: spacing[2],
  },
  viewGlyph: {
    width: 14,
    textAlign: 'center',
    fontSize: 12,
  },
  footer: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    borderTopWidth: 1,
    borderTopColor: T.border,
  },
});
