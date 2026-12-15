// Output Homogenization Eval measures LLM functional output diversity across eight prompt categories (A through H) under multiple sampling strategies.
// Reads Table 17 from the arXiv HTML paper using flatPaperTables, reporting unweighted mean number of functionally diverse responses across categories A through H per model and sampling strategy.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { flatPaperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2509.21267';
const r2 = (v: number) => Math.round(v * 100) / 100;
const leadNum = (s: string | undefined) => num((s ?? '').split('(')[0]);

const board: Leaderboard = {
  benchmark: 'output-homogenization-eval',
  url: 'https://arxiv.org/abs/2509.21267',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean number of functionally diverse responses (out of 5, higher is better) across task categories A through H from Table 17, separated by sampling strategy.',
  parts: {
    catA: 'Category A',
    catB: 'Category B',
    catC: 'Category C',
    catD: 'Category D',
    catE: 'Category E',
    catF: 'Category F',
    catG: 'Category G',
    catH: 'Category H',
  },
  aliases: {
    'claude-4-sonnet': 'claude-sonnet-4',
    'Llama-3.1-8B-Instruct': 'llama-3-1-8b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = flatPaperTables(html).map(grid).find(
      (t) => t[0]?.[0] === 'Model' && t[0]?.[1] === 'Sampling Strategy' && t[0]?.[2] === 'A' && t[0]?.[9] === 'H' && t.some((r) => r[0] === 'gpt-4o' && /^1\.57/.test(r[2] ?? '')),
    );
    if (!table) throw new Error('Output Homogenization Table 17 missing');
    const keys = ['catA', 'catB', 'catC', 'catD', 'catE', 'catF', 'catG', 'catH'];
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const rawModel = (r[0] ?? '').trim();
      const model = /^gemini-2\.5-flash$/i.test(rawModel) ? `${rawModel} (snapshot unspecified)` : rawModel;
      const setting = (r[1] ?? '').trim();
      const vals = keys.map((_, i) => leadNum(r[i + 2]));
      if (!model || vals.some((v) => v === undefined)) continue;
      const nums = vals as number[];
      const metrics: Record<string, number> = {};
      keys.forEach((k, i) => { metrics[k] = nums[i]; });
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score: r2(nums.reduce((a, b) => a + b, 0) / nums.length),
        metrics,
      });
    }
    return checked(rows, 35);
  },
};

export default board;
