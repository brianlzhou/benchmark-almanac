import type { Leaderboard } from './types.ts';
import { checkedImageRows } from '../lib/boards/transcribed-image.ts';

// Two charts in Harvey's Evaluation section, same legend order. Transcribed 2026-12-13.
const cdn = 'https://cdn.sanity.io/images/07s0r5r6/production/';
const feed = cdn + 'e53cd8d18761af18540122260dee4e5729d734d3-2400x2464.png';
const agreements = cdn + '8254fe42cc031805e64029c3b66f079bbaddc0db-2400x1350.png';
const board: Leaderboard = {
  benchmark: 'biglaw-bench-retrieval', static: 'paper', url: 'https://www.harvey.ai/blog/biglaw-bench-retrieval', feed,
  terms: 'Harvey publishes both comparison figures in its public BigLaw Bench Retrieval article.',
  headline: 'Overall percentage of relevant material retrieved at a fixed token threshold against attorney annotations.',
  parts: {
    contracts: 'Contracts', discovery: 'Discovery Emails', research: 'Research Databases',
    ma: { name: 'Merger Agreements', group: 'Contract type' },
    spa: { name: 'Stock Purchase Agreements', group: 'Contract type' },
  },
  async fetch() {
    await checkedImageRows(agreements, '92f4430eb9d7afc1df0278b633e9d3e5681bde38f1f76078823ceef65c63cbe7', []);
    return checkedImageRows(feed, '1dd00f094ed7ff29813be13e42e2c95403b87c02b3cc5e387d603b514cd61419', [
      { model: 'Harvey', score: 78, metrics: { contracts: 80, discovery: 85, research: 66, ma: 87, spa: 73 } },
      { model: 'Voyage Reranker', score: 62, metrics: { contracts: 61, discovery: 75, research: 54, ma: 78, spa: 43 } },
      { model: 'Cohere Reranker', score: 58, metrics: { contracts: 55, discovery: 73, research: 50, ma: 75, spa: 36 } },
      { model: 'Open AI Embedding', score: 54, metrics: { contracts: 56, discovery: 64, research: 36, ma: 63, spa: 48 } },
      { model: 'Voyage Embedding', score: 47, metrics: { contracts: 44, discovery: 66, research: 36, ma: 61, spa: 27 } },
      { model: 'Cohere Embedding', score: 48, metrics: { contracts: 45, discovery: 68, research: 37, ma: 62, spa: 29 } },
    ]);
  },
};
export default board;
