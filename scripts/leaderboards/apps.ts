// APPS evaluates Python code generation across introductory, interview, and competition programming problems.
// Reads Table 2 (Top-1) and Table 5 (Top-5) from the APPS arXiv HTML paper, using Strict Accuracy Average (%) as headline.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml, PAPER_TERMS } from '../lib/boards/arxiv-throttled.ts';
import { paperTables, grid, checked } from '../lib/boards/arxiv-span-tables.ts';
import { num } from '../lib/html.ts';

const FEED = 'https://arxiv.org/html/2105.09938';

const board: Leaderboard = {
  benchmark: 'apps',
  url: 'https://arxiv.org/abs/2105.09938',
  feed: FEED,
  static: 'paper',
  terms: PAPER_TERMS,
  aliases: {
    'GPT-3 175B': 'gpt-3-175b-davinci',
  },
  parts: {
    introductory: 'Introductory',
    interview: 'Interview',
    competition: 'Competition',
  },
  stats: {
    testCaseAvg: { name: 'Test case average', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const all = paperTables(html).map(grid);
    const top1 = all.find((t) => t[0]?.includes('Strict Accuracy') && !t[0]?.some((c) => /Top-5/i.test(c)));
    const top5 = all.find((t) => t[0]?.some((c) => /Top-5 Strict Accuracy/i.test(c)));
    if (!top1) throw new Error('APPS Table 2 missing');
    const rows: LeaderboardRow[] = [];
    const parseTable = (t: string[][], setting: string) => {
      for (const r of t.slice(2)) {
        const model = r[0]?.trim();
        const score = num(r[8]);
        if (!model || score === undefined) continue;
        const metrics: Record<string, number> = {};
        const tc = num(r[4]); if (tc !== undefined) metrics.testCaseAvg = tc;
        const intro = num(r[5]); if (intro !== undefined) metrics.introductory = intro;
        const inter = num(r[6]); if (inter !== undefined) metrics.interview = inter;
        const comp = num(r[7]); if (comp !== undefined) metrics.competition = comp;
        rows.push({ model, setting, score, metrics });
      }
    };
    parseTable(top1, 'Top-1');
    if (top5) parseTable(top5, 'Top-5');
    return checked(rows, 4);
  },
};

export default board;
