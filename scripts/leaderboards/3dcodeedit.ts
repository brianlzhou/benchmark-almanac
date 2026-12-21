import type { Leaderboard } from './types.ts';
import { checkedArticle } from '../lib/boards/checked-arxiv-article.ts';
import { codeEditRows, codeEditTables, feed, parts } from '../lib/boards/3dcodeedit.ts';

// Pin the full article, including the protocols in Appendices C, E, F, G and H.
const read = () => checkedArticle(feed, 'd50debcb6f1c501f241a00da8050ec5d9aed162b82458a0b34fa57512a659ca7');

export default {
  benchmark: '3dcodeedit', static: 'paper', url: feed + '#A7.T12', feed,
  terms: 'Wang et al. publish these results in arXiv:2610.38231v2. The reader respects the arXiv crawl delay.',
  headline: 'Table 12 reports the share of 2,592 edits that ran, rendered and passed every scored checklist item on the first attempt.',
  parts,
  stats: {
    exec: { name: 'Execution and rendering', unit: '%', better: 'higher', note: 'Programs that ran and rendered, including those that failed checklist items.' },
  },
  async fetch() { return codeEditRows(await read()); },
  async fetchWithTables(resolve, retrieved) {
    const article = await read();
    const rows = codeEditRows(article);
    return { rows, tables: { '3dcodeedit': codeEditTables(article, rows, resolve, retrieved) } };
  },
} satisfies Leaderboard;
