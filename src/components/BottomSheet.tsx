// Bottom sheet primitive — backdrop dim + tap-to-dismiss + hardware-back dismiss.
// Port of design's `BottomSheet` from docs/design/project/menu-surfaces.jsx,
// generalized so callers (PickerSheet, future menus) compose their own header,
// grabber, and body.
//
// Uses RN's Modal for the dim layer + Android back-button hook. Callers control
// padding inside `children`; this component owns only the chrome.

import { type ReactNode } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  View,
  useColorScheme,
} from 'react-native';
import { colors, radius, shadow } from '../theme/tokens';

interface Props {
  visible: boolean;
  onClose: () => void;
  children: ReactNode;
  cornerRadius?: number;
}

export function BottomSheet({
  visible,
  onClose,
  children,
  cornerRadius = radius.xl,
}: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <View style={styles.root}>
        <Pressable
          style={[styles.backdrop, { backgroundColor: T.overlay }]}
          onPress={onClose}
          accessibilityRole="button"
          accessibilityLabel="Dismiss"
        />
        <View
          style={[
            styles.sheet,
            shadow.lg,
            {
              backgroundColor: T.surface,
              borderTopLeftRadius: cornerRadius,
              borderTopRightRadius: cornerRadius,
              borderColor: T.border,
            },
          ]}
        >
          {children}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  sheet: {
    borderTopWidth: 1,
  },
});
