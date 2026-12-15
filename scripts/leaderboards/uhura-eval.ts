// Uhura-Eval (arXiv:2410.21276, GPT-4o System Card Table 10): zero-shot reading comprehension accuracy (%)
// across newly written questions in Amharic, Hausa, and Yoruba for four OpenAI models.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';
import { inlinePaperTables } from '../lib/boards/arxiv-inline-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2410.21276';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'uhura-eval',
  static: 'paper',
  url: 'https://arxiv.org/abs/2410.21276',
  feed: FEED,
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean zero-shot accuracy (%) across Amharic, Hausa, and Yoruba on Uhura-Eval from Table 10 of the GPT-4o System Card.',
  parts: {
    amharic: 'Amharic',
    hausa: 'Hausa',
    yoruba: 'Yoruba',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const tbl = inlinePaperTables(html).find(
      (t) =>
        t.length === 5 &&
        t[0]?.length === 4 &&
        t[0]?.[0] === 'Model' &&
        /Amharic/i.test(t[0]?.[1] ?? '') &&
        /Hausa/i.test(t[0]?.[2] ?? '') &&
        /Yoruba/i.test(t[0]?.[3] ?? ''),
    );
    if (!tbl) throw new Error('Uhura-Eval Table 10 not found');
    const rows: LeaderboardRow[] = [];
    for (const r of tbl.slice(1)) {
      const model = (r[0] ?? '').replace(/^GPT 3\.5 Turbo$/i, 'GPT-3.5 Turbo').trim();
      const am = num(r[1]);
      const ha = num(r[2]);
      const yo = num(r[3]);
      if (!model || am === undefined || ha === undefined || yo === undefined) continue;
      rows.push({
        model,
        score: r2((am + ha + yo) / 3),
        metrics: { amharic: am, hausa: ha, yoruba: yo },
      });
    }
    return checked(rows, 4);
  },
};

export default board;
