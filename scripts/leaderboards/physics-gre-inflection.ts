// Physics GRE (Inflection) evaluates models on non-image questions from Physics GRE exam GR8677.
// Reads the Physics GRE percentile table from the official InflectionAI/Inflection-Benchmarks repository README.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { num } from '../lib/html.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const FEED = 'https://raw.githubusercontent.com/InflectionAI/Inflection-Benchmarks/main/README.md';

const board: Leaderboard = {
  benchmark: 'physics-gre-inflection',
  url: 'https://github.com/InflectionAI/Inflection-Benchmarks#physics-gre',
  feed: FEED,
  terms: 'Public benchmark results published in InflectionAI/Inflection-Benchmarks at https://github.com/InflectionAI/Inflection-Benchmarks.',
  async fetch() {
    const md = await fetchText(FEED);
    const table = markdownTables(md).find(
      (t) => t[0]?.[0] === 'Model' && t[0]?.[1] === 'Percentile',
    );
    if (!table) throw new Error('Physics GRE percentile table missing');
    const rows: LeaderboardRow[] = [];
    for (const [rawModel, rawScore] of table.slice(1)) {
      const score = num(rawScore);
      if (!rawModel || score === undefined) continue;
      const m = rawModel.match(/^(.+?)\s+(maj@\d+)$/i);
      rows.push({
        model: m ? m[1].trim() : rawModel.trim(),
        setting: m ? m[2] : undefined,
        score,
      });
    }
    return checked(rows, 3);
  },
};

export default board;
