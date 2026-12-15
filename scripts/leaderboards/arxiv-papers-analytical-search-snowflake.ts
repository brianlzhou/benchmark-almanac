import type { Leaderboard } from './types.ts';
import { checkedImageRows } from '../lib/boards/transcribed-image.ts';
import { fetchText } from '../lib/util.ts';
import { text } from '../lib/html.ts';

const article = 'https://web.archive.org/web/20260718152508id_/https://www.snowflake.com/en/blog/engineering/beyond-rag-enterprise-analytical-search/';
const feed = 'https://www.snowflake.com/adobe/dynamicmedia/deliver/dm-aid--1d02e097-2a81-4b1e-9cc1-fc2c68694d9a/figure-3.png?quality=85&preferwebp=true';
const board: Leaderboard = {
  benchmark: 'arxiv-papers-analytical-search-snowflake', static: 'paper', url: article.replace('id_/', '/'), feed,
  terms: 'Snowflake publishes the four systems in Figure 3 of its public engineering article, archived July 18, 2026.',
  headline: 'Accuracy across the arXiv Papers questions for four agents running Claude Opus 4.6.',
  harnesses: 'system',
  async fetch() {
    const model = 'Claude Opus 4.6';
    const caption = text(await fetchText(article));
    if (!caption.includes('evaluated with ' + model) || !caption.includes('17.2% on arXiv Papers') ||
        !caption.includes('51.2 / 59.6') || !caption.includes('66.7 / 71.3')) throw new Error('Analytical Search results changed');
    // Right-hand group only, legend order. The other groups use different datasets.
    return checkedImageRows(feed, '52a256a5d66b0408e832ba5536558d96782bbf7b7578aba387e8611f0ee609a2', [
      { model, harness: 'Claude Code', setting: 'grep', score: 53.4 },
      { model, harness: 'Snowflake CoCo', setting: 'grep', score: 59.6 },
      { model, harness: 'Normal RAG agent', score: 17.2 },
      { model, harness: 'Cortex Agent with Analytical Search', score: 71.3 },
    ]);
  },
};
export default board;
