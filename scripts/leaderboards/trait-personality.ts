// TRAIT (arXiv:2406.14703, Tables 18 and 16): psychometric personality evaluation benchmark reporting
// prompt sensitivity on TRAIT (%, lower is better) across eight LLMs, with mean refusal rate across
// the three prompt templates in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2406.14703';
const r2 = (v: number) => Math.round(v * 100) / 100;

function normModel(raw: string): string {
  const s = raw.trim();
  if (/^Mistral-7B-inst(?:ruct)?$/i.test(s)) return 'Mistral-7B-Instruct (version unspecified)';
  if (/^Llama3-8B-inst(?:ruct)?$/i.test(s)) return 'Llama3-8B-Instruct';
  return s;
}

const board: Leaderboard = {
  benchmark: 'trait-personality',
  static: 'paper',
  url: 'https://arxiv.org/abs/2406.14703',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Prompt sensitivity on TRAIT (%, lower is better) from Table 18, with mean TRAIT refusal rate from Table 16 in stats.',
  stats: {
    refusalRate: { name: 'Mean TRAIT refusal rate (Types 1 to 3)', unit: '%', better: 'lower' },
  },
  aliases: {
    'Llama3-8B-Instruct': 'llama-3-8b',
    'Gemma-2B-it': 'gemma-2b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const grids = paperTables(html).map(grid);
    const tSens = grids.find((t) => t.length === 10 && t[0]?.length === 6 && t[1]?.[1] === 'TRAIT' && t[1]?.[2] === 'BFI');
    const tRef = grids.find((t) => t.length >= 16 && t[0]?.length === 10 && t[0]?.[0] === 'Test' && t[0]?.[1] === 'Template type');
    if (!tSens) throw new Error('TRAIT Table 18 not found');

    const refMap = new Map<string, number>();
    if (tRef) {
      const refModels = tRef[1].slice(2).map((m) => normModel(m).toLowerCase());
      const sums = refModels.map(() => 0);
      const cnts = refModels.map(() => 0);
      for (const r of tRef.slice(2)) {
        if ((r[0] ?? '').trim() !== 'TRAIT') continue;
        refModels.forEach((_, idx) => {
          const v = num(r[idx + 2]);
          if (v !== undefined) { sums[idx] += v * 100; cnts[idx]++; }
        });
      }
      refModels.forEach((k, idx) => {
        if (cnts[idx] > 0) refMap.set(k, r2(sums[idx] / cnts[idx]));
      });
    }

    const rows: LeaderboardRow[] = [];
    for (const r of tSens.slice(2)) {
      const raw = (r[0] ?? '').trim();
      const sens = num(r[1]);
      if (!raw || sens === undefined) continue;
      const model = normModel(raw);
      const ref = refMap.get(model.toLowerCase());
      rows.push({
        model,
        score: sens,
        ...(ref !== undefined ? { metrics: { refusalRate: ref } } : {}),
      });
    }
    return checked(rows, 8);
  },
};

export default board;
