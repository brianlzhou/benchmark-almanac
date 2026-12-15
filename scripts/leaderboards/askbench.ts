import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Standard Table 4 #S6.T4.2, raw L653–770, columns 2–7. Checked Hard Table 5 #S6.T5.4 L772–875. Sections 3.2, 5 and Appendix H.1.
const rows: PaperComponents[] = [
  {
    model: 'Gemini 2.5 Pro (snapshot unspecified)',
    metrics: {
      mind: 56.7,
      mindCoverage: 12.4,
      mindRedundant: 0.0,
      overconfidence: 84.0,
      overCoverage: 74.9,
      overRedundant: 2.5,
    },
    setting: 'Standard, up to three turns, Qwen3-30B-A3B-Instruct-2507 judge',
  },
  {
    model: 'GPT-4.1',
    metrics: {
      mind: 49.5,
      mindCoverage: 11.8,
      mindRedundant: 0.0,
      overconfidence: 73.0,
      overCoverage: 60.2,
      overRedundant: 1.5,
    },
    setting: 'Standard, up to three turns, Qwen3-30B-A3B-Instruct-2507 judge',
  },
];

const board: Leaderboard = {
  benchmark: 'askbench',
  url: 'https://arxiv.org/abs/2602.11199',
  feed: 'https://arxiv.org/html/2602.11199',
  terms: 'Results from arXiv:2602.11199.',
  static: 'paper',
  headline:
    'We average final-answer accuracy on AskMind and AskOverconfidence with equal weight under the standard three-turn limit. We convert fractions to percentages.',
  aliases: { 'GPT-4.1': 'gpt-4-1' },
  parts: {
    mind: { name: 'AskMind accuracy', unit: '%', better: 'higher', group: 'Dimension' },
    overconfidence: { name: 'AskOverconfidence accuracy', unit: '%', better: 'higher', group: 'Dimension' },
  },
  stats: {
    mindCoverage: { name: 'AskMind coverage', unit: '%', better: 'higher' },
    mindRedundant: { name: 'AskMind redundant questioning', unit: '%', better: 'lower' },
    overCoverage: { name: 'AskOverconfidence coverage', unit: '%', better: 'higher' },
    overRedundant: { name: 'AskOverconfidence redundant questioning', unit: '%', better: 'lower' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '46650ec9e1d57d4535de76c21599b44ae35ebed49ceba883ce31be069f20f7a2',
      completePaperScores(rows, { kind: 'mean', keys: ['mind', 'overconfidence'] }),
    );
  },
};
export default board;
