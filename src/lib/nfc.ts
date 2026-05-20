import { getItemById } from '../db/itemsDao';
import { getTagByUid } from '../db/nfcTagsDao';
import { primaryBehavior } from './behavior';
import { logTap, type LogTapInput } from './tapLog';
import type { ActionLog, Item, NFCTag, TapDispatchResult } from '../types';

// CONTEXT.md §2: every future trigger source — Alexa, IFTTT, HomeAssistant,
// widget — funnels into this one function. The scan-source path and the
// tap-source path differ only by the source string they pass to the writer.

export type ScanResult =
  | { kind: 'logged'; tag: NFCTag; item: Item; log: ActionLog | null }
  | { kind: 'unbound'; tag_uid: string }
  | { kind: 'archived'; tag: NFCTag; item: Item }
  | { kind: 'orphan'; tag: NFCTag } // tag exists but item was deleted (item_id null)
  | { kind: 'no-behavior'; tag: NFCTag; item: Item }
  | {
      kind: 'rejected';
      tag: NFCTag;
      item: Item;
      reason: NonNullable<TapDispatchResult['reject_reason']>;
    };

export async function handleScan(
  tag_uid: string,
  opts?: { promptForFields?: LogTapInput['promptForFields'] }
): Promise<ScanResult> {
  const tag = await getTagByUid(tag_uid);
  if (!tag) return { kind: 'unbound', tag_uid };
  if (!tag.item_id) return { kind: 'orphan', tag };

  const item = await getItemById(tag.item_id);
  if (!item) return { kind: 'orphan', tag };
  if (item.is_archived) return { kind: 'archived', tag, item };

  const behavior = primaryBehavior(item);
  if (!behavior) return { kind: 'no-behavior', tag, item };

  const result = await logTap({
    item,
    gesture: 'nfc',
    source: 'nfc',
    promptForFields: opts?.promptForFields,
  });
  if (!result.ok) {
    return { kind: 'rejected', tag, item, reason: result.reason };
  }
  return { kind: 'logged', tag, item, log: result.latest_log };
}
