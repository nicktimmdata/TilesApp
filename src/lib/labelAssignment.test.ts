import { planLabelToggle } from './labelAssignment';

describe('planLabelToggle', () => {
  test('multi: select first label adds it', () => {
    expect(planLabelToggle({ current: [], target: 'A', allowsMultiple: true })).toEqual({
      toAdd: ['A'],
      toRemove: [],
    });
  });

  test('multi: select another adds it without removing existing', () => {
    expect(
      planLabelToggle({ current: ['A'], target: 'B', allowsMultiple: true })
    ).toEqual({ toAdd: ['B'], toRemove: [] });
  });

  test('multi: tapping a selected label removes it', () => {
    expect(
      planLabelToggle({ current: ['A', 'B'], target: 'A', allowsMultiple: true })
    ).toEqual({ toAdd: [], toRemove: ['A'] });
  });

  test('single: select first adds it', () => {
    expect(
      planLabelToggle({ current: [], target: 'A', allowsMultiple: false })
    ).toEqual({ toAdd: ['A'], toRemove: [] });
  });

  test('single: switching from A to B replaces silently', () => {
    expect(
      planLabelToggle({ current: ['A'], target: 'B', allowsMultiple: false })
    ).toEqual({ toAdd: ['B'], toRemove: ['A'] });
  });

  test('single: tapping the only selected clears it', () => {
    expect(
      planLabelToggle({ current: ['A'], target: 'A', allowsMultiple: false })
    ).toEqual({ toAdd: [], toRemove: ['A'] });
  });

  test('single: pathological multi-current is fully replaced', () => {
    // Defensive: if a bug ever leaves multiple radio rows, planning to toggle
    // a new one should remove all of them.
    expect(
      planLabelToggle({ current: ['A', 'B'], target: 'C', allowsMultiple: false })
    ).toEqual({ toAdd: ['C'], toRemove: ['A', 'B'] });
  });
});
