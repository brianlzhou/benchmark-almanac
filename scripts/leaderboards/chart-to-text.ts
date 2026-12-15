import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// PDF §§4–5.1, pp. 5–7, Table 4 left column, Statista and Pew blocks. Appendix A.3–A.4.1 and Table 6, p. 16.
const rows: PaperComponents[] = [
  {
    model: 'Chart-to-Text · Image Caption (ResNet50 + LSTM)',
    metrics: {
      statista: 15.94,
      statistaCs: 25.7,
      statistaBleurt: -0.76,
      statistaCider: 0.95,
      statistaPpl: 10.53,
      pew: 4.09,
      pewCs: 2.14,
      pewBleurt: -0.96,
      pewCider: 0.38,
      pewPpl: 16.43,
    },
    setting: 'Chart images · Vision only',
    link: 'https://arxiv.org/pdf/2203.06486v3#page=7',
  },
  {
    model: 'Chart-to-Text · OCR-T5',
    metrics: {
      statista: 35.29,
      statistaCs: 73.77,
      statistaBleurt: 0.1,
      statistaCider: 4.43,
      statistaPpl: 8.66,
      pew: 10.49,
      pewCs: 40.87,
      pewBleurt: -0.35,
      pewCider: 2.2,
      pewPpl: 10.11,
    },
    setting: 'Chart images · OCR',
    link: 'https://arxiv.org/pdf/2203.06486v3#page=7',
    params: 0.22,
  },
  {
    model: 'Chart-to-Text · OCR-T5 with boxes',
    metrics: {
      statista: 34.55,
      statistaCs: 73.55,
      statistaBleurt: 0.09,
      statistaCider: 4.37,
      statistaPpl: 8.59,
      pew: 10.42,
      pewCs: 40.31,
      pewBleurt: -0.42,
      pewCider: 2.13,
      pewPpl: 8.65,
    },
    setting: 'Chart images · OCR with bounding boxes',
    link: 'https://arxiv.org/pdf/2203.06486v3#page=7',
    params: 0.22,
  },
];

const board: Leaderboard = {
  benchmark: 'chart-to-text',
  url: 'https://arxiv.org/abs/2203.06486v3',
  feed: 'https://arxiv.org/pdf/2203.06486',
  terms: 'Results from arXiv:2203.06486.',
  static: 'paper',
  headline:
    'We average Statista and Pew BLEU equally for each chart summarization system evaluated without a supplied data table in Table 4.',
  parts: {
    statista: { name: 'Statista · BLEU', group: 'Test set', unit: 'score', better: 'higher' },
    pew: { name: 'Pew · BLEU', group: 'Test set', unit: 'score', better: 'higher' },
  },
  stats: {
    statistaCs: { name: 'Statista · Content selection', unit: '%', better: 'higher' },
    statistaBleurt: { name: 'Statista · BLEURT', unit: 'score', better: 'higher' },
    statistaCider: { name: 'Statista · CIDEr', unit: 'score', better: 'higher' },
    statistaPpl: { name: 'Statista · Perplexity', unit: 'score', better: 'lower' },
    pewCs: { name: 'Pew · Content selection', unit: '%', better: 'higher' },
    pewBleurt: { name: 'Pew · BLEURT', unit: 'score', better: 'higher' },
    pewCider: { name: 'Pew · CIDEr', unit: 'score', better: 'higher' },
    pewPpl: { name: 'Pew · Perplexity', unit: 'score', better: 'lower' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '679aa05e9516f937b97c4268a4dfadad164f1ab7b81e129ffc705c7bc13132ae',
      completePaperScores(rows, { kind: 'mean', keys: ['statista', 'pew'] }),
    );
  },
};
export default board;
