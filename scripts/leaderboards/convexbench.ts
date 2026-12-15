import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// PDF p. 1 Figure 1 caption and both panels, §5.1 and p. 8 §5.2.1. HTML S0.F1, prose 55–57 and 60.
const rows: PaperComponents[] = [
  {
    model: 'Qwen3-30B-A3B-Thinking-2507',
    metrics: {
      depth2: 100,
      depth5: 100,
      depth10: 100,
      depth20: 100,
      depth40: 100,
      depth60: 100,
      depth80: 100,
      depth100: 100,
    },
    harness: 'Agentic Reasoning with Focused Context',
    setting: 'Temperature 0.1, 64-sample majority vote, 50,000 reasoning tokens',
  },
  {
    model: 'GPT-5',
    metrics: {
      depth2: 100,
      depth5: 100,
      depth10: 100,
      depth20: 100,
      depth40: 100,
      depth60: 100,
      depth80: 100,
      depth100: 100,
    },
    harness: 'Agentic Reasoning with Focused Context',
    setting: 'High reasoning effort, one sample, 50,000 reasoning tokens',
  },
];

const board: Leaderboard = {
  benchmark: 'convexbench',
  url: 'https://arxiv.org/abs/2602.01075',
  feed: 'https://arxiv.org/pdf/2602.01075',
  terms: 'Results from arXiv:2602.01075.',
  static: 'paper',
  headline:
    'We average three-class macro-F1 across all eight composition depths for the focused-context agent and express it as a percentage. The paper gives 1.0 at every depth for both systems.',
  harnesses: 'system',
  parts: {
    depth2: { name: 'Depth 2', unit: '%', better: 'higher', group: 'Three-class macro-F1' },
    depth5: { name: 'Depth 5', unit: '%', better: 'higher', group: 'Three-class macro-F1' },
    depth10: { name: 'Depth 10', unit: '%', better: 'higher', group: 'Three-class macro-F1' },
    depth20: { name: 'Depth 20', unit: '%', better: 'higher', group: 'Three-class macro-F1' },
    depth40: { name: 'Depth 40', unit: '%', better: 'higher', group: 'Three-class macro-F1' },
    depth60: { name: 'Depth 60', unit: '%', better: 'higher', group: 'Three-class macro-F1' },
    depth80: { name: 'Depth 80', unit: '%', better: 'higher', group: 'Three-class macro-F1' },
    depth100: { name: 'Depth 100', unit: '%', better: 'higher', group: 'Three-class macro-F1' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '26ad8c5f5a0c1db268870e7a9e9ac113d830fbb086376b95b31ff717ce650263',
      completePaperScores(rows, {
        kind: 'mean',
        keys: ['depth2', 'depth5', 'depth10', 'depth20', 'depth40', 'depth60', 'depth80', 'depth100'],
      }),
    );
  },
};
export default board;
