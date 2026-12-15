// MJ-Bench-Video tests video preference judging across 1,085 video pairs.
// Reads the Overall Video Preference Evaluation table from the official aiming-lab/MJ-Video README, using Tie-aware accuracy (%) as headline.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://raw.githubusercontent.com/aiming-lab/MJ-Video/main/README.md';

const board: Leaderboard = {
  benchmark: 'mj-bench-video',
  url: 'https://github.com/aiming-lab/MJ-Video',
  feed: FEED,
  static: 'paper',
  terms: 'Public evaluation table published by the authors in the aiming-lab/MJ-Video repository on GitHub.',
  headline: 'Uses MJ-BENCH-VIDEO Tie-aware preference accuracy (%) from the Overall Video Preference Evaluation table, with Strict accuracy in metrics.',
  stats: {
    strict: { name: 'Strict accuracy', unit: '%', better: 'higher' },
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const table = markdownTables(md).find((t) => t[0]?.some((h) => /MJ-BENCH-VIDEO\s*\(Strict\)/i.test(h)));
    if (!table) throw new Error('MJ-Bench-Video overall evaluation table missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const model = r[0]?.replace(/_/g, '').trim();
      const strict = num(r[1]?.replace(/_/g, ''));
      const tieAware = num(r[2]?.replace(/_/g, ''));
      if (!model || tieAware === undefined) continue;
      rows.push({
        model,
        score: tieAware,
        ...(strict !== undefined ? { metrics: { strict } } : {}),
      });
    }
    return checked(rows, 8);
  },
};

export default board;
