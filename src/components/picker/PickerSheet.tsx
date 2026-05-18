// Picker sheet body — composes inside `BottomSheet`. Port of PickerV2Sheet
// from docs/design/project/picker-v2.jsx with two design-locked deltas
// (M1-S6.11-prep Resolution status 2026-05-18):
//   - "all eight share the same underlying item · pick = preset" caption: REMOVED
//   - Footer "Register NFC tag →" link: ADDED (de-emphasized) in the slot the
//     caption sat in
//
// User types name first, the auto-pick heuristic highlights the matching card,
// tapping any card commits — typed name flows through to CreateItem as the
// item title pre-fill.

import { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
  useColorScheme,
} from 'react-native';
import { BottomSheet } from '../BottomSheet';
import {
  colors,
  fontFamily,
  radius,
  spacing,
  type as typeStyles,
} from '../../theme/tokens';
import { autoPickFor } from './autoPickFor';
import { PICKER_ENTRIES, pickerEntry, type EntryId } from './PickerEntries';
import { PickerCard } from './PickerCard';

interface Props {
  visible: boolean;
  onPick: (entryId: EntryId, typedName: string) => void;
  onRegisterTag: () => void;
  onClose: () => void;
}

export function PickerSheet({
  visible,
  onPick,
  onRegisterTag,
  onClose,
}: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;

  const [name, setName] = useState('');
  const autoPick = autoPickFor(name);

  function handleClose() {
    setName('');
    onClose();
  }

  function handlePick(id: EntryId) {
    const typed = name;
    setName('');
    onPick(id, typed);
  }

  function handleRegister() {
    setName('');
    onRegisterTag();
  }

  const autoHint = autoPick ? pickerEntry(autoPick) : null;

  return (
    <BottomSheet visible={visible} onClose={handleClose}>
      <View style={styles.body}>
        <View
          style={[styles.grabber, { backgroundColor: T.borderStrong }]}
        />

        <View style={styles.headerRow}>
          <View style={styles.headerIcon}>
            <Text style={[styles.plus, { color: T.fg }]}>+</Text>
          </View>
          <Pressable
            onPress={handleClose}
            accessibilityRole="button"
            accessibilityLabel="Close"
            hitSlop={8}
            style={styles.headerIcon}
          >
            <Text style={[styles.close, { color: T.fgSubtle }]}>×</Text>
          </Pressable>
        </View>

        <View style={styles.titleRow}>
          <Text style={[typeStyles.h2, { color: T.fg }]}>New…</Text>
          {autoHint && (
            <Text
              style={[
                styles.autoHint,
                { color: T[autoHint.hue] },
              ]}
            >
              → {autoHint.name.toLowerCase()}
            </Text>
          )}
        </View>

        <View
          style={[
            styles.nameField,
            {
              borderColor: name ? T.teal : T.borderStrong,
              backgroundColor: name ? T.surface : 'transparent',
            },
          ]}
        >
          <TextInput
            value={name}
            onChangeText={setName}
            placeholder="type a name first… auto-picks a type"
            placeholderTextColor={T.fgFaint}
            returnKeyType="next"
            style={[
              styles.nameInput,
              { color: T.fg },
            ]}
          />
        </View>

        <View style={styles.grid}>
          {PICKER_ENTRIES.map((entry) => (
            <View key={entry.id} style={styles.gridCell}>
              <PickerCard
                entry={entry}
                highlighted={autoPick === entry.id}
                dimmed={autoPick !== null && autoPick !== entry.id}
                onPress={() => handlePick(entry.id)}
              />
            </View>
          ))}
        </View>

        <Pressable
          onPress={handleRegister}
          accessibilityRole="button"
          hitSlop={6}
          style={styles.footer}
        >
          <Text style={[styles.footerLink, { color: T.fgFaint }]}>
            Register NFC tag →
          </Text>
        </Pressable>
      </View>
    </BottomSheet>
  );
}

const GRID_GAP = 8;

const styles = StyleSheet.create({
  body: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 16,
  },
  grabber: {
    width: 36,
    height: 4,
    borderRadius: 2,
    alignSelf: 'center',
    marginTop: 4,
    marginBottom: 10,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 2,
    paddingBottom: 4,
  },
  headerIcon: {
    width: 28,
    height: 28,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plus: {
    fontSize: 22,
    fontWeight: '300',
    lineHeight: 22,
    fontFamily: fontFamily.ui,
  },
  close: {
    fontSize: 18,
    fontWeight: '400',
    lineHeight: 18,
    fontFamily: fontFamily.ui,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 8,
    paddingHorizontal: 2,
    paddingBottom: 8,
  },
  autoHint: {
    ...typeStyles.caption,
    fontFamily: fontFamily.mono,
    fontSize: 11,
    fontWeight: '500',
    letterSpacing: 0.2,
  },
  nameField: {
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderRadius: radius.md,
    paddingHorizontal: 14,
    paddingVertical: 4,
    marginBottom: 14,
  },
  nameInput: {
    ...typeStyles.body,
    fontSize: 15,
    fontWeight: '500',
    paddingVertical: 8,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: GRID_GAP,
  },
  gridCell: {
    flexBasis: `48%`,
    flexGrow: 1,
  },
  footer: {
    marginTop: 14,
    paddingHorizontal: 6,
    paddingVertical: 6,
    alignItems: 'center',
  },
  footerLink: {
    ...typeStyles.caption,
    fontFamily: fontFamily.mono,
    fontSize: 11,
    fontWeight: '400',
    letterSpacing: 0.1,
  },
});
