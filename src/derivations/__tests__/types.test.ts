import type { Item } from '../../types';
import { appliesGate, type Derivation } from '../types';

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

const unionDeriv: Derivation<boolean, []> = {
  name: 'union',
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

const intersectionDeriv: Derivation<boolean, []> = {
  name: 'intersection',
  appliesTo: { all: ['date-bounded', 'scheduled'] },
  dependsOn: ['items'],
  compute: async () => true,
};

const intersectionEmptyDeriv: Derivation<boolean, []> = {
  name: 'intersection-empty',
  appliesTo: { all: [] },
  dependsOn: ['items'],
  compute: async () => true,
};

describe('appliesGate — bare array (union semantics)', () => {
  test('returns true when item has any listed behavior', () => {
    expect(appliesGate(makeItem(['completable']), unionDeriv)).toBe(true);
    expect(appliesGate(makeItem(['countable', 'scheduled']), unionDeriv)).toBe(true);
  });

  test('returns false when item has none of the listed behaviors', () => {
    expect(appliesGate(makeItem(['scheduled']), unionDeriv)).toBe(false);
    expect(appliesGate(makeItem([]), unionDeriv)).toBe(false);
  });

  test('returns true unconditionally when appliesTo is empty array (universal)', () => {
    expect(appliesGate(makeItem([]), universalDeriv)).toBe(true);
    expect(appliesGate(makeItem(['scheduled']), universalDeriv)).toBe(true);
  });
});

describe('appliesGate — { all: [...] } (intersection semantics)', () => {
  test('returns true only when item has ALL listed behaviors', () => {
    expect(
      appliesGate(makeItem(['date-bounded', 'scheduled']), intersectionDeriv)
    ).toBe(true);
    expect(
      appliesGate(makeItem(['date-bounded', 'scheduled', 'completable']), intersectionDeriv)
    ).toBe(true);
  });

  test('returns false when item has only some of the listed behaviors', () => {
    expect(appliesGate(makeItem(['date-bounded']), intersectionDeriv)).toBe(false);
    expect(appliesGate(makeItem(['scheduled']), intersectionDeriv)).toBe(false);
  });

  test('returns false when item has none of the listed behaviors', () => {
    expect(appliesGate(makeItem([]), intersectionDeriv)).toBe(false);
    expect(appliesGate(makeItem(['completable']), intersectionDeriv)).toBe(false);
  });

  test('returns true unconditionally when { all: [] } (degenerate = universal)', () => {
    expect(appliesGate(makeItem([]), intersectionEmptyDeriv)).toBe(true);
    expect(appliesGate(makeItem(['scheduled']), intersectionEmptyDeriv)).toBe(true);
  });
});
