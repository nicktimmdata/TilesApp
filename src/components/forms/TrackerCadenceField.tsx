// Native tracker-cadence row — replaces CommaListRow for Habit + Tracker
// per dec-0026. Hue passed by caller (Habit=teal, Tracker=olive).

import { Pressable, StyleSheet, Text, View, useColorScheme } from 'react-native';
import { colors, radius, spacing } from '../../theme/tokens';
import { TextRow } from './TextRow';

interface Props {
  value: string[];
  onChange: (next: string[]) => void;
  hue: 'teal' | 'olive';
}

export function TrackerCadenceField({ value, onChange, hue }: Props) {
  const scheme = useColorScheme();
  const T = scheme === 'dark' ? colors.dark : colors.light;

  function update(i: number, text: string) {
    onChange(value.map((v, idx) => (idx === i ? text : v)));
  }
  function add() {
    onChange([...value, '']);
  }
  function remove(i: number) {
    onChange(value.filter((_, idx) => idx !== i));
  }

  return (
    <View>
      {value.map((v, i) => (
        <View key={i} style={styles.row}>
          <View style={styles.cell}>
            <TextRow
              value={v}
              onChangeText={(t) => update(i, t)}
              placeholder="e.g. daily"
            />
          </View>
          <Pressable onPress={() => remove(i)} hitSlop={8}>
            <Text style={[styles.remove, { color: T.fgFaint }]}>✕</Text>
          </Pressable>
        </View>
      ))}
      <Pressable
        onPress={add}
        style={[styles.addBtn, { borderColor: T.borderStrong }]}
      >
        <Text style={[styles.addText, { color: T[hue] }]}>+ Add cadence</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 6,
  },
  cell: {
    flex: 1,
  },
  remove: {
    fontSize: 16,
  },
  addBtn: {
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderRadius: radius.md,
    borderStyle: 'dashed',
    alignItems: 'center',
    marginTop: spacing[1],
  },
  addText: {
    fontWeight: '600',
  },
});
