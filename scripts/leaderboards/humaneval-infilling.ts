// HumanEval Infilling evaluates code models on filling masked single-line, multi-line, and random spans in HumanEval functions.
// Reads Table 4 from the OpenAI FIM arXiv HTML paper, reporting unweighted mean pass@1 (%) of single-line and multi-line infilling with random-span infilling in stats.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2207.14255';
const r2 = (v: number) => Math.round(v * 100) / 100;

const board: Leaderboard = {
  benchmark: 'humaneval-infilling',
  url: 'https://arxiv.org/abs/2207.14255',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  headline: 'Plain unweighted mean of Single-line and Multi-line infilling pass rate (%) from Table 4, with Random span infilling in stats.',
  parts: {
    singleLine: 'Single-line infilling',
    multiLine: 'Multi-line infilling',
  },
  stats: {
    randomSpan: { name: 'Random span infilling', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const table = paperTables(html).map(grid).find(
      (t) => t[0]?.[0] === 'Model' && t[0]?.some((c) => /Single-line/i.test(c)) && t[0]?.some((c) => /Random span/i.test(c)),
    );
    if (!table) throw new Error('HumanEval Infilling Table 4 missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const model = (r[0] ?? '').trim();
      const s1 = num(r[1]);
      const ml = num(r[2]);
      const rs = num(r[3]);
      if (!model || s1 === undefined || ml === undefined) continue;
      const singleLine = r2(s1 * 100);
      const multiLine = r2(ml * 100);
      const metrics: Record<string, number> = { singleLine, multiLine };
      if (rs !== undefined) metrics.randomSpan = r2(rs * 100);
      rows.push({
        model,
        score: r2((singleLine + multiLine) / 2),
        metrics,
      });
    }
    return checked(rows, 4);
  },
};

export default board;
