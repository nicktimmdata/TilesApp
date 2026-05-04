// Cycle detection for item_memberships (CONTEXT.md §3 #3, §4).
//
// Memberships are a directed graph: parent_id contains child_id. Adding edge
// (parent → child) creates a cycle iff `child` is already an ancestor of
// `parent` — i.e., walking up from `parent` through getParents() reaches
// `child`. BFS, O(V+E) bounded by the reachable ancestor subgraph.
//
// Pure function: takes an injected `getParents` so tests can run against an
// in-memory graph (no SQLite shim needed). The DAO wires the SQL version.

import type { ID } from '../types';

export type GetParents = (id: ID) => Promise<ID[]>;

export async function wouldCreateCycle(
  parentId: ID,
  childId: ID,
  getParents: GetParents
): Promise<boolean> {
  // Self-loop is a degenerate 1-cycle; the BFS below catches it on the
  // first step, but checking up front documents the intent.
  if (parentId === childId) return true;

  const visited = new Set<ID>();
  const queue: ID[] = [parentId];

  while (queue.length > 0) {
    const current = queue.shift()!;
    if (current === childId) return true;
    if (visited.has(current)) continue;
    visited.add(current);
    const parents = await getParents(current);
    for (const p of parents) {
      if (!visited.has(p)) queue.push(p);
    }
  }
  return false;
}
