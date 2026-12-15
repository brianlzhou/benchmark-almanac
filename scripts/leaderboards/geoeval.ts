import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';

// Table 2, zero-shot accuracy on GeoEval-2000. Appendix I.1, Table 9 identifies the model versions.
const rows: LeaderboardRow[] = [
  {
    model: 'CodeGen2-16B',
    setting: 'Zero-shot',
    score: 28.76,
    metrics: { backward: 5.1, aug: 8.5, hard: 5.66, textOnly: 22.06 },
  },
  {
    model: 'gpt-3.5-turbo-0125',
    setting: 'Zero-shot',
    score: 24.71,
    metrics: { backward: 22.66, aug: 41.25, hard: 22.33, textOnly: 21.27 },
  },
  {
    model: 'gpt-4-1106-preview',
    setting: 'Zero-shot',
    score: 27.95,
    metrics: { backward: 26.0, aug: 45.75, hard: 10.1, textOnly: 43.86 },
  },
  {
    model: 'WizardMath-70B',
    setting: 'Zero-shot',
    score: 55.67,
    metrics: { backward: 28.66, aug: 37.75, hard: 6.0, textOnly: 34.2 },
  },
  {
    model: 'WizardMath-7B-V1.1',
    setting: 'Zero-shot',
    score: 54.78,
    metrics: { backward: 32.66, aug: 47.75, hard: 6.0, textOnly: 32.76 },
  },
  {
    model: 'llava-7B-V1.5',
    setting: 'Zero-shot',
    score: 12.8,
    metrics: { backward: 11.33, aug: 20.25, hard: 20.3, textOnly: 21.01 },
  },
  {
    model: 'Qwen/Qwen-VL',
    setting: 'Zero-shot',
    score: 25.6,
    metrics: { backward: 5.66, aug: 22.25, hard: 21.66, textOnly: 25.97 },
  },
  {
    model: 'mPLUG-Owl2',
    setting: 'Zero-shot',
    score: 37.76,
    metrics: { backward: 35.33, aug: 38.0, hard: 22.66 },
  },
  {
    model: 'gpt-4-vision-preview',
    setting: 'Zero-shot',
    score: 37.22,
    metrics: { backward: 26.0, aug: 45.75, hard: 10.1 },
  },
];

const board: Leaderboard = {
  benchmark: 'geoeval',
  url: 'https://arxiv.org/abs/2402.10104',
  feed: 'https://arxiv.org/html/2402.10104',
  terms: 'Results from arXiv:2402.10104.',
  static: 'paper',
  headline:
    'The authors use GeoEval-2000 as the primary set and report the three related sets separately. Some problems occur in more than one form.',
  parts: {
    textOnly: {
      name: 'GeoEval-2000, text-only problems',
      group: 'Input',
      note: "Table 2 column 'T': accuracy on the GeoEval-2000 problems that carry no diagram. 'n/a' marks models that cannot take text-only input.",
      unit: '%',
      better: 'higher',
    },
    backward: {
      name: 'GeoEval-backward',
      group: 'Subset',
      note: '750 backward-reasoning problems built by hiding a quantity in a forward problem and supplying the original answer (Section 3.1.2).',
      unit: '%',
      better: 'higher',
    },
    aug: {
      name: 'GeoEval-aug',
      group: 'Subset',
      note: '2,000 problems from GeoEval-2000 rephrased by GPT-3.5 (Section 3.1.3). Overlaps GeoEval-2000 in content, so it is a robustness probe rather than a disjoint part.',
      unit: '%',
      better: 'higher',
    },
    hard: {
      name: 'GeoEval-hard',
      group: 'Subset',
      note: '300 solid-geometry and analytic-geometry problems added for category diversity (Section 3.1.4).',
      unit: '%',
      better: 'higher',
    },
  },
  async fetch() {
    return paperChartRows(board.feed, '494aeaa5e594e65f843836be7b933b9db409883a7997dd847d0aeba90eece682', rows);
  },
};
export default board;
