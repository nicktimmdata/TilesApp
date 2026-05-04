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

interface ActionConfig {
  label: string;
  onPress: () => void;
}

interface SharedProps {
  title: string;
  // Right-side header text button (e.g. "Edit"). Renders left of ⋯ when
  // both are present. Used to surface a primary action one tap from
  // Layer-1 instead of two via the context menu.
  action?: ActionConfig;
  contextMenu?: ContextMenuConfig;
  fab?: FabConfig;
  children: ReactNode;
}

// `view` mode: drawer-led top-level surface (Dashboard, future module homes).
// `stacked` mode: focused screen pushed onto the route stack (ListDetail,
// ItemDetail). Same chrome (FAB + ⋯ + title), but the leading icon is back
// instead of drawer hamburger and the drawer doesn't render at all.
type ViewModeProps = SharedProps & {
  mode?: 'view';
  activeViewId: ViewId;
  onPickView: (id: ViewId) => void;
  onOpenGlobalSettings: () => void;
  onSimScan?: (uid: string) => void;
};

type StackedModeProps = SharedProps & {
  mode: 'stacked';
  onBack: () => void;
};

type Props = ViewModeProps | StackedModeProps;

const T = colors.light;
const STATUS_BAR_HEIGHT =
  Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;

export function NavShell(props: Props) {
  const { title, action, contextMenu, fab, children } = props;
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [contextOpen, setContextOpen] = useState(false);

  const isStacked = props.mode === 'stacked';

  return (
    <View style={styles.screen}>
      <View style={styles.header}>
        {isStacked ? (
          <HeaderIcon glyph="‹" onPress={props.onBack} />
        ) : (
          <HeaderIcon glyph="☰" onPress={() => setDrawerOpen(true)} />
        )}
        <Text
          style={[typeStyles.h2, styles.title, { color: T.fg }]}
          numberOfLines={1}
        >
          {title}
        </Text>
        {action && (
          <Pressable
            onPress={action.onPress}
            accessibilityRole="button"
            hitSlop={6}
            style={({ pressed }) => [
              styles.actionButton,
              pressed && { backgroundColor: T.surface2 },
            ]}
          >
            <Text style={[typeStyles.body, { color: T.teal, fontWeight: '600' }]}>
              {action.label}
            </Text>
          </Pressable>
        )}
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

      {!isStacked && (
        <Drawer
          visible={drawerOpen}
          activeViewId={props.activeViewId}
          onClose={() => setDrawerOpen(false)}
          onPickView={props.onPickView}
          onOpenGlobalSettings={props.onOpenGlobalSettings}
          onSimScan={props.onSimScan}
        />
      )}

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
  actionButton: {
    paddingHorizontal: spacing[3],
    paddingVertical: spacing[2],
    borderRadius: 18,
  },
  body: {
    flex: 1,
  },
});
