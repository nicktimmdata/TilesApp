// Landing widget tile — header + body slot.
// Source: docs/design/project/landing-modulerail.jsx#WidgetTile (lines 21-87).
// Header: hue stripe + glyph + name + count + "See all" / "Open" / "Triage" link.
// Edit-mode (drag handle + ✕) deferred to S10+ per running.md "Won't-do this sprint".

import { type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import {
  colors,
  fontFamily,
  radius,
  spacing,
  type as typeStyles,
  type ColorKey,
} from '../../theme/tokens';

interface Props {
  hue: ColorKey;
  glyph: string;
  name: string;
  count?: number | null;
  seeLabel?: string;
  onHeaderTap?: () => void;
  padBody?: boolean;
  children: ReactNode;
}

export function WidgetTile({
  hue,
  glyph,
  name,
  count,
  seeLabel,
  onHeaderTap,
  padBody = true,
  children,
}: Props) {
  const T = colors.light;
  const hueHex = T[hue];

  return (
    <View
      style={[
        styles.tile,
        { backgroundColor: T.surface, borderColor: T.border },
      ]}
    >
      <Pressable
        onPress={onHeaderTap}
        disabled={!onHeaderTap}
        style={({ pressed }) => [
          styles.header,
          { borderBottomColor: T.divider, opacity: pressed && onHeaderTap ? 0.7 : 1 },
        ]}
      >
        <View style={[styles.stripe, { backgroundColor: hueHex }]} />
        <Text style={[styles.glyph, { color: hueHex }]}>{glyph}</Text>
        <Text style={[typeStyles.body, styles.name, { color: T.fg }]}>{name}</Text>
        {count != null && (
          <Text
            style={[
              styles.count,
              { color: T.fgFaint, fontFamily: fontFamily.mono },
            ]}
          >
            {count}
          </Text>
        )}
        <View style={styles.spacer} />
        {seeLabel && (
          <View style={styles.seeRow}>
            <Text style={[typeStyles.caption, { color: T.fgSubtle }]}>
              {seeLabel}
            </Text>
            <Text style={[styles.chevron, { color: T.fgFaint }]}>›</Text>
          </View>
        )}
      </Pressable>
      <View style={[styles.body, padBody && styles.bodyPad]}>{children}</View>
    </View>
  );
}

const styles = StyleSheet.create({
  tile: {
    borderWidth: 1,
    borderRadius: radius.md,
    marginBottom: 10,
    overflow: 'hidden',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
    paddingHorizontal: 14,
    paddingTop: 11,
    paddingBottom: 9,
    borderBottomWidth: 1,
  },
  stripe: {
    width: 3,
    height: 14,
    borderRadius: 2,
  },
  glyph: {
    fontSize: 14,
    lineHeight: 14,
  },
  name: {
    fontSize: 13.5,
    fontWeight: '600',
  },
  count: {
    fontSize: 11,
  },
  spacer: { flex: 1 },
  seeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
  },
  chevron: { fontSize: 12 },
  body: {},
  bodyPad: {
    paddingVertical: 4,
  },
});
