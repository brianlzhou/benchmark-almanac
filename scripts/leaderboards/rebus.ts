// REBUS tests visual wordplay reasoning across 333 picture puzzles.
// Reads the Evaluation results table from the official cvndsh/rebus README.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://raw.githubusercontent.com/cvndsh/rebus/main/README.md';

const board: Leaderboard = {
  benchmark: 'rebus',
  url: 'https://github.com/cvndsh/rebus',
  feed: FEED,
  static: 'paper',
  terms: 'Public evaluation table published by the authors in the cvndsh/rebus repository on GitHub.',
  aliases: {
    'LLaVa-1.5-7B': 'llava-v1-5-7b',
  },
  parts: {
    easy: 'Easy',
    medium: 'Medium',
    hard: 'Hard',
  },
  async fetch(): Promise<LeaderboardRow[]> {
    const md = await fetchText(FEED);
    const table = markdownTables(md).find((t) => t[0]?.[0] === 'Model' && t[0]?.[1] === 'Overall' && t[0]?.[2] === 'Easy');
    if (!table) throw new Error('REBUS evaluation table missing');
    const rows: LeaderboardRow[] = [];
    for (const r of table.slice(1)) {
      const model = r[0]?.trim();
      const score = num(r[1]);
      if (!model || score === undefined) continue;
      const metrics: Record<string, number> = {};
      const easy = num(r[2]); if (easy !== undefined) metrics.easy = easy;
      const medium = num(r[3]); if (medium !== undefined) metrics.medium = medium;
      const hard = num(r[4]); if (hard !== undefined) metrics.hard = hard;
      rows.push({ model, score, ...(Object.keys(metrics).length ? { metrics } : {}) });
    }
    return checked(rows, 14);
  },
};

export default board;
