import { StyleSheet, Text, View } from 'react-native';
import type { Item } from '../types';
import { behaviorHue, colors, spacing, type as typeStyles } from '../theme/tokens';
import { BehaviorChip } from './BehaviorChip';

interface Props {
  item: Item;
}

// Dense row: 4px hue bar | name + chips | meta line.
// First non-countable behavior drives the hue (matches design's itemHue rule).
export function ItemRow({ item }: Props) {
  const T = colors.light;
  const primaryBehavior =
    item.behaviors.find((b) => b !== 'countable') ?? item.behaviors[0];
  const hue = primaryBehavior ? T[behaviorHue[primaryBehavior]] : T.slate;

  const chips = item.behaviors.slice(0, 2);

  return (
    <View style={styles.row}>
      <View style={[styles.hueBar, { backgroundColor: hue }]} />
      <View style={styles.body}>
        <View style={styles.titleLine}>
          <Text style={[typeStyles.body, styles.name, { color: T.fg }]}>
            {item.name}
          </Text>
          {chips.map((b) => (
            <BehaviorChip key={b} behavior={b} />
          ))}
        </View>
        <Text style={[typeStyles.mono, { color: T.fgSubtle }]}>
          {fmtCreated(item.created_at)}
        </Text>
      </View>
    </View>
  );
}

function fmtCreated(iso: string): string {
  const created = new Date(iso).getTime();
  const ms = Date.now() - created;
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'stretch',
    paddingHorizontal: spacing[4],
    paddingVertical: spacing[3],
    gap: spacing[3],
    backgroundColor: colors.light.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.light.divider,
  },
  hueBar: {
    width: 4,
    borderRadius: 2,
  },
  body: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
  },
  name: {
    flexShrink: 1,
  },
});
