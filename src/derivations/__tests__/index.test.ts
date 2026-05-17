import { catalog, type CatalogKey } from '../index';
import { lastLogged } from '../lastLogged';
import { done } from '../done';
import { effectiveConfig } from '../effectiveConfig';
import { effectiveProperty } from '../effectiveProperty';
import { parentActiveOn } from '../parentActiveOn';
import { effectiveOccurrences } from '../effectiveOccurrences';
import { periodCount } from '../periodCount';

describe('derivations catalog', () => {
  test('is an object', () => {
    expect(typeof catalog).toBe('object');
    expect(catalog).not.toBeNull();
  });

  test('contains all 7 S6.8 first citizens', () => {
    expect(Object.keys(catalog).sort()).toEqual(
      [
        'done',
        'effectiveConfig',
        'effectiveOccurrences',
        'effectiveProperty',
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
  });
});
