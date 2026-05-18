// Keyword-based heuristic that highlights a picker card while the user types
// in the v2 picker's name field. Ported verbatim from
// docs/design/project/picker-v2.jsx — same regexes, same precedence.
//
// Order of tests matters: more specific patterns (habit needs both cadence +
// quantity tokens) come before the broad ones (routine on just cadence).

import type { EntryId } from './PickerEntries';

export function autoPickFor(text: string): EntryId | null {
  const s = (text || '').toLowerCase();
  if (!s.trim()) return null;
  if (
    /\b(every|daily|each day|each week|weekly)\b/.test(s) &&
    /\b(min|minutes|hour|hours|x|times)\b/.test(s)
  )
    return 'habit';
  if (/\b(every|daily|weekly|each (mon|tue|wed|thu|fri|sat|sun))\b/.test(s))
    return 'routine';
  if (/\b(at \d|tomorrow|tonight|remind|in \d+ (min|hour))\b/.test(s))
    return 'reminder';
  if (
    /\b(call|meeting|lunch|dinner|appt|appointment|interview|flight)\b/.test(s)
  )
    return 'event';
  if (/\b(track|log|weight|steps|sleep|water|mood)\b/.test(s)) return 'tracker';
  if (/\b(list|groceries|packing|todo list|things to)\b/.test(s)) return 'list';
  if (/^(buy|pay|email|send|fix|finish|do |get )/.test(s)) return 'todo';
  return null;
}
