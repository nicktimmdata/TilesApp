import type { Item } from '../../types';
import { appliesUnion, type Derivation } from '../types';

function makeItem(behaviors: Item['behaviors']): Item {
  return {
    id: 'it-x',
    user_id: 'u-1',
    name: 'x',
    behaviors,
    behavior_config: {},
    is_archived: false,
    kind: 'regular',
    created_at: '2026-05-17T00:00:00.000Z',
  };
}

const fakeDeriv: Derivation<boolean, []> = {
  name: 'fake',
  appliesTo: ['completable', 'countable'],
  dependsOn: ['items'],
  compute: async () => true,
};

const universalDeriv: Derivation<boolean, []> = {
  name: 'universal',
  appliesTo: [],
  dependsOn: ['items'],
  compute: async () => true,
};

describe('appliesUnion', () => {
  test('returns true when item has any listed behavior', () => {
    expect(appliesUnion(makeItem(['completable']), fakeDeriv)).toBe(true);
    expect(appliesUnion(makeItem(['countable', 'scheduled']), fakeDeriv)).toBe(true);
  });

  test('returns false when item has none of the listed behaviors', () => {
    expect(appliesUnion(makeItem(['scheduled']), fakeDeriv)).toBe(false);
    expect(appliesUnion(makeItem([]), fakeDeriv)).toBe(false);
  });

  test('returns true unconditionally when appliesTo is empty (universal derivation)', () => {
    expect(appliesUnion(makeItem([]), universalDeriv)).toBe(true);
    expect(appliesUnion(makeItem(['scheduled']), universalDeriv)).toBe(true);
  });
});
