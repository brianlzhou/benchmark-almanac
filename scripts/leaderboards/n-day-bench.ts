// N-Day-Bench tests whether models can discover known security vulnerabilities disclosed after their knowledge cutoffs.
// Reads the live results table from ndaybench.winfunc.com with average findings score, submissions, and average findings.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { tables, num } from '../lib/html.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://ndaybench.winfunc.com';

const board: Leaderboard = {
  benchmark: 'n-day-bench',
  url: FEED,
  feed: FEED,
  terms: 'Public leaderboard published on N-Day-Bench at https://ndaybench.winfunc.com.',
  aliases: {
    'gemini-3.1-pro-preview': 'gemini-3-1-pro',
  },
  stats: {
    submissions: { name: 'Accepted submissions', unit: 'count' },
    avgFindings: { name: 'Average findings per submission', unit: 'score', better: 'higher' },
  },
  async fetch() {
    const html = await fetchText(FEED);
    const table = tables(html).find(
      (t) => t[0]?.[0]?.text === 'Model' && t[0]?.[1]?.text === 'Avg score',
    );
    if (!table) throw new Error('N-Day-Bench leaderboard table missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const rawModel = r[0]?.text?.trim();
      const score = num(r[1]?.text);
      if (!rawModel || score === undefined) continue;
      const model = rawModel.replace(/^[^/]+\//, '');
      const metrics: Record<string, number> = {};
      const submissions = num(r[2]?.text);
      const avgFindings = num(r[3]?.text);
      if (submissions !== undefined) metrics.submissions = submissions;
      if (avgFindings !== undefined) metrics.avgFindings = avgFindings;
      rows.push({ model, score, metrics });
    }
    return checked(rows, 5);
  },
};

export default board;
