import { isDirty, type CreateItemFormState } from '../createItemDirty';

const blank: CreateItemFormState = {
  name: '',
  notes: '',
  checklist: [],
  listItems: [],
  trackerCadences: [],
  countTarget: null,
  startDt: null,
  endDt: null,
  dueDt: null,
  recurrenceKind: null,
  byday: [],
  bymonthday: [],
  slots: [],
  pendingCustomFields: [],
  selectedLabels: new Map(),
  parentIds: new Set(),
};

describe('isDirty', () => {
  test('blank → blank: not dirty', () => {
    expect(isDirty(blank, blank)).toBe(false);
  });

  test('name added: dirty', () => {
    expect(isDirty(blank, { ...blank, name: 'X' })).toBe(true);
  });

  test('name whitespace-only: not dirty', () => {
    expect(isDirty(blank, { ...blank, name: '   ' })).toBe(false);
  });

  test('checklist added: dirty', () => {
    expect(isDirty(blank, { ...blank, checklist: ['a'] })).toBe(true);
  });

  test('countTarget changed: dirty', () => {
    expect(isDirty(blank, { ...blank, countTarget: 5 })).toBe(true);
  });

  test('dueDt added: dirty', () => {
    expect(isDirty(blank, { ...blank, dueDt: { at: '2026-05-25T00:00:00Z' } })).toBe(true);
  });

  test('label added: dirty', () => {
    const cur: CreateItemFormState = {
      ...blank,
      selectedLabels: new Map([['type-1', new Set(['label-a'])]]),
    };
    expect(isDirty(blank, cur)).toBe(true);
  });

  test('parent added: dirty', () => {
    expect(isDirty(blank, { ...blank, parentIds: new Set(['list-1']) })).toBe(true);
  });
});
