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
import { goalMet } from './goalMet';
import { goalProgressPct } from './goalProgressPct';
import { currentStreak } from './currentStreak';
import { goalsOverdue } from './goalsOverdue';

// S6.8 first citizens (7) + S7 (4) = 11. attendancePct is a query helper in
// lib/, NOT a registered derivation per dec-0013 §Q3 lock 2026-05-20.
export const catalog: Record<string, Derivation<unknown, unknown[]>> = {
  lastLogged: lastLogged as Derivation<unknown, unknown[]>,
  done: done as Derivation<unknown, unknown[]>,
  effectiveConfig: effectiveConfig as Derivation<unknown, unknown[]>,
  effectiveProperty: effectiveProperty as Derivation<unknown, unknown[]>,
  parentActiveOn: parentActiveOn as Derivation<unknown, unknown[]>,
  effectiveOccurrences: effectiveOccurrences as Derivation<unknown, unknown[]>,
  periodCount: periodCount as Derivation<unknown, unknown[]>,
  goalMet: goalMet as Derivation<unknown, unknown[]>,
  goalProgressPct: goalProgressPct as Derivation<unknown, unknown[]>,
  currentStreak: currentStreak as Derivation<unknown, unknown[]>,
  goalsOverdue: goalsOverdue as Derivation<unknown, unknown[]>,
};

export type CatalogKey = keyof typeof catalog;
