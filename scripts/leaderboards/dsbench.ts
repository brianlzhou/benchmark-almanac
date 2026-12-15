// DSBench evaluates data science agents on realistic data analysis and Kaggle-style data modeling tasks.
// Reads Table 6 (Data modeling task success %) from the DSBench arXiv HTML paper, keeping RPG, cost, and inference time.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2409.07703';

const board: Leaderboard = {
  benchmark: 'dsbench',
  url: 'https://arxiv.org/abs/2409.07703',
  feed: FEED,
  static: 'paper',
  harnesses: 'system',
  terms: PAPER_TERMS,
  headline: 'Data modeling Task Success rate (%) from Table 6, with Relative Performance Gap (RPG), cost, and inference time.',
  aliases: {
    'Llama3-8b': 'llama-3-8b',
    'Llama3-70b': 'llama-3-70b',
  },
  stats: {
    rpg: { name: 'Relative Performance Gap', unit: '%', better: 'higher' },
    inferenceSeconds: { name: 'Inference time', unit: 'seconds', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = inlinePaperTables(html).find((t) => t[0]?.[0] === 'Framework' && t[0]?.[1] === 'Model' && t[0]?.some((c) => /Task Success/i.test(c)));
    if (!table) throw new Error('DSBench Table 6 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const harness = r[0]?.trim();
      const model = r[1]?.trim();
      const score = num(r[2]);
      if (!harness || !model || score === undefined) continue;
      const cost = num(r[3]);
      const infTime = num(r[4]);
      const rpg = num(r[5]);
      const metrics: Record<string, number> = {};
      if (rpg !== undefined) metrics.rpg = rpg;
      if (infTime !== undefined) metrics.inferenceSeconds = infTime;
      rows.push({
        model,
        harness,
        score,
        ...(cost !== undefined ? { cost } : {}),
        ...(Object.keys(metrics).length ? { metrics } : {}),
      });
    }
    return checked(rows, 6);
  },
};

export default board;
