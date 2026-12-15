import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Table 3, p. 12 L4–22, LM FTR rows 4 and 8. Sections 3 and 5.2, pp. 7–8 and 12–13. Appendix p. 36 L19.
const rows: PaperComponents[] = [
  {
    model: 'RoBERTa+CM (Housekeep ranker)',
    metrics: {
      seenEs: 1.0,
      seenEsSe: 0.0,
      seenOs: 0.3,
      seenOsSe: 0.01,
      seenSos: 0.39,
      seenSosSe: 0.0,
      seenRq: 0.19,
      seenRqSe: 0.01,
      seenMc: 77.0,
      seenMcSe: 1.0,
      seenOc: 0.76,
      seenOcSe: 0.01,
      seenPpe: 0.41,
      seenPpeSe: 0.01,
      unseenEs: 1.0,
      unseenEsSe: 0.0,
      unseenOs: 0.23,
      unseenOsSe: 0.01,
      unseenSos: 0.36,
      unseenSosSe: 0.0,
      unseenRq: 0.14,
      unseenRqSe: 0.01,
      unseenMc: 73.0,
      unseenMcSe: 1.0,
      unseenOc: 0.74,
      unseenOcSe: 0.01,
      unseenPpe: 0.35,
      unseenPpeSe: 0.01,
    },
    harness: 'Housekeep modular agent (LM FTR)',
    setting: 'Frontier exploration, non-oracle ranking, 800 episodes per split',
  },
];

const board: Leaderboard = {
  benchmark: 'housekeep',
  url: 'https://arxiv.org/abs/2205.10712',
  feed: 'https://arxiv.org/pdf/2205.10712',
  terms: 'Results from arXiv:2205.10712.',
  static: 'paper',
  headline:
    'We average strict episode success for test-seen and test-unseen after converting both rates to percentages. All objects must end in acceptable locations.',
  harnesses: 'system',
  parts: {
    seenEs: { name: 'Test-seen episode success', unit: '%', better: 'higher', group: 'Test split' },
    unseenEs: { name: 'Test-unseen episode success', unit: '%', better: 'higher', group: 'Test split' },
  },
  stats: {
    seenEsSe: {
      name: 'Test-seen episode success standard error',
      unit: '%',
      note: 'The table rounds standard errors to the displayed precision.',
    },
    seenOs: { name: 'Test-seen object success', unit: 'score', better: 'higher' },
    seenOsSe: {
      name: 'Test-seen object success standard error',
      unit: 'score',
      note: 'The table rounds standard errors to the displayed precision.',
    },
    seenSos: { name: 'Test-seen soft object success', unit: 'score', better: 'higher' },
    seenSosSe: {
      name: 'Test-seen soft object success standard error',
      unit: 'score',
      note: 'The table rounds standard errors to the displayed precision.',
    },
    seenRq: { name: 'Test-seen rearrange quality', unit: 'score', better: 'higher' },
    seenRqSe: {
      name: 'Test-seen rearrange quality standard error',
      unit: 'score',
      note: 'The table rounds standard errors to the displayed precision.',
    },
    seenMc: { name: 'Test-seen map coverage', unit: '%', better: 'higher' },
    seenMcSe: {
      name: 'Test-seen map coverage standard error',
      unit: '%',
      note: 'The table rounds standard errors to the displayed precision.',
    },
    seenOc: { name: 'Test-seen object coverage (OC)', unit: 'score', better: 'higher' },
    seenOcSe: {
      name: 'Test-seen object coverage (oc) standard error',
      unit: 'score',
      note: 'The table rounds standard errors to the displayed precision.',
    },
    seenPpe: { name: 'Test-seen pick and place efficiency', unit: 'score', better: 'higher' },
    seenPpeSe: {
      name: 'Test-seen pick and place efficiency standard error',
      unit: 'score',
      note: 'The table rounds standard errors to the displayed precision.',
    },
    unseenEsSe: {
      name: 'Test-unseen episode success standard error',
      unit: '%',
      note: 'The table rounds standard errors to the displayed precision.',
    },
    unseenOs: { name: 'Test-unseen object success', unit: 'score', better: 'higher' },
    unseenOsSe: {
      name: 'Test-unseen object success standard error',
      unit: 'score',
      note: 'The table rounds standard errors to the displayed precision.',
    },
    unseenSos: { name: 'Test-unseen soft object success', unit: 'score', better: 'higher' },
    unseenSosSe: {
      name: 'Test-unseen soft object success standard error',
      unit: 'score',
      note: 'The table rounds standard errors to the displayed precision.',
    },
    unseenRq: { name: 'Test-unseen rearrange quality', unit: 'score', better: 'higher' },
    unseenRqSe: {
      name: 'Test-unseen rearrange quality standard error',
      unit: 'score',
      note: 'The table rounds standard errors to the displayed precision.',
    },
    unseenMc: { name: 'Test-unseen map coverage', unit: '%', better: 'higher' },
    unseenMcSe: {
      name: 'Test-unseen map coverage standard error',
      unit: '%',
      note: 'The table rounds standard errors to the displayed precision.',
    },
    unseenOc: { name: 'Test-unseen object coverage (OC)', unit: 'score', better: 'higher' },
    unseenOcSe: {
      name: 'Test-unseen object coverage (oc) standard error',
      unit: 'score',
      note: 'The table rounds standard errors to the displayed precision.',
    },
    unseenPpe: { name: 'Test-unseen pick and place efficiency', unit: 'score', better: 'higher' },
    unseenPpeSe: {
      name: 'Test-unseen pick and place efficiency standard error',
      unit: 'score',
      note: 'The table rounds standard errors to the displayed precision.',
    },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      '1cb6d73f81b56d5ca001cf7618ccde1988320ee9180f2380187270b934a92cd8',
      completePaperScores(rows, { kind: 'mean', keys: ['seenEs', 'unseenEs'] }),
    );
  },
};
export default board;
