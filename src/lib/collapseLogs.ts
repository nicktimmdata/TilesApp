// collapseLogs — collapse field_set rows sharing the same actioned_at into
// a single displayed row. NS-3: one user tap = one log entry.
//
// Contract:
//   - field_set rows with identical actioned_at = one user action → 1 displayed row.
//   - Representative: prefer pd_name === 'pd-tap'; else first row in group.
//   - relatedRows: all other rows in the group (may be empty).
//   - lifecycle rows pass through 1:1.
//   - Order preserved (caller's input order, typically newest-first).

import type { RecentLogRow } from '../db/actionLogsDao';

export type CollapsedLog = RecentLogRow & { relatedRows: RecentLogRow[] };

export function collapseByActionedAt(rows: RecentLogRow[]): CollapsedLog[] {
  const result: CollapsedLog[] = [];
  // Map key: actioned_at for field_set groups. We preserve order by processing
  // each row in sequence and inserting groups the first time we see their key.
  const fieldSetGroups = new Map<string, CollapsedLog>();

  for (const row of rows) {
    if (row.event_type !== 'field_set') {
      // lifecycle (and any future event_type) — pass through as own row.
      result.push({ ...row, relatedRows: [] });
      continue;
    }

    const key = row.actioned_at;
    const existing = fieldSetGroups.get(key);
    if (!existing) {
      // First row in this group — make it the representative.
      const collapsed: CollapsedLog = { ...row, relatedRows: [] };
      fieldSetGroups.set(key, collapsed);
      result.push(collapsed);
    } else {
      // Subsequent row in same group.
      if (row.pd_name === 'pd-tap' && existing.pd_name !== 'pd-tap') {
        // Promote pd-tap to representative; demote current rep to relatedRows.
        const oldRep: RecentLogRow = {
          id: existing.id,
          item_id: existing.item_id,
          user_id: existing.user_id,
          actioned_at: existing.actioned_at,
          created_at: existing.created_at,
          event_type: existing.event_type,
          behavior: existing.behavior,
          source: existing.source,
          occurrence_id: existing.occurrence_id,
          property_def_id: existing.property_def_id,
          value_text: existing.value_text,
          value_num: existing.value_num,
          value_date: existing.value_date,
          value_json: existing.value_json,
          payload: existing.payload,
          item_name: existing.item_name,
          pd_name: existing.pd_name,
        };
        existing.relatedRows = [oldRep, ...existing.relatedRows];
        // Overwrite representative fields with pd-tap row's data.
        Object.assign(existing, {
          id: row.id,
          behavior: row.behavior,
          source: row.source,
          occurrence_id: row.occurrence_id,
          property_def_id: row.property_def_id,
          value_text: row.value_text,
          value_num: row.value_num,
          value_date: row.value_date,
          value_json: row.value_json,
          payload: row.payload,
          item_name: row.item_name,
          pd_name: row.pd_name,
        });
      } else {
        existing.relatedRows.push(row);
      }
    }
  }

  return result;
}
