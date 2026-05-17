// Pure slot-list generator for recurring item rules.
// S6.8 scope: daily + weekly only. monthly / custom-cron deferred (NS-2 —
// daily + weekly cover all M1 dogfood patterns per dec-0017 scheduled scope).
//
// pd-recurrence shape (per dec-0019 fragment grammar):
//   Array<{ id: string, freq: 'daily' | 'weekly' | ... }>
// Slots are time-of-day strings ('HH:MM') from behavior_config.scheduled.slots.
//
// Output is one entry per (rule × date matching freq in range × slot in slots).
// original_slot is ISO 8601 UTC with the YYYY-MM-DD from the calendar date
// and HH:MM:00.000Z from the slot string.

export interface RuleFragment {
  id: string;
  freq: 'daily' | 'weekly';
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
  slots: string[],
  range: DateRange
): OccurrenceSlot[] {
  if (rules.length === 0 || slots.length === 0) return [];
  const out: OccurrenceSlot[] = [];

  for (const rule of rules) {
    if (rule.freq !== 'daily' && rule.freq !== 'weekly') continue;

    const dates = enumerateDates(range, rule.freq);
    for (const date of dates) {
      for (const slot of slots) {
        out.push({
          rule_id: rule.id,
          original_slot: `${date}T${slot}:00.000Z`,
        });
      }
    }
  }

  // Stable sort for deterministic output: rule order preserved, then date asc,
  // then slot string order (already insertion order). Tests rely on this.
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
