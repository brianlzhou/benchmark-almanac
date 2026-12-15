import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// HTML §§3.2.2 and 4.2 (S4.I1.i1.p1, S4.I1.i2.p1), Tables 4 and 5 (S4.T4, S4.T5), Baseline (ours). Section 3.2.1 for likelihood scoring and §4.3 for team submissions.
const rows: PaperComponents[] = [
  {
    model: 'NileChat-3B',
    metrics: { arabic: 67.55, arabicDev: 70.0, islamic: 75.12, islamicDev: 64.0 },
    params: 3,
    setting: 'Zero-shot, likelihood-based evaluation',
  },
];

const board: Leaderboard = {
  benchmark: 'palmx-2025',
  url: 'https://arxiv.org/abs/2509.02550',
  feed: 'https://arxiv.org/html/2509.02550',
  terms: 'Results from arXiv:2509.02550.',
  static: 'paper',
  headline:
    'The score is the unweighted mean of zero-shot test accuracy on General Arabic Culture and General Islamic Culture.',
  parts: {
    arabic: { name: 'General Arabic Culture', unit: '%', better: 'higher', group: 'Test' },
    arabicDev: { name: 'General Arabic Culture (dev)', unit: '%', better: 'higher', group: 'Development' },
    islamic: { name: 'General Islamic Culture', unit: '%', better: 'higher', group: 'Test' },
    islamicDev: { name: 'General Islamic Culture (dev)', unit: '%', better: 'higher', group: 'Development' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      'd166202b0239fb6d0246e5fc57216bc84078bdb0cf41bfa1a3bfa61343e94cfa',
      completePaperScores(rows, { kind: 'mean', keys: ['arabic', 'islamic'] }),
    );
  },
};
export default board;
