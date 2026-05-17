import { getItemById } from '../db/itemsDao';
import { getTagByUid } from '../db/nfcTagsDao';
import { primaryBehavior } from './behavior';
import type { ActionLog, Item, NFCTag } from '../types';

// CONTEXT.md §2: every future trigger source — Alexa, IFTTT, HomeAssistant,
// widget — funnels into this one function. The scan-source path and the
// tap-source path differ only by the source string they pass to the writer.

export type ScanResult =
  | { kind: 'logged'; tag: NFCTag; item: Item; log: ActionLog }
  | { kind: 'unbound'; tag_uid: string }
  | { kind: 'archived'; tag: NFCTag; item: Item }
  | { kind: 'orphan'; tag: NFCTag } // tag exists but item was deleted (item_id null)
  | { kind: 'no-behavior'; tag: NFCTag; item: Item };

export async function handleScan(tag_uid: string): Promise<ScanResult> {
  const tag = await getTagByUid(tag_uid);
  if (!tag) return { kind: 'unbound', tag_uid };
  if (!tag.item_id) return { kind: 'orphan', tag };

  const item = await getItemById(tag.item_id);
  if (!item) return { kind: 'orphan', tag };
  if (item.is_archived) return { kind: 'archived', tag, item };

  const behavior = primaryBehavior(item);
  if (!behavior) return { kind: 'no-behavior', tag, item };

  // TODO(S6.10): wire to writePath.recordAction once pd-tap (occurrence-only)
  // is seeded in S6.7 and the tap-to-log gesture handler lands per dec-0014
  // amendment 2026-05-15. Dogfood gap per foundation-split spec §S6.6 row.
  console.warn('NFC scan tap-to-log disabled during S6.6+ foundation phase — pending S6.10+ re-wire.');
  throw new Error('Tap-to-log disabled during S6.6+ foundation phase (pending S6.10+ re-wire).');
}
