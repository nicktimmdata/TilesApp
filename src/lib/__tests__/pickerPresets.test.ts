import { PICKER_PRESETS, presetFor } from '../pickerPresets';

describe('pickerPresets', () => {
  it('maps every EntryId to a preset', () => {
    expect(Object.keys(PICKER_PRESETS).sort()).toEqual(
      ['note', 'todo', 'event', 'list', 'reminder', 'routine', 'tracker', 'habit'].sort()
    );
  });

  it('Note has no behaviors (text-only)', () => {
    expect(presetFor('note').behaviors).toEqual([]);
    expect(presetFor('note').intent).toBeUndefined();
  });

  it('To-Do is completable', () => {
    expect(presetFor('todo').behaviors).toEqual(['completable']);
  });

  it('Event is scheduled + alertable', () => {
    expect(presetFor('event').behaviors).toEqual(['scheduled', 'alertable']);
  });

  it('List is list', () => {
    expect(presetFor('list').behaviors).toEqual(['list']);
  });

  it('Reminder is alertable', () => {
    expect(presetFor('reminder').behaviors).toEqual(['alertable']);
  });

  it('Routine is scheduled + completable', () => {
    expect(presetFor('routine').behaviors).toEqual(['scheduled', 'completable']);
  });

  it('Tracker is per-log-fields with intent=tracker', () => {
    const p = presetFor('tracker');
    expect(p.behaviors).toEqual(['per-log-fields']);
    expect(p.intent).toBe('tracker');
  });

  it('Habit is per-log-fields with intent=habit', () => {
    const p = presetFor('habit');
    expect(p.behaviors).toEqual(['per-log-fields']);
    expect(p.intent).toBe('habit');
  });

  it('intent is only set on tracker / habit (per dec-0015)', () => {
    for (const id of ['note', 'todo', 'event', 'list', 'reminder', 'routine'] as const) {
      expect(presetFor(id).intent).toBeUndefined();
    }
  });
});
