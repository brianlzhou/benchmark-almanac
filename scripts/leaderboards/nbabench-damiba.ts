// Thierry Damiba's released environment holds out the test split with seed 2025.
// Use only the Benchmark Results table. The five-example quickstart and hard-only demo differ.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';

const board: Leaderboard = {
  benchmark: 'nbabench-damiba',
  url: 'https://github.com/thierrypdamiba/prime-environments/tree/nbabench/environments/nbabench#benchmark-results',
  feed: 'https://raw.githubusercontent.com/thierrypdamiba/prime-environments/nbabench/environments/nbabench/README.md',
  terms: 'Thierry Damiba publishes the benchmark results and grading rubric in the public NBABench environment repository.',
  headline: 'The NBABench three-tool evaluation reports results at two turn limits. GPT-4.1 mini grades answers with full, partial or zero credit.',
  reference: ['NBABench'],
  async fetch() {
    const readme = await fetchText(this.feed);
    if (!readme.includes('102 programmatically generated questions') || !readme.includes('GPT-4.1-mini judge') ||
        !readme.includes('PARTIAL (0.5)') || !readme.includes('The 3-tool design')) throw new Error('Changed NBABench rubric');
    const section = readme.split(/^## Benchmark Results\s*$/m)[1]?.split(/^## /m)[0] ?? '';
    const [table] = markdownTables(section);
    if (table?.[0]?.join('|') !== 'Model|8 turns|15 turns|Notes' || table.length < 3) throw new Error('Missing NBABench results');
    const seen = new Set<string>();
    const rows: LeaderboardRow[] = [];
    for (const fields of table.slice(1)) {
      const [model, short, long] = fields;
      if (fields.length !== 4 || !model || seen.has(model)) throw new Error('Unexpected NBABench row');
      seen.add(model);
      for (const [turns, value] of [[8, short], [15, long]] as const) {
        const match = value.match(/^(\d+(?:\.\d+)?)%$/);
        if (!match || +match[1] > 100) throw new Error('Invalid NBABench percentage');
        rows.push({ model, score: +match[1], harness: 'NBABench', setting: turns + ' turns, 3 tools, GPT-4.1-mini judge' });
      }
    }
    return rows;
  },
};
export default board;
