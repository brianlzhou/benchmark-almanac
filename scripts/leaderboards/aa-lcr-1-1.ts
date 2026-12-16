// AA-LCR 1.1 on Kaggle Benchmarks, read through Kaggle's documented public leaderboard endpoint with the helper in
// kaggle-game-arena.ts. Artificial Analysis published the benchmark on Kaggle, and Kaggle runs the models on its own
// platform, three tries per question. The almanac still takes no scores from Artificial Analysis's site or API. The
// user chose on 2026-11-26 to read this Kaggle board. Kaggle renamed "(Overall)" to "Overall Score". The fraction is shown as
// a percentage.
import type { Leaderboard } from './types.ts';
import { KAGGLE_TERMS, kaggleFeed, kaggleRows } from './kaggle-game-arena.ts';

const tasks = Array.from({ length: 100 }, (_, i) => {
  const n = String(i + 1).padStart(3, '0');
  return ['aaLcrTask' + n, n] as const;
});

const board: Leaderboard = {
  benchmark: 'aa-lcr-1-1',
  url: 'https://www.kaggle.com/benchmarks/artificial-analysis/aa-lcr',
  feed: kaggleFeed('artificial-analysis', 'aa-lcr'),
  terms: KAGGLE_TERMS,
  parts: Object.fromEntries(tasks.map(([key, n]) => [key, 'Task ' + n])),
  async fetch() {
    const rows = await kaggleRows('artificial-analysis', 'aa-lcr', ['Overall Score', '(Overall)'], 100,
      Object.fromEntries(tasks.map(([key, n]) => [key, { task: 'aa-lcr/task-' + n, scale: 100, interval: true }])));
    if (!rows.length) throw new Error('AA-LCR returned no rows');
    for (const row of rows) {
      const values = tasks.map(([key]) => row.metrics?.[key] ?? NaN);
      if (!row.date || !/^\d{4}-\d{2}-\d{2}$/.test(row.date) ||
          !values.every(v => Number.isFinite(v) && v >= 0 && v <= 100)) {
        throw new Error('AA-LCR requires an overall date and 100 task results per model');
      }
      // Validate the published result against its components. Keep the published value.
      if (Math.abs(values.reduce((a, b) => a + b, 0) / 100 - row.score) > 1e-8) {
        throw new Error('AA-LCR overall disagrees with its 100 tasks');
      }
    }
    return rows;
  },
};
export default board;
