// Only the ranked leaderboard names both method and model. The earlier method-only
// comparison gives no model for its compilation rates or ablations.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checkedRows, guardFrontierSnapshot } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { scoredTable, value } from '../lib/boards/extra2-official-tables.ts';

const feed = 'https://raw.githubusercontent.com/DeepSoftwareAnalytics/RepoTransBench/HEAD/README.md';
const board: Leaderboard = {
  benchmark: 'repotransbench',
  url: 'https://github.com/DeepSoftwareAnalytics/RepoTransBench',
  feed,
  terms: 'The authors publish the leaderboard in the RepoTransBench repository under the MIT license.',
  headline: 'The leaderboard reports the percentage of successful repository translations for each method and model.',
  harnesses: 'system',
  stats: { rank: { name: 'Leaderboard rank', unit: 'count', better: 'lower' } },
  async fetch() {
    const data = scoredTable(markdownTables(await fetchText(feed)), 'Rank|Method|Model|Success Rate|Paper/Code');
    return checkedRows(data.map(([rank, harness, name, rate]) => {
      if (!harness || !/^\d+$/.test(rank) || !rate.endsWith('%')) throw new Error('RepoTransBench leaderboard changed');
      const model = /^(Claude-4|DeepSeek)$/i.test(name) ? name + ' (snapshot unspecified)' : guardFrontierSnapshot(name);
      return { model, harness, score: value(rate.slice(0, -1), 100), metrics: { rank: value(rank) } };
    }), 3, 'RepoTransBench');
  },
};
export default board;
