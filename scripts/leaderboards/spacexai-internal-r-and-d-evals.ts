import type { Leaderboard } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// SpaceXAI Grok 4.6 model card, §§5.1 and 5.2, printed pages 23–24, PDF pages 24–25.
const rows: PaperComponents[] = [
  {
    model: 'Grok Build with Grok 4.6 (high)',
    metrics: { mts: 61.1, inference: 46.9 },
    harness: 'Grok Build',
    setting: 'High thinking effort',
  },
];

const board: Leaderboard = {
  host: 'SpaceXAI',
  benchmark: 'spacexai-internal-r-and-d-evals',
  url: 'https://media.x.ai/v1/website/card-4p6-4cd2dc57.pdf',
  feed: 'https://media.x.ai/v1/website/card-4p6-4cd2dc57.pdf',
  terms: 'The result source is SpaceXAI Grok 4.6 model card, §§5.1 and 5.2, printed pages 23–24, PDF pages 24–25.',
  static: 'paper',
  headline:
    'We average the MTS Eval percent correct and InferenceEval accuracy. Both use Grok Build with Grok 4.6 at high thinking effort. Each evaluation has equal weight.',
  harnesses: 'system',
  parts: {
    mts: { name: 'MTS Eval, standard suite', unit: '%', better: 'higher' },
    inference: { name: 'InferenceEval', unit: '%', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '1fbb3ab6d7c572720e05d501eab8f11052b32db8d5936e66802c5c49b2261f4f',
      completePaperScores(rows, { kind: 'mean', keys: ['mts', 'inference'] }),
    );
  },
};
export default board;
