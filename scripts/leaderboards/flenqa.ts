// FLenQA evaluates LLM deductive reasoning over texts padded to varying input lengths across MonoRel, PIR, and Ruletaker*.
// Reads Table 1 (minimal 250-token baseline accuracy) from the arXiv HTML paper, reporting the unweighted mean (%) across the three tasks.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2402.14848';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'flenqa',
  url: 'https://arxiv.org/abs/2402.14848',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Plain mean of minimal-length (250-token) accuracy (%) across MonoRel, PIR, and Ruletaker* from Table 1, separated by Direct and CoT prompting.',
  parts: {
    monorel: 'MonoRel',
    pir: 'PIR',
    ruletaker: 'Ruletaker*',
  },
  aliases: {
    'Mixtral 8x7B': 'mixtral-8x7b',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find((t) => t[0]?.[0] === 'Model' && t[0]?.includes('MonoRel') && t[0]?.includes('PIR'));
    if (!table) throw new Error('FLenQA Table 1 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      let model = (r[0] ?? '').trim();
      const setting = (r[1] ?? '').trim();
      const m = num(r[2]);
      const p = num(r[3]);
      const rt = num(r[4]);
      if (!model || m === undefined || p === undefined || rt === undefined) continue;
      if (model === 'GPT4') model = 'GPT-4';
      const monorel = r2(m * 100);
      const pir = r2(p * 100);
      const ruletaker = r2(rt * 100);
      const score = r2((monorel + pir + ruletaker) / 3);
      rows.push({
        model,
        ...(setting ? { setting } : {}),
        score,
        metrics: { monorel, pir, ruletaker },
      });
    }
    return checked(rows, 10);
  },
};

export default board;
