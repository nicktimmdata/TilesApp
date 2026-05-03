import { type ReactNode, useState } from 'react';
import {
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import {
  colors,
  spacing,
  type as typeStyles,
} from '../../theme/tokens';
import type { ViewId } from '../../lib/nav';
import {
  ContextMenu,
  type ContextMenuConfig,
} from './ContextMenu';
import { Drawer } from './Drawer';
import { Fab } from './Fab';

interface FabConfig {
  label: string;
  glyph?: string;
  onPress: () => void;
}

interface Props {
  title: string;
  activeViewId: ViewId;
  contextMenu?: ContextMenuConfig;
  fab?: FabConfig;
  onPickView: (id: ViewId) => void;
  onOpenGlobalSettings: () => void;
  // App-level scan funnel — forwarded to the drawer's __DEV__ "Simulate
  // scan" entry. Optional so future home screens that don't want sim
  // exposure can omit it; the drawer renders the section only when set.
  onSimScan?: (uid: string) => void;
  children: ReactNode;
}

const T = colors.light;
const STATUS_BAR_HEIGHT =
  Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;

// Top-level chrome for any "home" screen (dashboard, future module homes).
// Owns the drawer and context-menu overlay state internally — those are
// transient. Fullscreen routes (settings, register, etc.) live as App states
// and are NOT wrapped by NavShell.
export function NavShell({
  title,
  activeViewId,
  contextMenu,
  fab,
  onPickView,
  onOpenGlobalSettings,
  onSimScan,
  children,
}: Props) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [contextOpen, setContextOpen] = useState(false);

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        <HeaderIcon glyph="☰" onPress={() => setDrawerOpen(true)} />
        <Text style={[typeStyles.h2, styles.title, { color: T.fg }]}>{title}</Text>
        {contextMenu && (
          <HeaderIcon
            glyph="⋯"
            active={contextOpen}
            onPress={() => setContextOpen(true)}
          />
        )}
      </View>

      <View style={styles.body}>{children}</View>

      {fab && <Fab label={fab.label} glyph={fab.glyph} onPress={fab.onPress} />}

      <Drawer
        visible={drawerOpen}
        activeViewId={activeViewId}
        onClose={() => setDrawerOpen(false)}
        onPickView={onPickView}
        onOpenGlobalSettings={onOpenGlobalSettings}
        onSimScan={onSimScan}
      />

      {contextMenu && (
        <ContextMenu
          visible={contextOpen}
          config={contextMenu}
          onClose={() => setContextOpen(false)}
        />
      )}
    </View>
  );
}

function HeaderIcon({
  glyph,
  active,
  onPress,
}: {
  glyph: string;
  active?: boolean;
  onPress: () => void;
}) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      hitSlop={6}
      style={({ pressed }) => [
        styles.iconButton,
        (pressed || active) && { backgroundColor: T.surface2 },
      ]}
    >
      <Text style={[styles.iconGlyph, { color: T.fgSubtle }]}>{glyph}</Text>
    </Pressable>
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
  title: {
    flex: 1,
    paddingLeft: spacing[2],
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconGlyph: {
    fontSize: 20,
  },
  body: {
    flex: 1,
  },
});
