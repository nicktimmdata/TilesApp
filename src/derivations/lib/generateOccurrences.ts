// src/derivations/lib/generateOccurrences.ts
// Pure slot-list generator for recurring item rules.
// S6.8 scope: daily + weekly only. monthly + custom deferred (NS-2 —
// daily + weekly cover all M1 dogfood patterns per dec-0017 scheduled scope).
//
// Per ADR 0019 amendments:
//   - 2026-05-16: pd-recurrence = Rule[] (array of fragments); each fragment
//     carries stable uuid id inside value_json.
//   - 2026-05-19: RuleObj.slots = Slot[] discriminated union. `anytime` slots
//     are NOT emitted (no scheduled time). `specific` slots emit one row each.

import type { Slot } from '../../types';

export interface RuleFragment {
  id: string;
  freq: 'daily' | 'weekly' | 'monthly' | 'custom';
  slots: Slot[];
}

export interface DateRange {
  start: string; // YYYY-MM-DD
  end: string;   // YYYY-MM-DD (inclusive)
}

export interface OccurrenceSlot {
  rule_id: string;
  original_slot: string; // ISO 8601 UTC
}

export function generateOccurrences(
  rules: RuleFragment[],
  range: DateRange
): OccurrenceSlot[] {
  if (rules.length === 0) return [];
  const out: OccurrenceSlot[] = [];

  for (const rule of rules) {
    if (rule.freq !== 'daily' && rule.freq !== 'weekly') continue;
    const specificSlots = rule.slots.filter(
      (s): s is Extract<Slot, { kind: 'specific' }> => s.kind === 'specific'
    );
    if (specificSlots.length === 0) continue;

    const dates = enumerateDates(range, rule.freq);
    for (const date of dates) {
      for (const slot of specificSlots) {
        out.push({
          rule_id: rule.id,
          original_slot: `${date}T${slot.hhmm}:00.000Z`,
        });
      }
    }
  }

  return out;
}

function enumerateDates(range: DateRange, freq: 'daily' | 'weekly'): string[] {
  const dates: string[] = [];
  const start = parseDate(range.start);
  const end = parseDate(range.end);
  const stepDays = freq === 'daily' ? 1 : 7;

  for (let t = start; t <= end; t += stepDays * 86400_000) {
    dates.push(formatDate(t));
  }
  return dates;
}

function parseDate(yyyymmdd: string): number {
  return Date.UTC(
    Number(yyyymmdd.slice(0, 4)),
    Number(yyyymmdd.slice(5, 7)) - 1,
    Number(yyyymmdd.slice(8, 10))
  );
}

function formatDate(ts: number): string {
  const d = new Date(ts);
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, '0');
  const day = String(d.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}
