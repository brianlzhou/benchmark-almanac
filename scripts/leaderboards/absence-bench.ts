// AbsenceBench (University of Chicago and Stanford University, arXiv:2506.11440): long-context omission detection
// across poetry, numerical sequences, and GitHub pull requests. Reads Table 3 (Micro F1 %) from arXiv HTML.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { PAPER_TERMS, numberCell, paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { checked, grid, paperTables } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://arxiv.org/html/2506.11440';

const board: Leaderboard = {
  benchmark: 'absence-bench',
  static: 'paper',
  url: 'https://arxiv.org/abs/2506.11440',
  feed: `${FEED} (Table 3)`,
  terms: PAPER_TERMS,
  aliases: {
    'Qwen3-235B': 'qwen3-235b-a22b',
    'Mixtral-8x7B-Instruct': 'mixtral-8x7b-instruct-v0-1',
  },
  parts: {
    poetry: 'Poetry',
    numericalSequences: 'Numerical sequences',
    githubPrs: 'GitHub PRs',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const html = await paperHtml(FEED);
    const ts = paperTables(html).map(grid);
    const main = ts.find(
      (t) =>
        t.length >= 14 &&
        t[0]?.[0] === 'Models' &&
        t[0]?.[1] === 'Poetry' &&
        t[0]?.[4] === 'Average',
    );
    if (!main) throw new Error('AbsenceBench Table 3 not found');

    const rows: LeaderboardRow[] = [];
    for (const r of main.slice(1)) {
      const raw = r[0]?.trim();
      if (!raw || !r[4]) continue;
      const reasoning = raw.endsWith('*');
      const model = raw.replace(/\*$/, '').trim();
      rows.push({
        model,
        ...(reasoning ? { setting: 'Inference-time reasoning' } : {}),
        score: numberCell(r[4]),
        metrics: {
          poetry: numberCell(r[1]),
          numericalSequences: numberCell(r[2]),
          githubPrs: numberCell(r[3]),
        },
      });
    }
    return checked(rows, 14);
  },
};

export default board;
