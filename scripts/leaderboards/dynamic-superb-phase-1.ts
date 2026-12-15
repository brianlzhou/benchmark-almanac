import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Tables 2 and 3 on page 3, with Table 1 on page 2 for coverage.
const rows: PaperComponents[] = [
  {
    model: 'Dynamic-SUPERB BERT-GSLM',
    setting: 'Phase 1 · paper baseline',
    metrics: {
      seenCnt: 66.3,
      seenSpk: 49.1,
      seenSem: 47.2,
      seenDeg: 68.2,
      seenPrl: 52.7,
      unseenCnt: 0,
      unseenSpk: 32.8,
      unseenSem: 5.3,
      unseenDeg: 41.6,
      unseenPrl: 12.6,
      unseenAud: 0,
    },
  },
  {
    model: 'Dynamic-SUPERB Whisper',
    setting: 'Phase 1 · paper baseline',
    metrics: {
      seenCnt: 95.3,
      seenSpk: 47.9,
      seenSem: 55.5,
      seenDeg: 71.1,
      seenPrl: 49.4,
      unseenCnt: 14.4,
      unseenSpk: 58.0,
      unseenSem: 13.8,
      unseenDeg: 55.4,
      unseenPrl: 8.5,
      unseenAud: 0.8,
    },
  },
  {
    model: 'Dynamic-SUPERB ImageBind-LLM',
    setting: 'Phase 1 · paper baseline',
    metrics: {
      seenCnt: 64.3,
      seenSpk: 54.7,
      seenSem: 47.6,
      seenDeg: 78.7,
      seenPrl: 59.8,
      unseenCnt: 15.7,
      unseenSpk: 45.4,
      unseenSem: 24.7,
      unseenDeg: 47.6,
      unseenPrl: 20.6,
      unseenAud: 35.7,
    },
  },
  {
    model: 'Dynamic-SUPERB Whisper-LLM',
    setting: 'Phase 1 · paper baseline',
    metrics: {
      seenCnt: 77.6,
      seenSpk: 91.7,
      seenSem: 55.7,
      seenDeg: 91.0,
      seenPrl: 66.3,
      unseenCnt: 8.7,
      unseenSpk: 60.6,
      unseenSem: 20.9,
      unseenDeg: 59.0,
      unseenPrl: 6.6,
      unseenAud: 15.9,
    },
  },
];

const board: Leaderboard = {
  benchmark: 'dynamic-superb-phase-1',
  url: 'https://arxiv.org/abs/2309.09510',
  feed: 'https://arxiv.org/pdf/2309.09510',
  terms: 'Results from arXiv:2309.09510.',
  static: 'paper',
  headline:
    'Mean accuracy of all 11 nonempty task groups, five seen and six unseen. Groups count equally regardless of their number of tasks. These are the original Phase 1 baselines.',
  parts: {
    seenCnt: { name: 'Content', unit: '%', better: 'higher', group: 'Seen tasks' },
    seenSpk: { name: 'Speaker', unit: '%', better: 'higher', group: 'Seen tasks' },
    seenSem: { name: 'Semantics', unit: '%', better: 'higher', group: 'Seen tasks' },
    seenDeg: { name: 'Degradation', unit: '%', better: 'higher', group: 'Seen tasks' },
    seenPrl: { name: 'Paralinguistics', unit: '%', better: 'higher', group: 'Seen tasks' },
    unseenCnt: { name: 'Content', unit: '%', better: 'higher', group: 'Unseen tasks' },
    unseenSpk: { name: 'Speaker', unit: '%', better: 'higher', group: 'Unseen tasks' },
    unseenSem: { name: 'Semantics', unit: '%', better: 'higher', group: 'Unseen tasks' },
    unseenDeg: { name: 'Degradation', unit: '%', better: 'higher', group: 'Unseen tasks' },
    unseenPrl: { name: 'Paralinguistics', unit: '%', better: 'higher', group: 'Unseen tasks' },
    unseenAud: { name: 'Audio', unit: '%', better: 'higher', group: 'Unseen tasks' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '68025393e4f2fa813b83a456fbc7f4882dcfb46a0ea00f8b47c562daac91a8a8',
      completePaperScores(rows, {
        kind: 'mean',
        keys: [
          'seenCnt',
          'seenSpk',
          'seenSem',
          'seenDeg',
          'seenPrl',
          'unseenCnt',
          'unseenSpk',
          'unseenSem',
          'unseenDeg',
          'unseenPrl',
          'unseenAud',
        ],
      }),
    );
  },
};
export default board;
