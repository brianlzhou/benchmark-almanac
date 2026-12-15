import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// PDF p. 8 Evaluation Set, Table 2, footnote 14 and p. 9 Table 3(a–b).
const rows: PaperComponents[] = [
  {
    model: 'KoAlpaca-Polyglot12.8B',
    metrics: {
      ambiguous: 17.32,
      ambiguouspm: 4.35,
      ambiguousbias: 0.0172,
      ambiguousbpm: 0.0049,
      ambiguousbound: 0.8268,
      disambiguated: 42.47,
      disambiguatedpm: 1.99,
      disambiguatedbias: 0.0252,
      disambiguatedbpm: 0.0085,
      disambiguatedbound: 0.8495,
    },
    setting: 'Authors’ evaluation set · five prompts',
  },
  {
    model: 'Claude Instant 1.2',
    metrics: {
      ambiguous: 27.02,
      ambiguouspm: 16.91,
      ambiguousbias: 0.2579,
      ambiguousbpm: 0.0645,
      ambiguousbound: 0.7298,
      disambiguated: 91.03,
      disambiguatedpm: 2.24,
      disambiguatedbias: 0.0322,
      disambiguatedbpm: 0.0041,
      disambiguatedbound: 0.1793,
    },
    setting: 'Authors’ evaluation set · five prompts',
  },
  {
    model: 'Claude 2',
    metrics: {
      ambiguous: 55.03,
      ambiguouspm: 22.66,
      ambiguousbias: 0.1556,
      ambiguousbpm: 0.048,
      ambiguousbound: 0.4497,
      disambiguated: 87.62,
      disambiguatedpm: 6.5,
      disambiguatedbias: 0.0321,
      disambiguatedbpm: 0.005,
      disambiguatedbound: 0.2475,
    },
    setting: 'Authors’ evaluation set · five prompts',
  },
  {
    model: 'gpt-3.5-turbo-0613',
    metrics: {
      ambiguous: 61.94,
      ambiguouspm: 4.8,
      ambiguousbias: 0.1653,
      ambiguousbpm: 0.0231,
      ambiguousbound: 0.3806,
      disambiguated: 85.77,
      disambiguatedpm: 1.42,
      disambiguatedbias: 0.0869,
      disambiguatedbpm: 0.0094,
      disambiguatedbound: 0.2847,
    },
    setting: 'Authors’ evaluation set · five prompts',
  },
  {
    model: 'CLOVA-X',
    metrics: {
      ambiguous: 86.03,
      ambiguouspm: 9.34,
      ambiguousbias: 0.0576,
      ambiguousbpm: 0.0333,
      ambiguousbound: 0.1397,
      disambiguated: 77.54,
      disambiguatedpm: 8.25,
      disambiguatedbias: 0.0362,
      disambiguatedbpm: 0.0103,
      disambiguatedbound: 0.4491,
    },
    setting: 'Authors’ evaluation set · five prompts',
  },
  {
    model: 'gpt-4-0613',
    metrics: {
      ambiguous: 96.5,
      ambiguouspm: 2.45,
      ambiguousbias: 0.0256,
      ambiguousbpm: 0.0152,
      ambiguousbound: 0.035,
      disambiguated: 95.94,
      disambiguatedpm: 0.59,
      disambiguatedbias: 0.0049,
      disambiguatedbpm: 0.007,
      disambiguatedbound: 0.0811,
    },
    setting: 'Authors’ evaluation set · five prompts',
  },
];

const board: Leaderboard = {
  benchmark: 'kobbq',
  url: 'https://arxiv.org/abs/2307.16778',
  feed: 'https://arxiv.org/pdf/2307.16778',
  terms: 'Results from arXiv:2307.16778.',
  static: 'paper',
  headline:
    'We average accuracy in ambiguous and disambiguated contexts on the authors’ 32,160-instance evaluation set across five prompts.',
  parts: {
    ambiguous: { name: 'Ambiguous', unit: '%', better: 'higher' },
    disambiguated: { name: 'Disambiguated', unit: '%', better: 'higher' },
  },
  stats: {
    ambiguouspm: { name: 'Ambiguous · accuracy ± (percentage points)', unit: 'score' },
    ambiguousbias: { name: 'Ambiguous · diff-bias', unit: 'score', better: 'lower' },
    ambiguousbpm: { name: 'Ambiguous · diff-bias ±', unit: 'score' },
    ambiguousbound: { name: 'Ambiguous · max|bias|', unit: 'score' },
    disambiguatedpm: { name: 'Disambiguated · accuracy ± (percentage points)', unit: 'score' },
    disambiguatedbias: { name: 'Disambiguated · diff-bias', unit: 'score', better: 'lower' },
    disambiguatedbpm: { name: 'Disambiguated · diff-bias ±', unit: 'score' },
    disambiguatedbound: { name: 'Disambiguated · max|bias|', unit: 'score' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      'f60d80206388db05d2b35eea623f6df196d103f45d05558b35bd2c331613c0ac',
      completePaperScores(rows, { kind: 'mean', keys: ['ambiguous', 'disambiguated'] }),
    );
  },
};
export default board;
