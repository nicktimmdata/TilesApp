// Resolve the LogFieldDef[] for a given itemId.
//
// Reads item.behavior_config['per-log-fields'].tracked_properties (an array
// of property_def ids) and joins each against propertyDefsDao.listForItem.
// Order preserved from tracked_properties (NS-3 — user-defined column order).
//
// Missing pd ids are silently dropped (defensive — a deleted custom-field pd
// could leave a dangling reference in tracked_properties until a UI cleanup
// surface lands).

import { getItemById } from '../db/itemsDao';
import { listForItem } from '../db/propertyDefsDao';
import { logFieldDefFrom } from './customFieldTypes';
import type { ID, JSONObject, LogFieldDef } from '../types';

export async function resolveLogFields(itemId: ID): Promise<LogFieldDef[]> {
  const item = await getItemById(itemId);
  if (!item) return [];
  const config = (item.behavior_config?.['per-log-fields'] as JSONObject | undefined) ?? null;
  const tracked = (config?.tracked_properties as string[] | undefined) ?? [];
  if (tracked.length === 0) return [];

  const pds = await listForItem(itemId);
  const byId = new Map(pds.map(p => [p.id, p]));

  const fields: LogFieldDef[] = [];
  for (const pdId of tracked) {
    const pd = byId.get(pdId);
    if (pd) fields.push(logFieldDefFrom(pd));
  }
  return fields;
}
