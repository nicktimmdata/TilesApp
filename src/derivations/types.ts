import type { BehaviorName, Item, JSONValue, ID } from '../types';

// Source tables a derivation reads from. Declared per-derivation so future
// invalidation / re-derivation tooling (S6.10+) can know which writes
// invalidate which derivations without re-deriving from scratch.
export type DependsOn =
  | 'action_logs'
  | 'item_properties'
  | 'items'
  | 'item_memberships'
  | 'behavior_config'
  | 'property_defs';

// Minimal DB surface derivations need — read-only subset of the expo-sqlite
// async API. Production passes the real expo-sqlite handle; tests pass
// betterSqliteAsExpoApiAdapter(db) from src/db/__tests__/testDbHelper.ts.
export interface DbHandle {
  getFirstAsync: <T>(sql: string, ...params: unknown[]) => Promise<T | null>;
  getAllAsync: <T>(sql: string, ...params: unknown[]) => Promise<T[]>;
}

export interface DerivContext {
  db: DbHandle;
  // Optional "as-of" date for time-dependent derivations (parentActiveOn,
  // periodCount, effectiveOccurrences). ISO 8601 string. Defaults to now().
  asof?: string;
}

// Shape-union dispatch (dec-0013 amendment 2026-05-17, S6.10 lock):
// - bare array = union (item matches if it has ANY listed behavior). Empty = universal.
// - { all: [...] } = intersection (item matches only if it has ALL listed behaviors).
//   `all: []` is degenerate; treat as universal (no constraint).
export type AppliesTo = BehaviorName[] | { all: BehaviorName[] };

export interface Derivation<T, Args extends unknown[] = []> {
  name: string;
  appliesTo: AppliesTo;
  dependsOn: DependsOn[];
  compute: (item: Item, ctx: DerivContext, ...args: Args) => Promise<T>;
}

export function appliesGate(
  item: Item,
  derivation: Derivation<unknown, unknown[]>
): boolean {
  const gate = derivation.appliesTo;
  if (Array.isArray(gate)) {
    if (gate.length === 0) return true;
    return item.behaviors.some((b) => gate.includes(b));
  }
  if (gate.all.length === 0) return true;
  return gate.all.every((b) => item.behaviors.includes(b));
}

// Re-exports used by derivation files to keep the import surface tidy.
export type { BehaviorName, Item, JSONValue, ID };
