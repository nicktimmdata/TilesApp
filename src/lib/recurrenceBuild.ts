// Pure form-state → RuleObj[] builder. One fragment per build call (M1 scope;
// stacked-rules UI not in Xb — Multi-rule design lives in S7+ if dogfood demands).
//
// Per ADR 0019 amendment 2026-05-16 (Rule[]) + 2026-05-19 (Slot[]).

import type { RuleObj, Slot } from '../types';

export interface RecurrenceForm {
  kind: 'daily' | 'weekly' | 'monthly' | 'custom';
  interval?: number;
  period?: 'days' | 'weeks' | 'months' | 'years';
  byday?: string[];
  bymonthday?: number[];
  slots: Slot[];
  ends?: { kind: 'never' } | { kind: 'on'; date: string } | { kind: 'after'; count: number };
}

export function recurrenceBuild(form: RecurrenceForm, makeId: () => string): RuleObj[] {
  const id = makeId();
  const freq: RuleObj['freq'] = form.kind;
  const interval = form.interval ?? 1;
  const rule: RuleObj = { id, freq, interval, slots: form.slots };
  if (form.byday !== undefined) rule.byday = form.byday;
  if (form.bymonthday !== undefined) rule.bymonthday = form.bymonthday;
  if (form.ends?.kind === 'on') rule.until = form.ends.date;
  if (form.ends?.kind === 'after') rule.count = form.ends.count;
  return [rule];
}
