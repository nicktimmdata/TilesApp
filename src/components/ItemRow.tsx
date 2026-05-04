import { useEffect, useRef } from 'react';
import {
  Animated,
  type GestureResponderEvent,
  type LayoutChangeEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import type { Item, Label } from '../types';
import {
  behaviorMeta,
  colors,
  spacing,
  type as typeStyles,
} from '../theme/tokens';
import { LabelChip } from './LabelChip';

interface Props {
  item: Item;
  lastActionAt: string | null;
  priorityLabel?: Label | null;
  statusLabel?: Label | null;
  armed: boolean;
  onArm: () => void;
  onLog: () => void;
  onDetail: () => void;
  onLongPress: () => void;
}

// Dense row: 4px bar | name + chips | meta line.
// Bar color = assigned status's color, or light grey when no status.
// Behavior color was dropped from the bar in S8.1 (dogfood: distracting).
//
// Two-tap interaction (CLAUDE.md > Design > Interaction model):
//  tap-1 arms → tap-2 left half = full detail, right half = log.
//  Long-press (any state) → quick-action sheet (decision 0006).
export function ItemRow({
  item,
  lastActionAt,
  priorityLabel,
  statusLabel,
  armed,
  onArm,
  onLog,
  onDetail,
  onLongPress,
}: Props) {
  const T = colors.light;
  const widthRef = useRef(0);
  const flashAnim = useRef(new Animated.Value(0)).current;
  const prevLastActionAtRef = useRef<string | null>(lastActionAt);

  const barColor = statusLabel?.color ?? T.borderStrong;
  // Behavior label as plain text top-right (S8.1 dogfood: behavior color
  // was distracting; same mono font as the status meta below). First two
  // behaviors joined by ` · `; user vocabulary deferred to dogfooding.
  const behaviorText = item.behaviors
    .slice(0, 2)
    .map((b) => behaviorMeta[b].label)
    .join(' · ');
  // Behavior-keyed left-half label per decision 0006: lists open into their
  // member view; non-lists open into their detail screen.
  const leftLabel = item.behaviors.includes('list') ? 'items' : 'details';
  const meta = formatMeta(statusLabel, lastActionAt);

  // Soft-green success wash when a fresh log lands. Snap on, fade out over 1s.
  // The recency guard keeps the initial dashboard fetch (null → historical
  // timestamp) from firing it.
  useEffect(() => {
    const prev = prevLastActionAtRef.current;
    prevLastActionAtRef.current = lastActionAt;
    if (
      prev !== lastActionAt &&
      lastActionAt !== null &&
      Date.now() - new Date(lastActionAt).getTime() < 1500
    ) {
      flashAnim.setValue(1);
      Animated.timing(flashAnim, {
        toValue: 0,
        duration: 1000,
        useNativeDriver: true,
      }).start();
    }
  }, [lastActionAt, flashAnim]);

  function handleLayout(e: LayoutChangeEvent) {
    widthRef.current = e.nativeEvent.layout.width;
  }

  function handlePress(e: GestureResponderEvent) {
    if (!armed) {
      onArm();
      return;
    }
    const x = e.nativeEvent.locationX;
    const w = widthRef.current || 1;
    if (x < w / 2) onDetail();
    else onLog();
  }

  return (
    <Pressable
      onPress={handlePress}
      onLongPress={onLongPress}
      onLayout={handleLayout}
      android_disableSound
      style={({ pressed }) => [
        styles.row,
        pressed && !armed && { backgroundColor: T.surface2 },
      ]}
    >
      <View style={[styles.hueBar, { backgroundColor: barColor }]} />
      <View style={styles.body}>
        <View style={styles.titleLine}>
          <Text
            style={[typeStyles.body, styles.name, { color: T.fg }]}
            numberOfLines={1}
          >
            {item.name}
          </Text>
          {behaviorText.length > 0 && (
            <Text
              style={[typeStyles.mono, styles.behaviorText, { color: T.fgSubtle }]}
              numberOfLines={1}
            >
              {behaviorText}
            </Text>
          )}
        </View>
        <View style={styles.metaLine}>
          <Text
            style={[typeStyles.mono, styles.metaText, { color: T.fgSubtle }]}
            numberOfLines={1}
          >
            {meta}
          </Text>
          {priorityLabel && <LabelChip label={priorityLabel} />}
        </View>
      </View>

      <Animated.View
        pointerEvents="none"
        style={[styles.successFlash, { opacity: flashAnim }]}
      />

      {armed && (
        <View pointerEvents="none" style={styles.overlay}>
          <View style={styles.overlayHalf}>
            <Text style={[styles.overlayIcon, { color: T.fgMuted }]}>(i)</Text>
            <Text style={[styles.overlayLabel, { color: T.fgSubtle }]}>
              {leftLabel}
            </Text>
          </View>
          <View
            style={[
              styles.overlayHalf,
              styles.overlayHalfRight,
              { borderLeftColor: T.borderStrong },
            ]}
          >
            <Text style={[styles.overlayIcon, { color: T.teal }]}>+</Text>
            <Text style={[styles.overlayLabel, { color: T.fgSubtle }]}>log</Text>
          </View>
        </View>
      )}
    </Pressable>
  );
}

function formatMeta(statusLabel: Label | null | undefined, lastActionAt: string | null): string {
  const last = fmtLastAction(lastActionAt);
  return statusLabel ? `${statusLabel.name} - ${last}` : last;
}

function fmtLastAction(iso: string | null): string {
  if (!iso) return 'never';
  const ms = Date.now() - new Date(iso).getTime();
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
    gap: spacing[2],
  },
  name: {
    flex: 1,
    flexShrink: 1,
  },
  behaviorText: {
    flexShrink: 0,
  },
  metaLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing[2],
  },
  metaText: {
    flex: 1,
    flexShrink: 1,
  },
  overlay: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    flexDirection: 'row',
    backgroundColor: colors.light.surface,
  },
  successFlash: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.light.tealSoft,
  },
  overlayHalf: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
  },
  overlayHalfRight: {
    borderLeftWidth: 1,
  },
  overlayIcon: {
    fontSize: 18,
    fontWeight: '600',
  },
  overlayLabel: {
    fontSize: 12,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
});
