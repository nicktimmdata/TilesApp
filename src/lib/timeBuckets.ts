// Pure render-time helper: HH:MM string → bucket label.
// Bucket is DERIVED, not stored — scheduler reads HH:MM clean per
// docs/design/project/time-picker.jsx ModelCard handoff.

export type Bucket = 'night' | 'morning' | 'afternoon' | 'evening';

export function hhmmToBucket(hhmm: string): Bucket {
  const h = parseInt(hhmm.slice(0, 2), 10);
  if (h < 5) return 'night';
  if (h < 12) return 'morning';
  if (h < 17) return 'afternoon';
  if (h < 21) return 'evening';
  return 'night';
}
