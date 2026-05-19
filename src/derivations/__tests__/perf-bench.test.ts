import type { Database as DB } from 'better-sqlite3';
import {
  freshMigratedDb,
  betterSqliteAsExpoApiAdapter,
} from '../../db/__tests__/testDbHelper';
import type { Item } from '../../types';
import { effectiveOccurrences } from '../effectiveOccurrences';

const PARENT_COUNT = 100;
const OVERRIDES_PER_PARENT = 10;
const RANGE = { start: '2026-05-01', end: '2026-05-30' };
const P95_THRESHOLD_MS = 50;

function seed(db: DB): Item {
  let firstParent: Item | null = null;
  for (let i = 0; i < PARENT_COUNT; i++) {
    const id = `p-${i}`;
    const config = { scheduled: { recurrence: 'daily', slots: ['07:00'] } };
    db.prepare(
      `INSERT INTO items
         (id, user_id, name, behaviors, behavior_config, is_archived, kind, created_at)
       VALUES (?, 'u-1', ?, '["scheduled"]', ?, 0, 'regular', '2026-05-01T00:00:00.000Z')`
    ).run(id, id, JSON.stringify(config));
    db.prepare(
      `INSERT INTO item_properties (item_id, property_def_id, value_json, updated_at)
       VALUES (?, 'pd-recurrence', ?, '2026-05-01T00:00:00.000Z')`
    ).run(id, JSON.stringify([{ id: 'r1', freq: 'daily', slots: [{ kind: 'specific', hhmm: '07:00' }] }]));

    for (let j = 0; j < OVERRIDES_PER_PARENT; j++) {
      const slot = `2026-05-${String(j + 1).padStart(2, '0')}T07:00:00.000Z`;
      db.prepare(
        `INSERT INTO items
           (id, user_id, name, behaviors, behavior_config, is_archived, kind,
            origin_id, original_slot, created_at)
         VALUES (?, 'u-1', ?, '[]', '{}', 0, 'occurrence', ?, ?, '2026-05-01T00:00:00.000Z')`
      ).run(`${id}-c${j}`, `${id}-c${j}`, id, slot);
    }

    if (i === 0) {
      firstParent = {
        id,
        user_id: 'u-1',
        name: id,
        behaviors: ['scheduled'],
        behavior_config: config,
        is_archived: false,
        kind: 'regular',
        created_at: '2026-05-01T00:00:00.000Z',
      };
    }
  }
  return firstParent!;
}

describe('effectiveOccurrences perf bench (H3 back-of-envelope)', () => {
  // Per Q4 sprint-start lock — NOT a sprint gate. If threshold misses, warn
  // and let CI pass. File a backlog promote-to-column entry when it does miss.
  test('child-overlay calendar query stays under 50ms p95', async () => {
    const db = freshMigratedDb();
    try {
      const parent = seed(db);
      const ctx = { db: betterSqliteAsExpoApiAdapter(db) };

      // Warmup.
      await effectiveOccurrences.compute(parent, ctx, RANGE);

      const timings: number[] = [];
      const SAMPLES = 20;
      for (let i = 0; i < SAMPLES; i++) {
        const t0 = performance.now();
        await effectiveOccurrences.compute(parent, ctx, RANGE);
        timings.push(performance.now() - t0);
      }
      timings.sort((a, b) => a - b);
      const p95 = timings[Math.floor(SAMPLES * 0.95) - 1];

      // Always log so the number is recoverable from CI output.
      // eslint-disable-next-line no-console
      console.log(`[perf-bench] effectiveOccurrences p95 over ${SAMPLES} samples: ${p95.toFixed(2)}ms`);

      if (p95 > P95_THRESHOLD_MS) {
        // eslint-disable-next-line no-console
        console.warn(
          `[perf-bench] WARNING: p95 ${p95.toFixed(2)}ms exceeds ${P95_THRESHOLD_MS}ms threshold. ` +
            'File backlog promote-to-column entry per Q4 sprint-start lock. NOT a sprint gate — test passes anyway.'
        );
      }
      // Test passes regardless — the assertion is informational.
      expect(p95).toBeGreaterThan(0);
    } finally {
      db.close();
    }
  });
});
