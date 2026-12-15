import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// PDF pp. 5–7, §§3.2–3.3 and 4.1, Table 2 Reasoning Graph Accuracy. Appendix Table 4 on p. 19.
const rows: PaperComponents[] = [
  {
    model: 'text-davinci-002',
    metrics: {
      arc: 1.7,
      arcAnswer: 72.9,
      arcSimilarity: 15.1,
      scone: 1.2,
      sconeAnswer: 2.3,
      sconeSimilarity: 1.9,
      gsm8k: 0.7,
      gsm8kAnswer: 34.8,
      gsm8kSimilarity: 16.0,
      aquarat: 0.0,
      aquaratAnswer: 40.2,
      aquaratSimilarity: 5.2,
      arlsat: 0.0,
      arlsatAnswer: 19.0,
      arlsatSimilarity: 1.1,
    },
    setting: 'Few-shot · up to five demonstrations · greedy decoding',
    params: 175,
    link: 'https://arxiv.org/pdf/2302.06729#page=7',
  },
];

const board: Leaderboard = {
  benchmark: 'street-reasoning',
  url: 'https://arxiv.org/abs/2302.06729v1',
  feed: 'https://arxiv.org/pdf/2302.06729',
  terms: 'Results from arXiv:2302.06729.',
  static: 'paper',
  headline:
    'We average strict reasoning graph accuracy equally across all five STREET tasks for the few-shot model, requiring both the answer and the explanation to be correct.',
  parts: {
    arc: { name: 'ARC', group: 'Reasoning graph accuracy', unit: '%', better: 'higher' },
    scone: { name: 'SCONE', group: 'Reasoning graph accuracy', unit: '%', better: 'higher' },
    gsm8k: { name: 'GSM8K', group: 'Reasoning graph accuracy', unit: '%', better: 'higher' },
    aquarat: { name: 'AQUA-RAT', group: 'Reasoning graph accuracy', unit: '%', better: 'higher' },
    arlsat: { name: 'AR-LSAT', group: 'Reasoning graph accuracy', unit: '%', better: 'higher' },
  },
  stats: {
    arcAnswer: { name: 'ARC · answer accuracy', unit: '%', better: 'higher' },
    arcSimilarity: { name: 'ARC · reasoning graph similarity', unit: '%', better: 'higher' },
    sconeAnswer: { name: 'SCONE · answer accuracy', unit: '%', better: 'higher' },
    sconeSimilarity: { name: 'SCONE · reasoning graph similarity', unit: '%', better: 'higher' },
    gsm8kAnswer: { name: 'GSM8K · answer accuracy', unit: '%', better: 'higher' },
    gsm8kSimilarity: { name: 'GSM8K · reasoning graph similarity', unit: '%', better: 'higher' },
    aquaratAnswer: { name: 'AQUA-RAT · answer accuracy', unit: '%', better: 'higher' },
    aquaratSimilarity: { name: 'AQUA-RAT · reasoning graph similarity', unit: '%', better: 'higher' },
    arlsatAnswer: { name: 'AR-LSAT · answer accuracy', unit: '%', better: 'higher' },
    arlsatSimilarity: { name: 'AR-LSAT · reasoning graph similarity', unit: '%', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '8d6453d1a9ed35cd4239dc678b941173af0c08259270ab4884479d65e62cbd27',
      completePaperScores(rows, { kind: 'mean', keys: ['arc', 'scone', 'gsm8k', 'aquarat', 'arlsat'] }),
    );
  },
};
export default board;
