// The source reports no overall score. The headline is the plain mean accuracy (%) across the 4 physical domains (Rope, Fluid, Cloth, Ball), computed by this importer.
// Reads Table 2 from the ContPhy arXiv HTML paper, skipping Random (RND), Frequency (FRQ), and Human columns.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2402.06119';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'contphy',
  url: 'https://arxiv.org/abs/2402.06119',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'The paper reports per-scenario and per-question accuracies without an aggregate column, so this is the plain mean across Rope, Fluid, Cloth, and Ball domain means.',
  parts: {
    rope: 'Rope',
    fluid: 'Fluid',
    cloth: 'Cloth',
    ball: 'Ball',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find((t) => t[0]?.[0] === 'Subset' && t[1]?.includes('GPT-4V') && t[1]?.includes('ContPRO'));
    if (!table) throw new Error('ContPhy Table 2 missing');
    const rows: LeaderboardRow[] = [];
    for (let col = 2; col < table[1].length; col++) {
      const model = table[1][col]?.trim();
      if (!model || /^(?:RND|FRQ|Human)$/i.test(model)) continue;
      const byDom: Record<string, number[]> = { rope: [], fluid: [], cloth: [], ball: [] };
      for (const r of table.slice(2)) {
        const dom = (r[0] ?? '').trim().toLowerCase();
        const v = num(r[col]);
        if (dom in byDom && v !== undefined) byDom[dom].push(v);
      }
      const domMeans = Object.fromEntries(
        Object.entries(byDom).map(([k, vals]) => [k, vals.length ? r2(vals.reduce((a, b) => a + b, 0) / vals.length) : undefined])
      );
      if (Object.values(domMeans).some((v) => v === undefined)) continue;
      const score = r2(((domMeans.rope! + domMeans.fluid! + domMeans.cloth! + domMeans.ball!) / 4));
      rows.push({
        model,
        score,
        metrics: domMeans as Record<string, number>,
      });
    }
    return checked(rows, 10);
  },
};

export default board;
