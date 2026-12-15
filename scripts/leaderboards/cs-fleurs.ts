import type { Leaderboard } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Nemotron 3.5 Transcribe Technical Report, §4.6, Table 10, PDF p. 24, CS-FLEURS rows.
const rows: PaperComponents[] = [
  {
    model: 'Nemotron 3.5 Transcribe',
    metrics: {
      read: 25.83,
      mms: 44.9,
      xtts1: 18.0,
      xtts2: 33.87,
      readmer: 31.06,
      mmsmer: 66.57,
      xtts1mer: 28.1,
      xtts2mer: 41.68,
    },
  },
  { model: 'Whisper-large-v3', metrics: { read: 19.83, mms: 40.07, xtts1: 18.46, xtts2: 36.06 } },
];

const board: Leaderboard = {
  benchmark: 'cs-fleurs',
  url: 'https://research.nvidia.com/labs/nemotron/files/NVIDIA-Nemotron-3.5-Transcribe-Technical-Report.pdf',
  feed: 'https://research.nvidia.com/labs/nemotron/files/NVIDIA-Nemotron-3.5-Transcribe-Technical-Report.pdf',
  terms: 'The result source is Nemotron 3.5 Transcribe Technical Report, §4.6, Table 10, page 24, CS-FLEURS rows.',
  static: 'paper',
  headline:
    'We average character error rates across the Read, MMS and two XTTS test sets. Each test set has equal weight.',
  aliases: { 'Whisper-large-v3': 'whisper-large-v3' },
  parts: {
    read: { name: 'Read character error rate', unit: '%', better: 'lower' },
    mms: { name: 'MMS character error rate', unit: '%', better: 'lower' },
    xtts1: { name: 'XTTS 1 character error rate', unit: '%', better: 'lower' },
    xtts2: { name: 'XTTS 2 character error rate', unit: '%', better: 'lower' },
  },
  stats: {
    readmer: { name: 'Read mixed error rate', unit: '%', better: 'lower' },
    mmsmer: { name: 'MMS mixed error rate', unit: '%', better: 'lower' },
    xtts1mer: { name: 'XTTS 1 mixed error rate', unit: '%', better: 'lower' },
    xtts2mer: { name: 'XTTS 2 mixed error rate', unit: '%', better: 'lower' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '8ff2bad60f5deb87966e90602c19c3b1681acf1ebd4b19ab866bf3e44792fda7',
      completePaperScores(rows, { kind: 'mean', keys: ['read', 'mms', 'xtts1', 'xtts2'] }),
    );
  },
};
export default board;
