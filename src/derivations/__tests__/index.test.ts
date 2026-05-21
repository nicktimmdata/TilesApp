jest.mock('expo-crypto', () => ({
  randomUUID: () => `${Math.random().toString(16).slice(2,10)}-xxxx-4xxx-yxxx-xxxxxxxxxxxx`.replace(/[xy]/g, c => {
    const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 0x3) | 0x8).toString(16);
  }),
}));
jest.mock('../../db/db', () => ({ getDatabase: jest.fn(() => { throw new Error('use __setTestDb'); }) }));

import { catalog, type CatalogKey } from '../index';
import { lastLogged } from '../lastLogged';
import { done } from '../done';
import { effectiveConfig } from '../effectiveConfig';
import { effectiveProperty } from '../effectiveProperty';
import { parentActiveOn } from '../parentActiveOn';
import { effectiveOccurrences } from '../effectiveOccurrences';
import { periodCount } from '../periodCount';
import { goalMet } from '../goalMet';
import { goalProgressPct } from '../goalProgressPct';
import { currentStreak } from '../currentStreak';
import { goalsOverdue } from '../goalsOverdue';

describe('derivations catalog', () => {
  test('is an object', () => {
    expect(typeof catalog).toBe('object');
    expect(catalog).not.toBeNull();
  });

  test('contains all 11 first citizens (7 S6.8 + 4 S7)', () => {
    expect(Object.keys(catalog).sort()).toEqual(
      [
        'currentStreak',
        'done',
        'effectiveConfig',
        'effectiveOccurrences',
        'effectiveProperty',
        'goalMet',
        'goalProgressPct',
        'goalsOverdue',
        'lastLogged',
        'parentActiveOn',
        'periodCount',
      ].sort()
    );
  });

  test('each catalog entry name matches its key', () => {
    const keys = Object.keys(catalog) as CatalogKey[];
    for (const k of keys) {
      expect(catalog[k].name).toBe(k);
    }
  });

  test('exports the canonical derivation objects', () => {
    expect(catalog.lastLogged).toBe(lastLogged);
    expect(catalog.done).toBe(done);
    expect(catalog.effectiveConfig).toBe(effectiveConfig);
    expect(catalog.effectiveProperty).toBe(effectiveProperty);
    expect(catalog.parentActiveOn).toBe(parentActiveOn);
    expect(catalog.effectiveOccurrences).toBe(effectiveOccurrences);
    expect(catalog.periodCount).toBe(periodCount);
    expect(catalog.goalMet).toBe(goalMet);
    expect(catalog.goalProgressPct).toBe(goalProgressPct);
    expect(catalog.currentStreak).toBe(currentStreak);
    expect(catalog.goalsOverdue).toBe(goalsOverdue);
  });
});
