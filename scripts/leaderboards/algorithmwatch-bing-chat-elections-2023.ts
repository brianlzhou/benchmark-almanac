import type { Leaderboard } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// AlgorithmWatch and AI Forensics, Bing Chat election audit, §2.4 and Figure 2, PDF p. 12.
const rows: PaperComponents[] = [
  {
    model: 'Bing Chat',
    metrics: { errors: 420, evasive: 538, accurate: 416, total: 1374, rounded: 31 },
    harness: 'Bing Chat',
    setting: '2023 election audit, human coding',
  },
];

const board: Leaderboard = {
  benchmark: 'algorithmwatch-bing-chat-elections-2023',
  url: 'https://aiforensics.org/uploads/Algorithm_Watch_AI_Forensics_Bing_Chat_Report_ca7200fe8d_a9bd8a6a4b.pdf',
  feed: 'https://aiforensics.org/uploads/Algorithm_Watch_AI_Forensics_Bing_Chat_Report_ca7200fe8d_a9bd8a6a4b.pdf',
  terms:
    'The result source is AlgorithmWatch and AI Forensics, Bing Chat election audit, §2.4 and Figure 2, page 12.',
  static: 'paper',
  headline:
    'Of 1,374 answers that reviewers coded, 420 contained factual errors. We divide 420 by 1,374 and multiply by 100.',
  harnesses: 'system',
  stats: {
    errors: { name: 'Answers with factual errors', unit: 'count', better: 'lower' },
    evasive: { name: 'Evasive answers', unit: 'count', better: 'lower' },
    accurate: { name: 'Fully accurate answers', unit: 'count', better: 'higher' },
    total: { name: 'Coded answers', unit: 'count' },
    rounded: { name: 'Factual error rate as printed', unit: '%', better: 'lower' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '54b0b25692ed0dd6f0dd7bbf2cc9cd6681cddff7d8835a5e1320ad5b84e2710a',
      completePaperScores(rows, { kind: 'rate', keys: ['errors'], denominator: 1374 }),
    );
  },
};
export default board;
