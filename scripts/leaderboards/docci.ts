// DOCCI evaluates fine-grained image-to-text captioning and text-to-image generation on 15,000 richly annotated photographs.
// Reads Table 4 (Image-to-Text test set performance) from the DOCCI arXiv HTML paper, using CIDEr score as headline with BLEU@4, ROUGE-L, and METEOR in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2404.19753';

const board: Leaderboard = {
  benchmark: 'docci',
  url: 'https://arxiv.org/abs/2404.19753',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'CIDEr score on the DOCCI image-to-text test set from Table 4, with BLEU@4, ROUGE-L, and METEOR in stats.',
  aliases: {
    'LLaVA-1.5 7B': 'llava-v1-5-7b',
  },
  stats: {
    bleu4: { name: 'BLEU@4', unit: 'score', better: 'higher' },
    rougeL: { name: 'ROUGE-L', unit: 'score', better: 'higher' },
    meteor: { name: 'METEOR', unit: 'score', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find((t) => t[0]?.[0] === 'Model' && t[0]?.includes('CIDEr') && t[0]?.includes('BLEU@4'));
    if (!table) throw new Error('DOCCI Table 4 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const model = r[0]?.trim();
      const setting = r[1]?.trim() || undefined;
      const cider = num(r[5]);
      if (!model || cider === undefined) continue;
      const metrics: Record<string, number> = {};
      const bleu4 = num(r[2]); if (bleu4 !== undefined) metrics.bleu4 = bleu4;
      const rougeL = num(r[3]); if (rougeL !== undefined) metrics.rougeL = rougeL;
      const meteor = num(r[4]); if (meteor !== undefined) metrics.meteor = meteor;
      rows.push({ model, setting, score: cider, metrics });
    }
    return checked(rows, 4);
  },
};

export default board;
