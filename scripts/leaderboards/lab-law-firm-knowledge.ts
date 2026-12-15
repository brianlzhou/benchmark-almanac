// LAB: Law Firm Knowledge (Harvey): multi-step legal agent benchmark on law-firm knowledge tasks.
// Transcribed from the performance & cost chart published on Harvey's blog (2 passes, SHA-256 verified).
// Headline is Criteria pass rate (%), with All-pass rate (%), median latency (seconds), and median cost/task (USD).
import type { Leaderboard } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';
import { checked } from '../lib/boards/arxiv-span-tables.ts';

const PAGE = 'https://www.harvey.ai/blog/legal-agent-bench-law-firm-knowledge';
const IMG = 'https://cdn.sanity.io/images/07s0r5r6/production/cd7ab9799a87a0dfe27e59e061ca4cb18a274cf5-1999x725.png';
const SHA256 = 'b91e1fd1dbd6295f29f1a77ea4921cf99cc59f82051667390d997bc2891a2dd4';
const DATE = '2026-08-07';

const board: Leaderboard = {
  benchmark: 'lab-law-firm-knowledge',
  static: 'paper',
  url: PAGE,
  feed: IMG,
  headline: 'Criteria pass rate (%)',
  terms: 'Published by Harvey on harvey.ai/blog/legal-agent-bench-law-firm-knowledge; source attribution applies.',
  stats: {
    allPassRate: { name: 'All-pass rate', unit: '%', better: 'higher' },
    medianLatency: { name: 'Median latency', unit: 'seconds', better: 'lower' },
  },
  async fetch() {
    return checked(
      await chartRows(IMG, SHA256, [
        {
          model: 'Claude Opus 4.8',
          score: 71.7,
          setting: 'high',
          date: DATE,
          cost: 1.26,
          metrics: { allPassRate: 24.4, medianLatency: 475 },
        },
        {
          model: 'GPT-5.6 Sol',
          score: 79.1,
          setting: 'high',
          date: DATE,
          cost: 1.66,
          metrics: { allPassRate: 36.0, medianLatency: 406 },
        },
      ]),
      2,
    );
  },
};

export default board;
