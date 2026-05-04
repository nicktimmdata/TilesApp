import { useEffect, useState } from 'react';
import {
  Modal,
  Platform,
  Pressable,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { countByItemId } from '../db/actionLogsDao';
import {
  colors,
  radius,
  shadow,
  spacing,
  type as typeStyles,
} from '../theme/tokens';
import type { ActionLog, Item } from '../types';

interface Props {
  visible: boolean;
  item: Item | null;
  lastAction: ActionLog | null;
  onClose: () => void;
  onLog: () => void;
  onArchive: () => void;
  onEdit: () => void;
}

const T = colors.light;
const STATUS_BAR_HEIGHT =
  Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;

// Long-press popup. Two stat lines (total log count + relative last-log) plus
// three default actions (Log / Archive / Edit). Per decision 0006 — replaces
// the S5 "Stats for X coming soon" Alert. Behavior-aware actions land later
// (backlog: behavior-aware long-press menu) by extending the action list.
export function QuickActionSheet({
  visible,
  item,
  lastAction,
  onClose,
  onLog,
  onArchive,
  onEdit,
}: Props) {
  const [totalCount, setTotalCount] = useState<number | null>(null);

  useEffect(() => {
    if (!visible || !item) {
      setTotalCount(null);
      return;
    }
    let cancelled = false;
    (async () => {
      try {
        const n = await countByItemId(item.id);
        if (!cancelled) setTotalCount(n);
      } catch {
        if (!cancelled) setTotalCount(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [visible, item]);

  return (
    <Modal
      visible={visible}
      transparent
      animationType="fade"
      onRequestClose={onClose}
      statusBarTranslucent
    >
      <Pressable style={styles.backdrop} onPress={onClose}>
        <Pressable style={styles.sheet} onPress={(e) => e.stopPropagation()}>
          {item && (
            <>
              <View style={styles.handle} />
              <Text
                style={[typeStyles.h2, { color: T.fg }]}
                numberOfLines={1}
              >
                {item.name}
              </Text>
              <View style={styles.stats}>
                <Stat
                  label="LOGGED"
                  value={totalCount === null ? '—' : `${totalCount}×`}
                />
                <Stat label="LAST" value={fmtLast(lastAction)} />
              </View>
              <View style={styles.actions}>
                <ActionButton
                  glyph="+"
                  label="Log"
                  tone="primary"
                  onPress={() => {
                    onClose();
                    onLog();
                  }}
                />
                <ActionButton
                  glyph="✎"
                  label="Edit"
                  onPress={() => {
                    onClose();
                    onEdit();
                  }}
                />
                <ActionButton
                  glyph="◌"
                  label="Archive"
                  tone="muted"
                  onPress={() => {
                    onClose();
                    onArchive();
                  }}
                />
              </View>
            </>
          )}
        </Pressable>
      </Pressable>
    </Modal>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.stat}>
      <Text style={[typeStyles.micro, { color: T.fgFaint }]}>{label}</Text>
      <Text style={[typeStyles.body, { color: T.fg, fontWeight: '600' }]}>
        {value}
      </Text>
    </View>
  );
}

function ActionButton({
  glyph,
  label,
  tone,
  onPress,
}: {
  glyph: string;
  label: string;
  tone?: 'primary' | 'muted';
  onPress: () => void;
}) {
  const fg = tone === 'primary' ? '#fff' : T.fg;
  const bg =
    tone === 'primary'
      ? T.teal
      : tone === 'muted'
        ? T.surface2
        : T.surface;
  const border = tone === 'primary' ? 'transparent' : T.border;

  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [
        styles.actionBtn,
        { backgroundColor: bg, borderColor: border },
        pressed && { opacity: 0.85 },
      ]}
      accessibilityRole="button"
    >
      <Text style={[styles.actionGlyph, { color: fg }]}>{glyph}</Text>
      <Text style={[typeStyles.body, { color: fg, fontWeight: '600' }]}>
        {label}
      </Text>
    </Pressable>
  );
}

function fmtLast(action: ActionLog | null): string {
  if (!action) return 'never';
  const ms = Date.now() - new Date(action.actioned_at).getTime();
  const minutes = Math.floor(ms / 60_000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}

const styles = StyleSheet.create({
  backdrop: {
    flex: 1,
    backgroundColor: T.overlay,
    justifyContent: 'flex-end',
    paddingTop: STATUS_BAR_HEIGHT,
  },
  sheet: {
    backgroundColor: T.surface,
    borderTopLeftRadius: radius.lg,
    borderTopRightRadius: radius.lg,
    paddingHorizontal: spacing[5],
    paddingTop: spacing[3],
    paddingBottom: spacing[6],
    gap: spacing[3],
    ...shadow.lg,
  },
  handle: {
    width: 32,
    height: 4,
    borderRadius: 2,
    backgroundColor: T.borderStrong,
    alignSelf: 'center',
    marginBottom: spacing[2],
  },
  stats: {
    flexDirection: 'row',
    gap: spacing[5],
    paddingTop: spacing[2],
    paddingBottom: spacing[2],
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: T.divider,
  },
  stat: {
    gap: 2,
  },
  actions: {
    flexDirection: 'row',
    gap: spacing[2],
    paddingTop: spacing[2],
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing[2],
    paddingVertical: spacing[3],
    paddingHorizontal: spacing[3],
    borderRadius: radius.md,
    borderWidth: 1,
  },
  actionGlyph: {
    fontSize: 16,
    fontWeight: '600',
  },
});
