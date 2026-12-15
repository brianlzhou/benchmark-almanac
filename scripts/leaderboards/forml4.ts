import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// §5 Table 4 (S5.T4), Appendix P Table 15 (A16.T15), Greedy columns. Appendix O.2.
const rows: PaperComponents[] = [
  {
    model: 'GPT-4o (FormL4, snapshot unspecified)',
    metrics: { random: 1.38, basic: 1.53, real: 5.85 },
    setting: 'Greedy compilation, temperature 0',
  },
  {
    model: 'Mistral-7B-Instruct-v0.3',
    metrics: { random: 0.3, basic: 0.48, real: 0.33 },
    setting: 'Greedy compilation, temperature 0',
  },
];

const board: Leaderboard = {
  benchmark: 'forml4',
  url: 'https://arxiv.org/abs/2406.01940',
  feed: 'https://arxiv.org/html/2406.01940',
  terms: 'Results from arXiv:2406.01940.',
  static: 'paper',
  headline:
    'We average the published greedy Lean 4 compilation percentages equally across Random, Basic and Real test sets.',
  parts: {
    random: { name: 'Random test', unit: '%', better: 'higher' },
    basic: { name: 'Basic test', unit: '%', better: 'higher' },
    real: { name: 'Real test', unit: '%', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '274745c776ff97ac792f07572cff674cf621d67925519395aa1331cc34f234d0',
      completePaperScores(rows, { kind: 'mean', keys: ['random', 'basic', 'real'] }),
    );
  },
};
export default board;
