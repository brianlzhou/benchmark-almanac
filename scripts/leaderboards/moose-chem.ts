// The source includes prose or compound cells. Verify all HTML bytes before replaying its printed values.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'GPT-4o (snapshot unspecified)',
    harness: 'SciMON',
    score: 2.549,
    metrics: { averageMS: 2.281, claudeTop: 3.824, claudeAverage: 3.529, geminiTop: 2.98, geminiAverage: 2.618 },
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    harness: 'MOOSE',
    score: 2.882,
    metrics: { averageMS: 2.464, claudeTop: 3.902, claudeAverage: 3.559, geminiTop: 3.039, geminiAverage: 2.69 },
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    harness: 'Qi et al. (2024)',
    score: 2.686,
    metrics: { averageMS: 2.356, claudeTop: 3.431, claudeAverage: 3.092, geminiTop: 2.216, geminiAverage: 1.846 },
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    harness: 'MOOSE-Chem',
    score: 4.02,
    metrics: {
      averageMS: 2.564,
      claudeTop: 4.471,
      claudeAverage: 3.697,
      geminiTop: 3.686,
      geminiAverage: 2.443,
      expertTop5: 0,
      expertTop4: 2,
      expertTop3: 19,
      expertTop2: 16,
      expertTop1: 8,
      expertTop0: 6,
      nonEUAt5: 16,
      onlyEUAt5: 46,
      recombinationAt5: 20,
      nonEUAt4: 19,
      onlyEUAt4: 54,
      recombinationAt4: 24,
    },
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    harness: 'MOOSE-Chem without multi-step',
    score: 3.765,
    metrics: { averageMS: 2.73, claudeTop: 4.216, claudeAverage: 3.592, geminiTop: 3.588, geminiAverage: 2.529 },
  },
  {
    model: 'GPT-4o (snapshot unspecified)',
    harness: 'MOOSE-Chem without multi-step or EU',
    score: 2.863,
    metrics: { averageMS: 2.578, claudeTop: 3.941, claudeAverage: 3.614, geminiTop: 2.902, geminiAverage: 2.631 },
  },
];
const board: Leaderboard = {
  headline:
    'Table 10 reports the best Matched Score per background, averaged across 51 backgrounds. GPT-4o generates and grades hypotheses using a corpus of 300 papers. Tables 13 and 14 use other graders.',
  harnesses: 'system',
  stats: {
    expertTop5: {
      name: 'Backgrounds with expert top Matched Score 5',
      unit: 'count',
      note: 'Two experts reviewed the four highest-scoring hypotheses for each background.',
    },
    expertTop4: {
      name: 'Backgrounds with expert top Matched Score 4',
      unit: 'count',
      note: 'Two experts reviewed the four highest-scoring hypotheses for each background.',
    },
    expertTop3: {
      name: 'Backgrounds with expert top Matched Score 3',
      unit: 'count',
      note: 'Two experts reviewed the four highest-scoring hypotheses for each background.',
    },
    expertTop2: {
      name: 'Backgrounds with expert top Matched Score 2',
      unit: 'count',
      note: 'Two experts reviewed the four highest-scoring hypotheses for each background.',
    },
    expertTop1: {
      name: 'Backgrounds with expert top Matched Score 1',
      unit: 'count',
      note: 'Two experts reviewed the four highest-scoring hypotheses for each background.',
    },
    expertTop0: {
      name: 'Backgrounds with expert top Matched Score 0',
      unit: 'count',
      note: 'Two experts reviewed the four highest-scoring hypotheses for each background.',
    },
    nonEUAt5: {
      name: 'Non-EU only, MS threshold 5',
      unit: 'count',
      note: 'Table 15 counts hypotheses by source branch for the main MOOSE-Chem experiment.',
    },
    onlyEUAt5: {
      name: 'EU only, MS threshold 5',
      unit: 'count',
      note: 'Table 15 counts hypotheses by source branch for the main MOOSE-Chem experiment.',
    },
    recombinationAt5: {
      name: 'EU recombination only, MS threshold 5',
      unit: 'count',
      note: 'Table 15 counts hypotheses by source branch for the main MOOSE-Chem experiment.',
    },
    nonEUAt4: {
      name: 'Non-EU only, MS threshold 4',
      unit: 'count',
      note: 'Table 15 counts hypotheses by source branch for the main MOOSE-Chem experiment.',
    },
    onlyEUAt4: {
      name: 'EU only, MS threshold 4',
      unit: 'count',
      note: 'Table 15 counts hypotheses by source branch for the main MOOSE-Chem experiment.',
    },
    recombinationAt4: {
      name: 'EU recombination only, MS threshold 4',
      unit: 'count',
      note: 'Table 15 counts hypotheses by source branch for the main MOOSE-Chem experiment.',
    },
    averageMS: { name: 'Average Matched Score, GPT-4o', unit: 'score', better: 'higher' },
    claudeTop: { name: 'Top Matched Score, Claude 3.5 Sonnet', unit: 'score', better: 'higher' },
    claudeAverage: { name: 'Average Matched Score, Claude 3.5 Sonnet', unit: 'score', better: 'higher' },
    geminiTop: { name: 'Top Matched Score, Gemini 1.5 Pro', unit: 'score', better: 'higher' },
    geminiAverage: { name: 'Average Matched Score, Gemini 1.5 Pro', unit: 'score', better: 'higher' },
  },
  benchmark: 'moose-chem',
  terms: 'Results from Section 6 and Tables 10, 11 and 13–15 of arXiv:2410.07076. The paper lists CC BY 4.0.',
  url: 'https://arxiv.org/abs/2410.07076',
  feed: 'https://arxiv.org/html/2410.07076',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '8b035d0c3a78776affbfa74e6edd593b5177e3083ec3442393e29db9f723e2d3', rows);
  },
};
export default board;
