import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Table 1 #S3.T1.2, HTML L343–382, columns 2–5. Sections 3 and 4.2–4.3, L296, 426 and 436.
const rows: PaperComponents[] = [
  {
    model: 'DeepSeek-V2.5 (snapshot unspecified)',
    metrics: { syntax: 86.29, semantics: 60.12, knowledge: 70.35, reasoning: 29.6 },
    setting: 'Modern Mongolian, four sections',
  },
  {
    model: 'GLM-4-9B-Chat',
    metrics: { syntax: 66.26, semantics: 32.05, knowledge: 65.41, reasoning: 7.6 },
    setting: 'Modern Mongolian, four sections',
  },
  {
    model: 'Llama-3.1-8B-Instruct',
    metrics: { syntax: 54.13, semantics: 28.06, knowledge: 59.01, reasoning: 5.0 },
    setting: 'Modern Mongolian, four sections',
  },
];

const board: Leaderboard = {
  benchmark: 'mm-eval-mongolian',
  url: 'https://arxiv.org/abs/2411.09492',
  feed: 'https://arxiv.org/html/2411.09492',
  terms: 'Results from arXiv:2411.09492.',
  static: 'paper',
  headline:
    'We average the four published accuracies with equal weight for syntax, semantics, knowledge and reasoning. Section sizes differ, so this measures the average across sections.',
  aliases: { 'GLM-4-9B-Chat': 'glm-4-9b-chat', 'Llama-3.1-8B-Instruct': 'llama-3-1-8b' },
  parts: {
    syntax: { name: 'Syntax accuracy', unit: '%', better: 'higher', group: 'Section' },
    semantics: { name: 'Semantics accuracy', unit: '%', better: 'higher', group: 'Section' },
    knowledge: { name: 'Knowledge accuracy', unit: '%', better: 'higher', group: 'Section' },
    reasoning: { name: 'Reasoning accuracy', unit: '%', better: 'higher', group: 'Section' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      'bdfc09a6964dd243e28c7ed04591a06f058385b8b4a9891e2ca5cf749d43ccd3',
      completePaperScores(rows, { kind: 'mean', keys: ['syntax', 'semantics', 'knowledge', 'reasoning'] }),
    );
  },
};
export default board;
