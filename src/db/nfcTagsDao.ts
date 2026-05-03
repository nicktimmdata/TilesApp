import type { ID, NFCTag } from '../types';
import { newId } from '../lib/id';
import { getDatabase } from './db';

interface NFCTagRow {
  id: string;
  tag_uid: string;
  item_id: string | null;
  user_id: string;
  label: string | null;
  created_at: string;
}

function rowToTag(row: NFCTagRow): NFCTag {
  return {
    id: row.id,
    tag_uid: row.tag_uid,
    item_id: row.item_id,
    user_id: row.user_id,
    label: row.label,
    created_at: row.created_at,
  };
}

export interface RegisterTagInput {
  tag_uid: string;
  item_id: ID;
  user_id: ID;
  label?: string | null;
}

// Insert-or-rebind: if the UID is already registered, update its item_id/label
// instead of throwing on the UNIQUE constraint. This is the natural UX — a tag
// in your hand is a physical object; "register" should always succeed.
export async function registerTag(input: RegisterTagInput): Promise<NFCTag> {
  const db = await getDatabase();
  const existing = await db.getFirstAsync<NFCTagRow>(
    'SELECT * FROM nfc_tags WHERE tag_uid = ?',
    input.tag_uid
  );
  if (existing) {
    await db.runAsync(
      'UPDATE nfc_tags SET item_id = ?, label = ? WHERE tag_uid = ?',
      input.item_id,
      input.label ?? null,
      input.tag_uid
    );
    return {
      ...rowToTag(existing),
      item_id: input.item_id,
      label: input.label ?? null,
    };
  }
  const id = newId();
  const created_at = new Date().toISOString();
  await db.runAsync(
    `INSERT INTO nfc_tags (id, tag_uid, item_id, user_id, label, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    id,
    input.tag_uid,
    input.item_id,
    input.user_id,
    input.label ?? null,
    created_at
  );
  return {
    id,
    tag_uid: input.tag_uid,
    item_id: input.item_id,
    user_id: input.user_id,
    label: input.label ?? null,
    created_at,
  };
}

export async function getTagByUid(tag_uid: string): Promise<NFCTag | null> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<NFCTagRow>(
    'SELECT * FROM nfc_tags WHERE tag_uid = ?',
    tag_uid
  );
  return row ? rowToTag(row) : null;
}

export async function listTags(user_id: ID): Promise<NFCTag[]> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<NFCTagRow>(
    'SELECT * FROM nfc_tags WHERE user_id = ? ORDER BY created_at DESC',
    user_id
  );
  return rows.map(rowToTag);
}

export async function deleteTag(id: ID): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM nfc_tags WHERE id = ?', id);
}
