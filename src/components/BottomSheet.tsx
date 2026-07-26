// Bottom sheet primitive — backdrop dim + tap-to-dismiss + hardware-back dismiss.
// Port of design's `BottomSheet` from docs/design/project/menu-surfaces.jsx,
// generalized so callers (PickerSheet, future menus) compose their own header,
// grabber, and body.
//
// Uses RN's Modal for the dim layer + Android back-button hook. Callers control
// padding inside `children`; this component owns only the chrome.

import { type ReactNode } from 'react';
import {
  KeyboardAvoidingView,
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
        {/* Lift the sheet above the keyboard when it holds a text input
            (GoalEditorSheet, FieldDetailSheet, LogDetailSheet edit, PickerSheet).
            Inside a Modal the window doesn't resize, so `padding` drives off
            Keyboard events on both platforms. */}
        <KeyboardAvoidingView
          style={styles.kav}
          behavior="padding"
        >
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
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  backdrop: {
    ...StyleSheet.absoluteFillObject,
  },
  kav: {
    flex: 1,
    justifyContent: 'flex-end',
  },
  sheet: {
    borderTopWidth: 1,
  },
});
