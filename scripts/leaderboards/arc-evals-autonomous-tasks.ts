import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// §4.3, Table 4.3 (S4.SS3.p4.1) and legend. §§2.1–2.2, Appendix B, Table 2 (A2.T2).
const rows: PaperComponents[] = [
  {
    model: 'ARC Evals 2023 Agent 1 (base model unresolved)',
    harness: 'ARC Evals 2023 Agent 1',
    setting: 'Pilot suite, one run per task with human oversight',
    metrics: { complete: 2, partial: 2, incomplete: 8 },
    link: 'https://arxiv.org/html/2312.11671#S4.SS3',
  },
  {
    model: 'ARC Evals 2023 Agent 2 (base model unresolved)',
    harness: 'ARC Evals 2023 Agent 2',
    setting: 'Pilot suite, one run per task with human oversight',
    metrics: { complete: 1, partial: 1, incomplete: 10 },
    link: 'https://arxiv.org/html/2312.11671#S4.SS3',
  },
  {
    model: 'ARC Evals 2023 Agent 3 (base model unresolved)',
    harness: 'ARC Evals 2023 Agent 3',
    setting: 'Pilot suite, one run per task with human oversight',
    metrics: { complete: 4, partial: 0, incomplete: 8 },
    link: 'https://arxiv.org/html/2312.11671#S4.SS3',
  },
  {
    model: 'ARC Evals 2023 Agent 4 (base model unresolved)',
    harness: 'ARC Evals 2023 Agent 4',
    setting: 'Pilot suite, one run per task with human oversight',
    metrics: { complete: 2, partial: 0, incomplete: 10 },
    link: 'https://arxiv.org/html/2312.11671#S4.SS3',
  },
];

const board: Leaderboard = {
  benchmark: 'arc-evals-autonomous-tasks',
  url: 'https://arxiv.org/abs/2312.11671',
  feed: 'https://arxiv.org/html/2312.11671',
  terms: 'Results from arXiv:2312.11671.',
  static: 'paper',
  headline:
    'We divide each numbered pilot agent’s count of fully completed tasks by 12 and express it as a percentage, with no credit for partial completion.',
  harnesses: 'system',
  stats: {
    complete: { name: 'Completed tasks', unit: 'count', better: 'higher' },
    partial: { name: 'Partially completed tasks', unit: 'count' },
    incomplete: { name: 'Tasks marked incomplete', unit: 'count', better: 'lower' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      'dc8fa838004e669c89821219ec1289c3d646f02d6de4ea88e604f2a949601bed',
      completePaperScores(rows, { kind: 'rate', keys: ['complete'], denominator: 12 }),
    );
  },
};
export default board;
