import type { BehaviorName, Item } from '../types';

// First non-countable behavior, fallback to behaviors[0].
// Countable is treated as a modifier — when paired with another behavior, that
// other one drives the primary surface (hue, default action). When countable
// is the only behavior, it's the primary.
export function primaryBehavior(item: Item): BehaviorName | undefined {
  return item.behaviors.find((b) => b !== 'countable') ?? item.behaviors[0];
}
