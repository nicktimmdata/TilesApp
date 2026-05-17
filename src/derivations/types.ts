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

export interface Derivation<T, Args extends unknown[] = []> {
  name: string;
  appliesTo: BehaviorName[]; // empty array = universal (applies to all items)
  dependsOn: DependsOn[];
  compute: (item: Item, ctx: DerivContext, ...args: Args) => Promise<T>;
}

// Q2 sprint-start lock: union semantics. Item matches if it has ANY listed
// behavior. Empty appliesTo = universal. Forward-planned gate before S6.9 to
// re-check; if intersection case surfaces, add requiresAll: true flag or
// re-litigate via /pm-decision-explore.
export function appliesUnion(
  item: Item,
  derivation: Derivation<unknown, unknown[]>
): boolean {
  if (derivation.appliesTo.length === 0) return true;
  return item.behaviors.some((b) => derivation.appliesTo.includes(b));
}

// Re-exports used by derivation files to keep the import surface tidy.
export type { BehaviorName, Item, JSONValue, ID };
