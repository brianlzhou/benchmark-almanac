// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'ChatGPT (9 January 2023)',
    score: 3.2,
    metrics: {
      spread: 1.23,
      perfect: 25,
      integration: 2.51,
      integrationSD: 0.87,
      mathPerfect: 29,
      reverse: 4.3,
      reverseSD: 1.14,
    },
  },
  { model: 'ChatGPT (30 January 2023)', score: 3.29, metrics: { spread: 1.28 } },
];
const board: Leaderboard = {
  headline:
    'Mean rating from 1 to 5 by expert mathematicians across all 709 GHOSTS prompts. The authors evaluated two January 2023 versions of ChatGPT. Their GPT-4 evaluation covers only miniGHOSTS.',
  parts: {
    integration: { name: 'Symbolic integration', unit: 'rating', better: 'higher' },
    reverse: { name: 'Reverse definition retrieval', unit: 'rating', better: 'higher' },
    mathPerfect: { name: 'Perfect ratings on MATH', unit: '%', better: 'higher' },
  },
  stats: {
    spread: { name: 'Rating standard deviation', unit: 'rating' },
    integrationSD: { name: 'Symbolic integration standard deviation', unit: 'rating' },
    reverseSD: { name: 'Reverse definition retrieval standard deviation', unit: 'rating' },
    perfect: { name: 'Perfect ratings', unit: '%', better: 'higher' },
  },
  benchmark: 'ghosts',
  terms: 'Results from Sections 4 and 4.1 and Appendix D.2 of arXiv:2301.13867.',
  url: 'https://arxiv.org/abs/2301.13867',
  feed: 'https://arxiv.org/pdf/2301.13867',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'ef6d06d19cfcd20cc85f3533b212463f81510fd38bd196b58c852726971755bd', rows);
  },
};
export default board;
