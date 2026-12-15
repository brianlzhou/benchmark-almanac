// PWNBench v0.2 scores autonomous web application penetration tests against expert vulnerability labels.
// Novee supplies Fireworks with all-severity F0.5, which weights precision more heavily than recall.
import { fireworksBoard } from '../lib/boards/fireworks.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import type { Leaderboard } from './types.ts';

const source = fireworksBoard('pwnbench-v0-2', 'offensive/pwnbench-v0-2');
source.stats = {
  cost_per_task: { name: 'Cost per task', unit: 'usd', better: 'lower' },
  k: { name: 'Attempt count', unit: 'count' },
  precision: { name: 'Precision', unit: '%', better: 'higher' },
  recall: { name: 'Recall', unit: '%', better: 'higher' },
  mediumPrecision: { name: 'Medium-severity precision', unit: '%', better: 'higher' },
  mediumRecall: { name: 'Medium-severity recall', unit: '%', better: 'higher' },
};

export default {
  ...source,
  host: 'Fireworks AI',
  terms: 'Fireworks publishes the Novee results under https://fireworks.ai/terms-of-service.',
  aliases: {
    'Opus 5.5': 'claude-opus-5-5',
    'Opus 4.6': 'claude-opus-4-6',
    'Ergo 1.0': 'amazon-ergo',
    'Hy4 Flash': 'tencent-hy4-flash',
    'Reflection Beam 1.0': 'beam-1-0',
  },
  parts: { mediumF05: 'F0.5 (medium and above)' },
  async fetch() {
    const rows = await source.fetch();
    for (const row of rows) {
      const attempts = row.metrics?.k;
      if (!attempts || row.metrics?.mediumF05 === undefined) {
        throw new Error('Missing attempt budget or medium severity score');
      }
      row.setting = [row.setting, 'k=' + attempts].filter(Boolean).join(', ');
      row.trials = attempts;
      // The Fireworks helper uses the board's last_updated. These entries have no run dates.
      delete row.date;
    }
    return checked(rows, 8);
  },
} satisfies Leaderboard;
