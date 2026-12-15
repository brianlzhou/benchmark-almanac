// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'RAG3D-Chat',
    score: 66.8,
    metrics: { location: 76.34, measurement: 60.75, relation: 63.3, navigation: 81.75, pattern: 65.87, prediction: 59.57 },
  },
];
const board: Leaderboard = {
  headline:
    'Section 5.2 gives accuracy across 1,000 questions. Figure 8 reports six category accuracies for the RAG3D-Chat system.',
  parts: {
    location: { name: 'Location', unit: '%', better: 'higher' },
    measurement: { name: 'Measurement', unit: '%', better: 'higher' },
    relation: { name: 'Relation', unit: '%', better: 'higher' },
    navigation: { name: 'Navigation', unit: '%', better: 'higher' },
    pattern: { name: 'Pattern', unit: '%', better: 'higher' },
    prediction: { name: 'Prediction', unit: '%', better: 'higher' },
  },
  benchmark: 'space3d-bench',
  terms: 'Results from Section 5.2 and Figure 8 (page 13) of arXiv:2408.16662. The authors list CC BY 4.0.',
  url: 'https://arxiv.org/abs/2408.16662',
  feed: 'https://arxiv.org/pdf/2408.16662',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, 'c9e5d2ded1e65da2786743689a66bb55549c7424d9aef798a74ac05b8698781e', rows);
  },
};
export default board;
