import { hhmmToBucket } from '../timeBuckets';

describe('hhmmToBucket', () => {
  test('night band: < 05:00', () => {
    expect(hhmmToBucket('00:00')).toBe('night');
    expect(hhmmToBucket('04:59')).toBe('night');
  });
  test('morning: 05:00..11:59', () => {
    expect(hhmmToBucket('05:00')).toBe('morning');
    expect(hhmmToBucket('11:59')).toBe('morning');
  });
  test('afternoon: 12:00..16:59', () => {
    expect(hhmmToBucket('12:00')).toBe('afternoon');
    expect(hhmmToBucket('16:59')).toBe('afternoon');
  });
  test('evening: 17:00..20:59', () => {
    expect(hhmmToBucket('17:00')).toBe('evening');
    expect(hhmmToBucket('20:59')).toBe('evening');
  });
  test('night band: >= 21:00', () => {
    expect(hhmmToBucket('21:00')).toBe('night');
    expect(hhmmToBucket('23:59')).toBe('night');
  });
});
