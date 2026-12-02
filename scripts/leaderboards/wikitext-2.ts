// WikiText-2 measures language-model perplexity on the test split.
// The paper's Table 3 reports test perplexity for three named single models. Table 2, the first table with the
// same columns, is Penn Treebank, so the reader takes the second one and its Test column.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperHtml } from '../lib/boards/arxiv-throttled.ts';
import { tables, num } from '../lib/html.ts';
const FEED = 'https://arxiv.org/html/1609.07843';
const board: Leaderboard = {
  benchmark: 'wikitext-2',
  static: 'paper',
  url: FEED,
  feed: FEED,
  terms: 'arXiv permits these HTML paths under robots.txt. Results are attributed to the paper authors.',
  async fetch() {
    const same = tables(await paperHtml(FEED)).filter((t) => t[0]?.[0]?.text === 'Model' && t[0]?.some((c) => c.text === 'Test'));
    if (same.length !== 2) throw new Error(`Expected the Penn Treebank and WikiText-2 tables, found ${same.length}`);
    const t = same[1];
    const test = t[0].findIndex((c) => c.text === 'Test');
    const out: LeaderboardRow[] = [];
    for (const r of t.slice(1)) {
      const model = r[0]?.text.trim();
      const score = num(r[test]?.text ?? '');
      if (model && score !== undefined) out.push({ model, score });
    }
    if (out.length < 2) throw new Error('Too few WikiText-2 rows');
    return out;
  },
};
export default board;
