import { useEffect, useMemo, useState } from 'react';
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
import type { AssignedLabel } from '../db/labelsDao';
import {
  colors,
  radius,
  shadow,
  spacing,
  type as typeStyles,
} from '../theme/tokens';
import type { ActionLog, Item } from '../types';
import { LabelChip } from './LabelChip';

interface Props {
  visible: boolean;
  item: Item | null;
  lastAction: ActionLog | null;
  // All labels assigned to the item — sheet derives tags / priority / status
  // sections itself. Caller passes the same data the dashboard already
  // fetched in bulk so this round-trip stays O(1).
  assignedLabels: AssignedLabel[];
  onClose: () => void;
  onLog: () => void;
  onArchive: () => void;
  onEdit: () => void;
  // S7 skip extension. Buttons render only when callbacks are supplied.
  // Excused additionally gated on excusedAvailable (driven by goal.excused_mode_enabled).
  onWontDo?: () => void;
  onExcused?: () => void;
  excusedAvailable?: boolean;
}

const T = colors.light;
const STATUS_BAR_HEIGHT =
  Platform.OS === 'android' ? StatusBar.currentHeight ?? 0 : 0;

// Long-press popup. Tags right-aligned at the title's height; priority +
// status chips on the next line; total log count + relative last-log; then
// Log / Edit / Archive buttons. Per dogfood feedback in S8 — making the
// labels the user just assigned visible here is more useful than the
// minimal "stats coming soon" Alert it replaced.
export function QuickActionSheet({
  visible,
  item,
  lastAction,
  assignedLabels,
  onClose,
  onLog,
  onArchive,
  onEdit,
  onWontDo,
  onExcused,
  excusedAvailable = false,
}: Props) {
  const [totalCount, setTotalCount] = useState<number | null>(null);

  const { tags, priority, status } = useMemo(() => {
    const tags: AssignedLabel[] = [];
    let priority: AssignedLabel | null = null;
    let status: AssignedLabel | null = null;
    for (const l of assignedLabels) {
      if (l.type_name === 'tag') tags.push(l);
      else if (l.type_name === 'priority') priority = l;
      else if (l.type_name === 'status') status = l;
    }
    return { tags, priority, status };
  }, [assignedLabels]);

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
              <View style={styles.titleLine}>
                <Text
                  style={[typeStyles.h2, styles.title, { color: T.fg }]}
                  numberOfLines={1}
                >
                  {item.name}
                </Text>
                {tags.length > 0 && (
                  <View style={styles.tagWrap}>
                    {tags.map((t) => (
                      <LabelChip key={t.id} label={t} />
                    ))}
                  </View>
                )}
              </View>
              {(priority || status) && (
                <View style={styles.metaChips}>
                  {priority && <LabelChip label={priority} />}
                  {status && <LabelChip label={status} />}
                </View>
              )}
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
                {onWontDo && (
                  <ActionButton
                    glyph="×"
                    label="Won't do"
                    tone="muted"
                    onPress={() => {
                      onClose();
                      onWontDo();
                    }}
                  />
                )}
                {onExcused && excusedAvailable && (
                  <ActionButton
                    glyph="–"
                    label="Excused"
                    tone="muted"
                    onPress={() => {
                      onClose();
                      onExcused();
                    }}
                  />
                )}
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
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing[2],
  },
  title: {
    flex: 1,
    flexShrink: 1,
  },
  tagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    gap: spacing[2],
    flexShrink: 0,
  },
  metaChips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing[2],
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
