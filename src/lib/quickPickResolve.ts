// Pure save-time resolver: token → ISO 8601 UTC.
// `now` is injectable for test determinism. Production callers pass `new Date()`.
// Tokens come from CreateItem REMINDER_QUICK + DEADLINE_QUICK arrays.

export type QuickPickToken =
  | 'in15'
  | 'in1h'
  | 'tonight'
  | 'tomorrow'
  | 'today'
  | 'this-week';

export function quickPickResolve(token: QuickPickToken, now: Date): string {
  const t = now.getTime();
  switch (token) {
    case 'in15':
      return new Date(t + 15 * 60_000).toISOString();
    case 'in1h':
      return new Date(t + 60 * 60_000).toISOString();
    case 'tonight':
      return atTimeUTC(now, 20, 0, 0);
    case 'tomorrow':
      return atTimeUTC(addDays(now, 1), 9, 0, 0);
    case 'today':
      return atTimeUTC(now, 23, 59, 0);
    case 'this-week': {
      const dow = now.getUTCDay();
      const daysUntilSun = (7 - dow) % 7 || 7;
      return atTimeUTC(addDays(now, daysUntilSun), 23, 59, 0);
    }
  }
}

function atTimeUTC(d: Date, h: number, m: number, s: number): string {
  return new Date(Date.UTC(
    d.getUTCFullYear(),
    d.getUTCMonth(),
    d.getUTCDate(),
    h, m, s, 0
  )).toISOString();
}

function addDays(d: Date, n: number): Date {
  return new Date(d.getTime() + n * 86_400_000);
}
