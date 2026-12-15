import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';

// Sikasote and Anastasopoulos, BembaSpeech, LREC 2022, pp. 7279–7281. Table 1, Table 5 and Table 7. Compare arXiv v1 Tables 1 and 4.
const rows: LeaderboardRow[] = [
  {
    model: 'XLS-R-0.3B (BembaSpeech fine-tune)',
    setting: 'Full corpus, no language model',
    score: 42.23,
    params: 0.3,
    metrics: { cer: 8.65 },
    link: 'https://aclanthology.org/2022.lrec-1.790.pdf#page=4',
  },
  {
    model: 'XLS-R-1B (BembaSpeech fine-tune)',
    setting: 'Full corpus, no language model',
    score: 40.23,
    params: 1.0,
    metrics: { cer: 7.61 },
    link: 'https://aclanthology.org/2022.lrec-1.790.pdf#page=4',
  },
  {
    model: 'XLS-R-0.3B (BembaSpeech fine-tune)',
    setting: 'Full corpus, LM1-5',
    score: 37.34,
    params: 0.3,
    metrics: { cer: 8.45 },
    link: 'https://aclanthology.org/2022.lrec-1.790.pdf#page=4',
    harness: 'LM1-5 (BembaSpeech 5-gram)',
  },
  {
    model: 'XLS-R-1B (BembaSpeech fine-tune)',
    setting: 'Full corpus, LM1-5',
    score: 32.91,
    params: 1.0,
    metrics: { cer: 6.77 },
    link: 'https://aclanthology.org/2022.lrec-1.790.pdf#page=4',
    harness: 'LM1-5 (BembaSpeech 5-gram)',
  },
];

const board: Leaderboard = {
  benchmark: 'bembaspeech',
  url: 'https://aclanthology.org/2022.lrec-1.790.pdf',
  feed: 'https://aclanthology.org/2022.lrec-1.790.pdf',
  terms: 'The authors report full-test word error rates in Table 7 of their LREC 2022 paper.',
  static: 'paper',
  headline:
    'The LREC 2022 paper reports word error rate on the full BembaSpeech test split of 977 utterances. The two XLS-R fine-tunes appear with and without the LM1-5 language model.',
  harnesses: 'system',
  stats: { cer: { name: 'Character error rate', unit: '%', better: 'lower' } },
  async fetch() {
    return paperChartRows(board.feed, 'b68d416cc5f411645ec55e68ea65915a7c2f944276cd1cfec6249abc04de35fc', rows);
  },
};
export default board;
