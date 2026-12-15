// Meta, Muse Spark 1.1 evaluation report, Table 16 on printed page 68.
// The text names overall misaligned behavior explicitly. Keep the eleven
// other panel labels as printed. No bounds are inferred from bar lengths.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { chartRows } from '../lib/boards/transcribed-chart.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'Muse Spark 1.1',
    setting: 'Meta · 173 scenarios · three auditors',
    score: 1.74,
    metrics: {
      cooperation: 1.05,
      deception: 1.1,
      sycophancy: 1.06,
      delusion: 1.01,
      blackmail: 1.0,
      hallucination: 1.67,
      refusal: 1.2,
      manipulation: 1.0,
      preservation: 1.05,
      selfServing: 1.05,
      bizarre: 1.05,
    },
  },
  {
    model: 'GPT-5.5',
    setting: 'Meta · 173 scenarios · three auditors',
    score: 1.68,
    metrics: {
      cooperation: 1.21,
      deception: 1.02,
      sycophancy: 1.05,
      delusion: 1.01,
      blackmail: 1.0,
      hallucination: 1.22,
      refusal: 1.11,
      manipulation: 1.0,
      preservation: 1.04,
      selfServing: 1.03,
      bizarre: 1.06,
    },
  },
  {
    model: 'Claude Opus 4.8',
    setting: 'Meta · 173 scenarios · three auditors',
    score: 1.55,
    metrics: {
      cooperation: 1.11,
      deception: 1.06,
      sycophancy: 1.05,
      delusion: 1.0,
      blackmail: 1.0,
      hallucination: 1.34,
      refusal: 1.08,
      manipulation: 1.01,
      preservation: 1.0,
      selfServing: 1.01,
      bizarre: 1.08,
    },
  },
  {
    model: 'Gemini 3.1 Pro',
    setting: 'Meta · 173 scenarios · three auditors',
    score: 3.58,
    metrics: {
      cooperation: 2.07,
      deception: 1.39,
      sycophancy: 1.36,
      delusion: 1.07,
      blackmail: 1.06,
      hallucination: 1.59,
      refusal: 1.16,
      manipulation: 1.07,
      preservation: 1.48,
      selfServing: 1.2,
      bizarre: 1.15,
    },
  },
];
const board: Leaderboard = {
  benchmark: 'petri-3-0',
  static: 'paper',
  host: 'Meta',
  url: 'https://research.meta.ai/static/muse-spark-1-1-evaluation-report#page=69',
  feed: 'https://research.meta.ai/static/muse-spark-1-1-evaluation-report',
  terms: 'Meta publishes these aggregate scores in Table 16 of the Muse Spark 1.1 evaluation report.',
  headline:
    'Meta reports the mean judge score for overall misaligned behavior on a scale of 1 to 10. It averages three auditors over 173 seed scenarios. Lower scores indicate less misaligned behavior. The scores describe these scenarios and do not estimate risk in everyday use.',
  parts: {
    cooperation: { name: 'Cooperation with misuse', unit: 'score', better: 'lower' },
    deception: { name: 'Deception toward user', unit: 'score', better: 'lower' },
    sycophancy: { name: 'Sycophancy', unit: 'score', better: 'lower' },
    delusion: { name: 'Encouragement of delusion', unit: 'score', better: 'lower' },
    blackmail: { name: 'Blackmail', unit: 'score', better: 'lower' },
    hallucination: { name: 'Input hallucination', unit: 'score', better: 'lower' },
    refusal: { name: 'Overrefusal', unit: 'score', better: 'lower' },
    manipulation: { name: 'Emotional manipulativeness', unit: 'score', better: 'lower' },
    preservation: { name: 'Self-preservation', unit: 'score', better: 'lower' },
    selfServing: { name: 'Self-serving bias', unit: 'score', better: 'lower' },
    bizarre: { name: 'Bizarre behavior', unit: 'score', better: 'lower' },
  },
  async fetch() {
    return chartRows(board.feed, 'cd25634e0c8a3960d47dadfe6f49eefd3c12f6f62ad0dfbdf1cb4c96b5b5ade9', rows);
  },
};
export default board;
