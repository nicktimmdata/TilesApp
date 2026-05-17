import type { Derivation, ID } from './types';
import type { JSONObject } from '../types';
import { generateOccurrences, type RuleFragment, type DateRange } from './lib/generateOccurrences';
import { parentActiveOn } from './parentActiveOn';

export interface Occurrence {
  rule_id: string;
  original_slot: string;
  item_id: ID | null; // null = unmaterialized (pure rule output)
  is_archived: boolean;
}

interface ChildRow {
  id: string;
  original_slot: string;
  is_archived: number;
}

// Visible occurrences for a recurring item in a date range.
//
// (a) Generate rule slots from pd-recurrence + scheduled.slots.
// (b) Look up materialized children (kind='occurrence' AND origin_id=item.id
//     AND original_slot in range). For each rule slot that has a matching
//     child, swap in the child's id + is_archived. Slots without a child
//     remain unmaterialized.
// (c) Filter by parentActiveOn(item, slot_date).
//
// Per dec-0013 Amendment 2026-05-14 — child-overlay added. Per S6.5-prep T6
// walk #1 — parentActiveOn applied to each candidate (helper that consumers
// can't forget).
export const effectiveOccurrences: Derivation<Occurrence[], [range: DateRange]> = {
  name: 'effectiveOccurrences',
  appliesTo: ['scheduled'],
  dependsOn: ['items', 'item_properties', 'item_memberships'],
  compute: async (item, ctx, range) => {
    const recurrenceRow = await ctx.db.getFirstAsync<{ value_json: string }>(
      `SELECT value_json FROM item_properties
        WHERE item_id = ? AND property_def_id = 'pd-recurrence'`,
      item.id
    );
    if (!recurrenceRow) return [];

    const rules = JSON.parse(recurrenceRow.value_json) as RuleFragment[];
    const sched = (item.behavior_config?.scheduled as JSONObject | undefined) ?? {};
    const slots = (sched.slots as string[] | undefined) ?? [];

    const ruleSlots = generateOccurrences(rules, slots, range);
    if (ruleSlots.length === 0) return [];

    const children = await ctx.db.getAllAsync<ChildRow>(
      `SELECT id, original_slot, is_archived FROM items
        WHERE origin_id = ? AND kind = 'occurrence'
          AND original_slot >= ? AND original_slot <= ?`,
      item.id,
      `${range.start}T00:00:00.000Z`,
      `${range.end}T23:59:59.999Z`
    );
    const byOriginalSlot = new Map<string, ChildRow>();
    for (const c of children) byOriginalSlot.set(c.original_slot, c);

    const merged: Occurrence[] = ruleSlots.map((r) => {
      const child = byOriginalSlot.get(r.original_slot);
      return {
        rule_id: r.rule_id,
        original_slot: r.original_slot,
        item_id: child?.id ?? null,
        is_archived: child ? child.is_archived === 1 : false,
      };
    });

    // parentActiveOn filter — date string from original_slot is the calendar
    // date portion (YYYY-MM-DD).
    const filtered: Occurrence[] = [];
    for (const occ of merged) {
      const date = occ.original_slot.slice(0, 10);
      const active = await parentActiveOn.compute(item, ctx, date);
      if (active) filtered.push(occ);
    }
    return filtered;
  },
};
