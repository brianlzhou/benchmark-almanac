import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// §V-A, Table IV (S5.T4) and Figure 7, PDF p. 8. §II and §V define 50 SAN, 50 TOD and 78 human-reported bugs.
const rows: PaperComponents[] = [
  {
    model: 'gemini-1.5-pro-001',
    metrics: {
      san: 78,
      sanPlausibleCount: 39,
      sanValid: 62,
      sanValidCount: 31,
      sanCalls: 19.4,
      sanInput: 180,
      sanOutput: 418,
      sanError: 0.7,
      tod: 68,
      todPlausibleCount: 34,
      todValid: 24,
      todValidCount: 12,
      todCalls: 19.8,
      todInput: 136,
      todOutput: 431,
      todError: 0.2,
      human: 25.6,
      humanPlausibleCount: 20,
      humanValid: 17.9,
      humanValidCount: 14,
      humanCalls: 15.89,
      humanInput: 226,
      humanOutput: 367,
      humanError: 0.26,
      validRate: 32.02247191011236,
    },
    harness: 'Passerine',
    setting: '20 trajectories per bug, up to 25 steps each',
  },
];

const board: Leaderboard = {
  benchmark: 'google-enterprise-program-repair',
  url: 'https://arxiv.org/abs/2501.07531',
  feed: 'https://arxiv.org/html/2501.07531',
  terms: 'Results from arXiv:2501.07531.',
  static: 'paper',
  headline:
    'We divide the 93 bugs with a test-passing patch in 20 attempts by all 178 bugs, using the unique counts implied by the published percentages.',
  harnesses: 'system',
  parts: {
    san: { name: 'SAN', group: 'Plausible patch', unit: '%', better: 'higher' },
    tod: { name: 'TOD', group: 'Plausible patch', unit: '%', better: 'higher' },
    human: { name: 'Human-reported', group: 'Plausible patch', unit: '%', better: 'higher' },
    sanValid: { name: 'SAN', group: 'Semantically valid patch', unit: '%', better: 'higher' },
    todValid: { name: 'TOD', group: 'Semantically valid patch', unit: '%', better: 'higher' },
    humanValid: { name: 'Human-reported', group: 'Semantically valid patch', unit: '%', better: 'higher' },
  },
  stats: {
    validRate: {
      name: 'Bugs with a semantically valid patch',
      unit: '%',
      better: 'higher',
      note: 'We pool the unique counts consistent with the three reported valid-patch percentages.',
    },
    sanPlausibleCount: { name: 'SAN bugs with a plausible patch', unit: 'count', better: 'higher' },
    sanValidCount: { name: 'SAN bugs with a valid patch', unit: 'count', better: 'higher' },
    sanCalls: { name: 'SAN calls per trajectory', unit: 'count' },
    sanInput: { name: 'SAN input characters per call', unit: 'thousands' },
    sanOutput: { name: 'SAN output characters per call', unit: 'count' },
    sanError: { name: 'SAN trajectories ending early due to a system error', unit: '%', better: 'lower' },
    todPlausibleCount: { name: 'TOD bugs with a plausible patch', unit: 'count', better: 'higher' },
    todValidCount: { name: 'TOD bugs with a valid patch', unit: 'count', better: 'higher' },
    todCalls: { name: 'TOD calls per trajectory', unit: 'count' },
    todInput: { name: 'TOD input characters per call', unit: 'thousands' },
    todOutput: { name: 'TOD output characters per call', unit: 'count' },
    todError: { name: 'TOD trajectories ending early due to a system error', unit: '%', better: 'lower' },
    humanPlausibleCount: { name: 'Human-reported bugs with a plausible patch', unit: 'count', better: 'higher' },
    humanValidCount: { name: 'Human-reported bugs with a valid patch', unit: 'count', better: 'higher' },
    humanCalls: { name: 'Human-reported calls per trajectory', unit: 'count' },
    humanInput: { name: 'Human-reported input characters per call', unit: 'thousands' },
    humanOutput: { name: 'Human-reported output characters per call', unit: 'count' },
    humanError: {
      name: 'Human-reported trajectories ending early due to a system error',
      unit: '%',
      better: 'lower',
    },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '59177ce60bcb43d45bd42a7b1cd829be8bb5345e705e35b4c0e015d2ccaaae42',
      completePaperScores(rows, {
        kind: 'rate',
        keys: ['sanPlausibleCount', 'todPlausibleCount', 'humanPlausibleCount'],
        denominator: 178,
      }),
    );
  },
};
export default board;
