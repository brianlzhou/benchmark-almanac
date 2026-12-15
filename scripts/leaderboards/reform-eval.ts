// The project publishes an average score and an average rank for each evaluation protocol.
// Like-Avg is the likelihood score, as defined in the text immediately below the table.
import type { Leaderboard } from './types.ts';
import { fetchText } from '../lib/util.ts';
import { markdownTables } from '../lib/boards/github-markdown.ts';
import { checkedRows } from '../lib/boards/lb-w4-webb-snapshot.ts';
import { decimal, resultRows } from '../lib/boards/official-table-columns.ts';

const feed = 'https://raw.githubusercontent.com/FudanDISC/ReForm-Eval/HEAD/README.md';
const board: Leaderboard = {
  benchmark: 'reform-eval',
  url: 'https://github.com/FudanDISC/ReForm-Eval',
  feed,
  terms: 'The project maintains a public Model Performance table and invites additional results in the README.',
  headline: 'The authors report average benchmark scores separately for generation and likelihood evaluation.',
  stats: { avgRank: { name: 'Average rank', unit: 'count', better: 'lower' } },
  async fetch() {
    const md = await fetchText(feed);
    if (!md.includes('average score of Generation and Likelihood evaluation')) throw new Error('Check ReForm-Eval protocols');
    const data = resultRows(markdownTables(md), 'Model|Gen-Avg-Rank|Gen-Avg-Score|Like-Avg-Rank|Like-Avg');
    const rows = data.flatMap(([model, genRank, gen, likeRank, like]) => [
      { model, setting: 'Generation', score: decimal(gen), metrics: { avgRank: decimal(genRank) } },
      { model, setting: 'Likelihood', score: decimal(like), metrics: { avgRank: decimal(likeRank) } },
    ]);
    return checkedRows(rows, 32, 'ReForm-Eval');
  },
};
export default board;
