import { MODULES, type ModuleId } from '../moduleNav';
import { colors } from '../../theme/tokens';

const EXPECTED_IDS: readonly ModuleId[] = [
  'pinned',
  'today',
  'calendar',
  'inbox',
  'notes',
  'lists',
];

describe('MODULES', () => {
  test('has exactly 6 entries (landing-rail set lock)', () => {
    expect(MODULES).toHaveLength(6);
  });

  test('IDs match the locked landing-rail set in declared order', () => {
    expect(MODULES.map((m) => m.id)).toEqual(EXPECTED_IDS);
  });

  test('all IDs are unique', () => {
    const ids = MODULES.map((m) => m.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  test('every entry carries name, hue, glyph', () => {
    for (const m of MODULES) {
      expect(m.name.length).toBeGreaterThan(0);
      expect(m.glyph.length).toBeGreaterThan(0);
      // Hue must resolve in the light-mode palette.
      expect(colors.light[m.hue]).toBeDefined();
    }
  });
});
