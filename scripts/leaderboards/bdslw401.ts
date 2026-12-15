// BdSLW401 evaluates Bangla Sign Language word recognition across 401 words captured from front and lateral viewpoints.
// Reads Table VII from the BdSLW401 arXiv HTML paper, converting Combined WER to Word Accuracy (100 - WER, %) so higher is better.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2503.02360';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'bdslw401',
  url: 'https://arxiv.org/abs/2503.02360',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Combined viewpoint Word Accuracy (100 minus WER, %) on BdSLW401 from Table VII, with Front and Lateral accuracy in parts and Combined WER in stats.',
  parts: {
    front: 'Front viewpoint accuracy',
    lateral: 'Lateral viewpoint accuracy',
  },
  stats: {
    combinedWer: { name: 'Combined WER', unit: '%', better: 'lower' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find(
      (t) => t[0]?.[0] === 'Method' && t[0]?.includes('Front (%)') && t[0]?.includes('Lateral (%)') && t[0]?.includes('Combined (%)'),
    );
    if (!table) throw new Error('BdSLW401 Table VII missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const method = (r[0] ?? '').trim();
      const frontWer = num(r[1]);
      const lateralWer = num(r[2]);
      const combinedWer = num(r[3]);
      if (!method || combinedWer === undefined) continue;
      const metrics: Record<string, number> = { combinedWer };
      if (frontWer !== undefined) metrics.front = r2(100 - frontWer);
      if (lateralWer !== undefined) metrics.lateral = r2(100 - lateralWer);
      rows.push({
        model: `Transformer (${method})`,
        score: r2(100 - combinedWer),
        metrics,
      });
    }
    return checked(rows, 3);
  },
};

export default board;
