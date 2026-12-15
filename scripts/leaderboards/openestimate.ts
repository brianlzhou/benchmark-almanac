import type { Leaderboard } from './types.ts';
import { chartRows as paperChartRows } from '../lib/boards/transcribed-chart.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// ICLR paper Table 3, page 7. Calibration comparison with the five-sample statistical baseline.
const rows: PaperComponents[] = [
  { model: 'GPT-4o (snapshot unspecified)', metrics: { glassdoor: 3.31, nhanes: 1.86, pitchbook: 1.1 } },
  { model: 'Llama-3-70B', metrics: { glassdoor: 4.56, nhanes: 2.76, pitchbook: 1.13 } },
  { model: 'Llama-3-8B', metrics: { glassdoor: 10.56, nhanes: 19.17, pitchbook: 2.74 } },
  { model: 'Qwen3-235B', metrics: { glassdoor: 2.5, nhanes: 1.65, pitchbook: 1.04 } },
  { model: 'o3-mini', metrics: { glassdoor: 3.17, nhanes: 1.35, pitchbook: 0.99 } },
  { model: 'o4-mini', metrics: { glassdoor: 2.42, nhanes: 1.17, pitchbook: 1.01 } },
];

const board: Leaderboard = {
  benchmark: 'openestimate',
  url: 'https://proceedings.iclr.cc/paper_files/paper/2026/file/04d39dca309cb02e8d7a8f16b75f41c5-Paper-Conference.pdf',
  feed: 'https://proceedings.iclr.cc/paper_files/paper/2026/file/04d39dca309cb02e8d7a8f16b75f41c5-Paper-Conference.pdf',
  terms: 'The authors report the results in the paper in the ICLR proceedings.',
  static: 'paper',
  headline:
    'Unweighted mean of the CRPS ratios to a five-sample statistical baseline in Glassdoor, NHANES and Pitchbook. Lower is better. A ratio of 1 matches the baseline.',
  parts: {
    glassdoor: { name: 'Glassdoor', unit: 'score', better: 'lower' },
    nhanes: { name: 'NHANES', unit: 'score', better: 'lower' },
    pitchbook: { name: 'Pitchbook', unit: 'score', better: 'lower' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '7fe355f9eb0e6b29cf4df67a33b4d4e3f7d0fd776268d5d88aa9fccc51cebe0e',
      completePaperScores(rows, { kind: 'mean', keys: ['glassdoor', 'nhanes', 'pitchbook'] }),
    );
  },
};
export default board;
