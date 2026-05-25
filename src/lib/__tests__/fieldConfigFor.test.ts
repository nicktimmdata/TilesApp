import { fieldConfigFor } from '../fieldConfigFor';

describe('fieldConfigFor', () => {
  test('todo (slate) returns title + due + checklist + notes', () => {
    const cfg = fieldConfigFor('todo', 'new');
    expect(cfg.hue).toBe('slate');
    expect(cfg.title).toBe('New To-Do');
    expect(cfg.fields.map((f) => f.key)).toEqual(['title', 'dueDt', 'checklist', 'notes']);
  });

  test('habit (teal) returns title + countTarget + trackerCadences + goal + logFieldsTile', () => {
    const cfg = fieldConfigFor('habit', 'new');
    expect(cfg.hue).toBe('teal');
    expect(cfg.fields.map((f) => f.key)).toEqual([
      'title',
      'countTarget',
      'trackerCadences',
      'goal',
      'logFieldsTile',
    ]);
  });

  test('event (plum) returns title + start + end + notes', () => {
    const cfg = fieldConfigFor('event', 'new');
    expect(cfg.hue).toBe('plum');
    expect(cfg.fields.map((f) => f.key)).toContain('startDt');
  });

  test('tracker (olive) returns title + unit + countTarget + trackerCadences + logFieldsTile', () => {
    const cfg = fieldConfigFor('tracker', 'new');
    expect(cfg.hue).toBe('olive');
    expect(cfg.fields.map((f) => f.key)).toContain('countTarget');
    expect(cfg.fields.map((f) => f.key)).toContain('logFieldsTile');
  });

  test('list (indigo) returns title + notes', () => {
    const cfg = fieldConfigFor('list', 'new');
    expect(cfg.hue).toBe('indigo');
    expect(cfg.fields.map((f) => f.key)).toEqual(['title', 'notes']);
  });

  test('note (slate) returns title + notes', () => {
    const cfg = fieldConfigFor('note', 'new');
    expect(cfg.hue).toBe('slate');
    expect(cfg.title).toBe('New Note');
    expect(cfg.fields.map((f) => f.key)).toEqual(['title', 'notes']);
  });

  test('edit mode uses item name in title', () => {
    const cfg = fieldConfigFor('habit', 'edit', 'Morning walk');
    expect(cfg.title).toBe('Morning walk');
  });
});
