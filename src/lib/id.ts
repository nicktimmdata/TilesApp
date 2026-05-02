import * as Crypto from 'expo-crypto';

// UUID v4 for every primary key. Centralized so future-you can swap the impl
// in one place (e.g. a deterministic generator for tests). See CONTEXT.md §7.
export function newId(): string {
  return Crypto.randomUUID();
}
