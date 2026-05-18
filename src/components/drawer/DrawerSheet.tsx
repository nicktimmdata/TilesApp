// Drawer sheet — left slide-in panel.
// Source: docs/design/project/drawer-variants.jsx (DrawerRefined chrome).
// Dismiss surfaces per docs/sessions/M1-S6.12-prep.md §5:
//   - tap-outside backdrop
//   - hardware-back (Android onRequestClose)
//   - edge-swipe-left while open
// Co-mount: picker auto-dismiss handled by parent (App.tsx) — DrawerSheet
// just exposes visible/onClose. Animated.View slides translateX from
// -drawerW → 0; PanResponder handles drag-to-close (>60px = dismiss).

import { useEffect, useRef, type ReactNode } from 'react';
import {
  Animated,
  Modal,
  PanResponder,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  View,
  useWindowDimensions,
} from 'react-native';
import { colors, shadow } from '../../theme/tokens';

interface Props {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
}

const MAX_WIDTH = 300;
const SWIPE_CLOSE_DISTANCE = 60;
const STATUS_BAR_HEIGHT =
  Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;

export function DrawerSheet({ visible, onClose, children }: Props) {
  const T = colors.light;
  const { width: screenW } = useWindowDimensions();
  const drawerW = Math.min(MAX_WIDTH, screenW - 60);
  const tx = useRef(new Animated.Value(-drawerW)).current;

  useEffect(() => {
    Animated.timing(tx, {
      toValue: visible ? 0 : -drawerW,
      duration: 220,
      useNativeDriver: true,
    }).start();
  }, [visible, drawerW, tx]);

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => false,
      onMoveShouldSetPanResponder: (_, g) =>
        Math.abs(g.dx) > 4 && Math.abs(g.dx) > Math.abs(g.dy),
      onPanResponderMove: (_, g) => {
        if (g.dx < 0) tx.setValue(Math.max(-drawerW, g.dx));
      },
      onPanResponderRelease: (_, g) => {
        if (g.dx < -SWIPE_CLOSE_DISTANCE) {
          Animated.timing(tx, {
            toValue: -drawerW,
            duration: 180,
            useNativeDriver: true,
          }).start(() => onClose());
        } else {
          Animated.timing(tx, {
            toValue: 0,
            duration: 180,
            useNativeDriver: true,
          }).start();
        }
      },
    }),
  ).current;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="none"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.root}>
        <Pressable
          style={[styles.backdrop, { backgroundColor: T.overlay }]}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Dismiss drawer"
        />
        <Animated.View
          {...pan.panHandlers}
          style={[
            styles.sheet,
            shadow.lg,
            {
              width: drawerW,
              backgroundColor: T.surface,
              borderRightColor: T.border,
              paddingTop: STATUS_BAR_HEIGHT,
              transform: [{ translateX: tx }],
            },
          ]}
        >
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  backdrop: { ...StyleSheet.absoluteFillObject },
  sheet: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    borderRightWidth: 1,
  },
});
