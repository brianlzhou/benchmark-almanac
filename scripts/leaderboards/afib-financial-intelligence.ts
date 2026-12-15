// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'SuperInvesting (version unspecified)',
    score: 84.1,
    metrics: { accuracy: 87, completeness: 81, depth: 82, recency: 62, consistency: 94, hallucinationResistance: 96 },
  },
  {
    model: 'Gemini (version unspecified)',
    score: 72.3,
    metrics: { accuracy: 75, completeness: 70, depth: 78, recency: 44, consistency: 85, hallucinationResistance: 82 },
  },
  {
    model: 'Perplexity (version unspecified)',
    score: 61.5,
    metrics: { accuracy: 58, completeness: 67, depth: 43, recency: 72, consistency: 64, hallucinationResistance: 79 },
  },
  {
    model: 'GPT (version unspecified)',
    score: 47.1,
    metrics: { accuracy: 41, completeness: 29, depth: 56, recency: 33, consistency: 72, hallucinationResistance: 45 },
  },
  {
    model: 'Claude (version unspecified)',
    score: 46.3,
    metrics: { accuracy: 37, completeness: 34, depth: 56, recency: 23, consistency: 68, hallucinationResistance: 93 },
  },
];
const board: Leaderboard = {
  headline:
    'Figure 2 ranks systems by their overall score out of 100. Figure 6 gives six dimension scores. The paper identifies systems by family or product, without specific version identifiers.',
  stats: {
    accuracy: { name: 'Accuracy', unit: 'score', better: 'higher' },
    completeness: { name: 'Completeness', unit: 'score', better: 'higher' },
    depth: { name: 'Depth', unit: 'score', better: 'higher' },
    recency: { name: 'Recency', unit: 'score', better: 'higher' },
    consistency: { name: 'Consistency', unit: 'score', better: 'higher' },
    hallucinationResistance: { name: 'Hallucination resistance', unit: 'score', better: 'higher' },
  },
  benchmark: 'afib-financial-intelligence',
  terms: 'Results from Figures 2 and 6 of arXiv:2603.08704. The authors list arXiv.org perpetual non-exclusive license.',
  url: 'https://arxiv.org/abs/2603.08704',
  feed: 'https://arxiv.org/pdf/2603.08704',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'b6e7b7a11d39d7ca25f191a7f30923065276399e41a14dc5c8a5ece56382584b', rows);
  },
};
export default board;
