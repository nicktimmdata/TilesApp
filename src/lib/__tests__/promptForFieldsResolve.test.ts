import { resolvePromptSurface } from '../promptForFieldsResolve';
import type { Item, LogFieldDef } from '../../types';

const fakeItem: Item = {
  id: 'item-1',
  user_id: 'user-1',
  name: 'Migraine',
  notes: null,
  behaviors: ['per-log-fields'],
  behavior_config: {},
  is_archived: false,
  kind: 'regular',
  cloned_from_id: null,
  origin_id: null,
  original_slot: null,
  tracking_depth: null,
  created_at: '2026-05-25T00:00:00Z',
};

const fakeFields: LogFieldDef[] = [
  {
    property_def_id: 'pd-severity',
    name: 'severity',
    fieldType: 'scale',
    config: { type: 'scale', min: 1, max: 10 },
    required: true,
    source: 'system',
  },
];

describe('resolvePromptSurface', () => {
  test('item-detail surface → inline', () => {
    const r = resolvePromptSurface('item-detail', fakeItem, fakeFields);
    expect(r.kind).toBe('inline');
  });

  test.each(['dashboard', 'calendar', 'nfc', 'quick-action', 'list-detail'] as const)(
    '%s surface → full-screen',
    (surface) => {
      const r = resolvePromptSurface(surface, fakeItem, fakeFields);
      expect(r.kind).toBe('full-screen');
    }
  );

  test('result preserves item + fields payload', () => {
    const r = resolvePromptSurface('dashboard', fakeItem, fakeFields);
    expect(r.item).toBe(fakeItem);
    expect(r.fields).toBe(fakeFields);
  });
});
