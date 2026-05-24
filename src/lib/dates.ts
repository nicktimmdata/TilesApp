// Date helpers — local-TZ-aware bucketing for calendar-day arithmetic.
//
// CONTEXT.md §7 locks storage as UTC ISO instants (action_logs.actioned_at,
// items.created_at, goal.starts_at, etc.). That's the moment-in-time layer
// and stays UTC. This file is the CALENDAR-DAY layer: when the app asks
// "which day did this happen for the user", "which days belong to this
// month", "what's the user's today" — answers come from here.
//
// Why this exists: pre-S7.5, every day/week/month boundary computed via
// getUTC*. A log at 11pm local east of UTC drifted into tomorrow's UTC day
// and showed up as "missed today" + landed on the wrong Calendar cell.
// All helpers below use the runtime's local TZ via Date(getFullYear / etc.).
//
// Convention:
//   - Day key = `YYYY-MM-DD` in the user's local TZ.
//   - Day-start / day-end ISO = real UTC instants that bound that local day.
//     Always callable from SQLite WHERE clauses + `actioned_at` compares
//     correctly (UTC instant against UTC instant).
//
// Test policy: Jest pins `TZ=UTC` (jest.setup.js), so local==UTC in tests.
// Local-aware behavior is validated by on-device phone-smoke. If you add a
// TZ-specific test, gate it behind a separate runner config.

export function localDayKey(iso: string): string {
  const d = new Date(iso);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function localTodayKey(): string {
  return localDayKey(new Date().toISOString());
}

export function localDayStartIso(dayKey: string): string {
  const [y, m, d] = dayKey.split('-').map(Number);
  return new Date(y, m - 1, d, 0, 0, 0, 0).toISOString();
}

export function localDayEndIso(dayKey: string): string {
  const [y, m, d] = dayKey.split('-').map(Number);
  return new Date(y, m - 1, d, 23, 59, 59, 999).toISOString();
}

export function todayLocalMidnightISO(): string {
  return localDayStartIso(localTodayKey());
}

export function formatTime12h(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  let h = d.getHours();
  const m = d.getMinutes();
  const ampm = h >= 12 ? 'PM' : 'AM';
  h = h % 12;
  if (h === 0) h = 12;
  return `${h}:${m.toString().padStart(2, '0')} ${ampm}`;
}

export function formatDateTime12h(iso: string | Date): string {
  const d = typeof iso === 'string' ? new Date(iso) : iso;
  const month = d.toLocaleString('default', { month: 'short' });
  const day = d.getDate();
  return `${month} ${day} · ${formatTime12h(d)}`;
}
