// MMNeedle evaluates long-context multimodal LLMs on locating a described target image tile stitched into 2x2, 4x4, and 8x8 image grids.
// Reads Table 2 (M=1 setting) from the MMNeedle arXiv HTML paper, reporting the unweighted mean Exact accuracy (%) across 2x2, 4x4, and 8x8 stitching.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2406.11230';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'mmneedle',
  url: 'https://arxiv.org/abs/2406.11230',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean Exact localization accuracy (%) across 2x2, 4x4, and 8x8 stitched grids (M=1 setting) from Table 2, with mean Existence and Index accuracy in stats.',
  parts: {
    grid2x2: '2x2 Exact',
    grid4x4: '4x4 Exact',
    grid8x8: '8x8 Exact',
  },
  stats: {
    existenceMean: { name: 'Mean Existence accuracy', unit: '%', better: 'higher' },
    indexMean: { name: 'Mean Index accuracy', unit: '%', better: 'higher' },
  },
  aliases: {
    'Claude 3 Opus': 'claude-3-opus',
    'Gemini Pro 1.0': 'gemini-1-0-pro-vision',
    'GPT-4V': 'gpt-4v',
    'InstructBLIP-Vicuna-13B': 'instructblip-vicuna-13b',
    'InstructBLIP-Flan-T5-XXL': 'instructblip-flan-t5-xxl',
    'IDEFICS2-8B': 'idefics2-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find(
      (t) => t[0]?.[1] === 'Stitching' && t[1]?.[1] === 'Metrics' && t[1]?.includes('Exact') && t.some((r) => /Claude 3 Opus/.test(r[1] ?? '')),
    );
    if (!table) throw new Error('MMNeedle Table 2 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(2)) {
      const model = (r[1] ?? '').trim();
      const e2 = num(r[4]);
      const e4 = num(r[7]);
      const e8 = num(r[10]);
      if (!model || e2 === undefined || e4 === undefined || e8 === undefined) continue;
      const metrics: Record<string, number> = {
        grid2x2: e2,
        grid4x4: e4,
        grid8x8: e8,
      };
      const ex = [num(r[2]), num(r[5]), num(r[8])].filter((x): x is number => x !== undefined);
      const ix = [num(r[3]), num(r[6]), num(r[9])].filter((x): x is number => x !== undefined);
      if (ex.length === 3) metrics.existenceMean = r2((ex[0] + ex[1] + ex[2]) / 3);
      if (ix.length === 3) metrics.indexMean = r2((ix[0] + ix[1] + ix[2]) / 3);
      rows.push({
        model,
        ...(/^Open-Source Models$/i.test(r[0]?.trim()) ? { open: true } : {}),
        score: r2((e2 + e4 + e8) / 3),
        metrics,
      });
    }
    return checked(rows, 13);
  },
};

export default board;
