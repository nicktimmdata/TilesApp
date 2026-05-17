import { catalog, type CatalogKey } from '../index';

describe('derivations catalog', () => {
  test('is an object', () => {
    expect(typeof catalog).toBe('object');
    expect(catalog).not.toBeNull();
  });

  test('CatalogKey type and catalog stay in sync', () => {
    const keys = Object.keys(catalog) as CatalogKey[];
    for (const k of keys) {
      expect(catalog[k].name).toBe(k);
    }
  });

  // Full catalog content asserted in Task 11 after all 7 derivations land.
});
