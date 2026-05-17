// Programmatic catalog of derivations (dec-0013 Part 1 — registry pattern).
// Adding a derivation = (1) create src/derivations/{name}.ts exporting a
// Derivation<T, Args>, (2) import + add one line below. No external manifest.

import type { Derivation } from './types';
import { lastLogged } from './lastLogged';
import { done } from './done';
import { effectiveConfig } from './effectiveConfig';
import { effectiveProperty } from './effectiveProperty';
import { parentActiveOn } from './parentActiveOn';
import { effectiveOccurrences } from './effectiveOccurrences';
import { periodCount } from './periodCount';

// S6.8 first citizens (7). Deferred to S6.9+: windowClosed, targetReached,
// isPaused. Deferred to S7: goalMet, cycleWindow, listCompletion*,
// softDueHint, defaultVsExplicitRate.
export const catalog: Record<string, Derivation<unknown, unknown[]>> = {
  lastLogged: lastLogged as Derivation<unknown, unknown[]>,
  done: done as Derivation<unknown, unknown[]>,
  effectiveConfig: effectiveConfig as Derivation<unknown, unknown[]>,
  effectiveProperty: effectiveProperty as Derivation<unknown, unknown[]>,
  parentActiveOn: parentActiveOn as Derivation<unknown, unknown[]>,
  effectiveOccurrences: effectiveOccurrences as Derivation<unknown, unknown[]>,
  periodCount: periodCount as Derivation<unknown, unknown[]>,
};

export type CatalogKey = keyof typeof catalog;
