// Mock items used across all three directions. Real schema shape per
// CONTEXT.md §4 — items have behaviors[], not types. Last-actioned is
// pre-computed for display; the real app derives it from action_logs.

const MOCK_ITEMS = [
  // recurring habits
  { id: 'i1',  name: 'Water',          behaviors: ['recurring_habit','countable'], goal: { target: 8, period: 'day' }, count: 5, lastH: 2,  person: 0, status: 'on-track' },
  { id: 'i2',  name: 'Amoxicillin',    behaviors: ['recurring_habit','alertable'], goal: { target: 3, period: 'day' }, count: 1, lastH: 9,  person: 0, status: 'overdue', threshold: 8 },
  { id: 'i3',  name: 'Vitamin D',      behaviors: ['recurring_habit'],             goal: { target: 1, period: 'day' }, count: 1, lastH: 6,  person: 0, status: 'done' },
  { id: 'i4',  name: 'Stretch',        behaviors: ['recurring_habit'],             goal: { target: 1, period: 'day' }, count: 0, lastH: 36, person: 0, status: 'idle' },

  // alertable (long-cycle reminder)
  { id: 'i5',  name: 'Banana peppers', behaviors: ['alertable'],                   lastDays: 41,  threshold: 60, person: 0, status: 'on-track' },
  { id: 'i6',  name: 'Air filter',     behaviors: ['alertable','scheduled'],       lastDays: 74,  threshold: 90, person: 0, status: 'on-track' },
  { id: 'i7',  name: 'Fridge clean',   behaviors: ['alertable'],                   lastDays: 33,  threshold: 30, person: 1, status: 'overdue' },

  // lists
  { id: 'i8',  name: 'Medications',    behaviors: ['list'],                        children: 4, person: null, status: 'idle' },
  { id: 'i9',  name: 'Everyday',       behaviors: ['list'],                        children: 9, person: null, status: 'idle' },

  // scheduled
  { id: 'i10', name: 'Trash out',      behaviors: ['scheduled'],                   nextIn: '14h', person: 1, status: 'on-track' },

  // checklist
  { id: 'i11', name: 'Trip packing',   behaviors: ['checklist','list'],            children: 12, done: 7, person: 0, status: 'on-track' },

  // countable only
  { id: 'i12', name: 'Coffees',        behaviors: ['countable'],                   count: 2, lastH: 1, person: 1, status: 'on-track' },
];

// Group for "Today" dashboard: high-frequency stuff first, long-cycle below.
const TODAY_IDS    = ['i1','i2','i3','i4','i12','i10','i7','i5'];
const MEDS_LIST_IDS = ['i2','i3'];

// Format helpers — mono "12d", "2h", "3m"
const fmtAgo = (h, days) => {
  if (days != null) return `${days}d`;
  if (h == null) return '—';
  if (h < 1) return '<1h';
  if (h < 24) return `${Math.round(h)}h`;
  return `${Math.round(h/24)}d`;
};
const fmtThresh = (h, days) => {
  if (days != null) return `${days}d`;
  if (h == null) return '';
  return h >= 24 ? `${Math.round(h/24)}d` : `${h}h`;
};

// behavior → display info
const BEHAVIOR_META = {
  recurring_habit: { label: 'Habit',     glyph: '↻' },
  list:            { label: 'List',      glyph: '☰' },
  alertable:       { label: 'Alert',     glyph: '!' },
  scheduled:       { label: 'Scheduled', glyph: '◷' },
  countable:       { label: 'Count',     glyph: '#' },
  checklist:       { label: 'Checklist', glyph: '✓' },
};

Object.assign(window, { MOCK_ITEMS, TODAY_IDS, MEDS_LIST_IDS, fmtAgo, fmtThresh, BEHAVIOR_META });
