import { wouldCreateCycle, type GetParents } from './cycleCheck';

// Build a getParents from an adjacency map: parents[childId] = [parentIds].
function makeGetParents(parents: Record<string, string[]>): GetParents {
  return async (id) => parents[id] ?? [];
}

describe('wouldCreateCycle', () => {
  test('self-loop is a cycle', async () => {
    const getParents = makeGetParents({});
    expect(await wouldCreateCycle('A', 'A', getParents)).toBe(true);
  });

  test('empty graph: no cycle for any non-self edge', async () => {
    const getParents = makeGetParents({});
    expect(await wouldCreateCycle('A', 'B', getParents)).toBe(false);
  });

  test('direct 2-cycle: A contains B, adding B→A is a cycle', async () => {
    // Existing edge A→B means B's parents include A.
    const getParents = makeGetParents({ B: ['A'] });
    expect(await wouldCreateCycle('B', 'A', getParents)).toBe(true);
  });

  test('indirect 3-cycle: A→B→C, adding C→A is a cycle', async () => {
    const getParents = makeGetParents({ B: ['A'], C: ['B'] });
    expect(await wouldCreateCycle('C', 'A', getParents)).toBe(true);
  });

  test('diamond: shared ancestor does not produce a cycle', async () => {
    // A→B, A→C, B→D, C→D — adding (D, X) for some X not in ancestry is fine.
    const getParents = makeGetParents({
      B: ['A'],
      C: ['A'],
      D: ['B', 'C'],
    });
    expect(await wouldCreateCycle('D', 'E', getParents)).toBe(false);
  });

  test('diamond: closing back to root is a cycle', async () => {
    // A→B, A→C, B→D, C→D — adding D→A would loop back through B and C.
    const getParents = makeGetParents({
      B: ['A'],
      C: ['A'],
      D: ['B', 'C'],
    });
    expect(await wouldCreateCycle('D', 'A', getParents)).toBe(true);
  });

  test('disjoint subgraphs: no cycle', async () => {
    const getParents = makeGetParents({ B: ['A'], Y: ['X'] });
    expect(await wouldCreateCycle('B', 'X', getParents)).toBe(false);
  });

  test('siblings: adding edge between sibling lists is fine', async () => {
    // A→B, A→C — adding B→C is fine (C is not an ancestor of B).
    const getParents = makeGetParents({ B: ['A'], C: ['A'] });
    expect(await wouldCreateCycle('B', 'C', getParents)).toBe(false);
  });

  test('handles cycle in source data without infinite loop', async () => {
    // Defensive: if data is already corrupt (X→Y→X), the visited set prevents
    // an infinite walk. The function should still terminate.
    const getParents = makeGetParents({ X: ['Y'], Y: ['X'] });
    // Not asking about X or Y as the proposed child — just making sure we
    // don't hang while traversing them.
    expect(await wouldCreateCycle('X', 'Z', getParents)).toBe(false);
  });

  test('deduplicates parent ids returned by getParents', async () => {
    // Pathological getParents that returns dupes — visited set should still
    // prevent re-queuing.
    const getParents: GetParents = async (id) => (id === 'B' ? ['A', 'A'] : []);
    expect(await wouldCreateCycle('B', 'C', getParents)).toBe(false);
  });
});
