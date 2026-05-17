// Programmatic catalog of derivations (dec-0013 Part 1 — registry pattern).
// Adding a derivation = (1) create src/derivations/{name}.ts exporting a
// Derivation<T, Args>, (2) import + add one line below. No external manifest.
//
// Catalog populates as Tasks 3-10 of the S6.8 plan land each derivation.

import type { Derivation } from './types';

// Tasks 3-10 will append entries here.
export const catalog: Record<string, Derivation<unknown, unknown[]>> = {};

export type CatalogKey = keyof typeof catalog;
