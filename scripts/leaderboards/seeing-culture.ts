import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { jsonAfter } from '../lib/html.ts';
import { guardSnapshot } from '../lib/boards/lb-w3-webb-utils.ts';

const URL = 'https://seeingculture-benchmark.github.io/';
const FEED = 'https://seeingculture-benchmark.github.io/data/leaderboard.js';

interface SeeingCultureEntry {
  model: string;
  group?: string;
  t1_acc?: number | null;
  t1_miou?: number | null;
  t2_acc?: number | null;
  t2_miou?: number | null;
  t3_acc?: number | null;
  t3_miou?: number | null;
  acc?: number | null;
  miou?: number | null;
}

const board: Leaderboard = {
  benchmark: 'seeing-culture',
  url: URL,
  feed: FEED,
  terms: 'The benchmark authors publish this public leaderboard on GitHub Pages under their repository and site terms.',
  aliases: {
    'GPT-o3': 'o3',
    'MiniCPM-2.6': 'minicpm-v-2-6',
  },
  parts: {
    t1_acc: { name: 'Tier 1 Accuracy', group: 'Tier' },
    t2_acc: { name: 'Tier 2 Accuracy', group: 'Tier' },
    t3_acc: { name: 'Tier 3 Accuracy', group: 'Tier' },
  },
  stats: {
    miou: { name: 'Overall Grounding mIoU', unit: '%', better: 'higher' },
    t1_miou: { name: 'Tier 1 Grounding mIoU', unit: '%', better: 'higher' },
    t2_miou: { name: 'Tier 2 Grounding mIoU', unit: '%', better: 'higher' },
    t3_miou: { name: 'Tier 3 Grounding mIoU', unit: '%', better: 'higher' },
  },
  async fetch() {
    const js = await fetchText(FEED);
    const data = jsonAfter<SeeingCultureEntry[]>(js, 'scb_leaderboard =');
    const rows: LeaderboardRow[] = [];

    for (const r of data) {
      if (!r.model || typeof r.acc !== 'number') continue;
      const metrics: Record<string, number> = {};
      for (const k of ['t1_acc', 't2_acc', 't3_acc', 'miou', 't1_miou', 't2_miou', 't3_miou'] as const) {
        if (typeof r[k] === 'number') metrics[k] = r[k]!;
      }

      const row: LeaderboardRow = {
        model: guardSnapshot(r.model.trim()),
        score: r.acc,
        metrics,
      };
      if (r.group === 'Open') row.open = true;
      else if (r.group === 'Closed') row.open = false;
      rows.push(row);
    }
    if (!rows.length) throw new Error('No Seeing Culture rows parsed');
    return rows;
  },
};

export default board;
