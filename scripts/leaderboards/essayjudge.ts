// The PDF supplies these printed values. Check the source hash before every replay.
import type { Leaderboard, LeaderboardRow } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
const rows: LeaderboardRow[] = [
  {
    model: 'CAFES',
    setting: 'Published reference',
    score: 0.47,
    metrics: {
      lexicalAccuracy: 0.51,
      lexicalDiversity: 0.5,
      coherence: 0.52,
      grammaticalAccuracy: 0.57,
      grammaticalDiversity: 0.54,
      punctuationAccuracy: 0.49,
      argumentClarity: 0.37,
      justifyingPersuasiveness: 0.44,
      organizationalStructure: 0.48,
      essayLength: 0.28,
    },
  },
  {
    model: 'SFT-Gen · Qwen3-VL-8B-Instruct',
    setting: 'Five-fold cross-validation',
    score: 0.492,
    metrics: {
      lexicalAccuracy: 0.595,
      lexicalDiversity: 0.547,
      coherence: 0.57,
      grammaticalAccuracy: 0.569,
      grammaticalDiversity: 0.591,
      punctuationAccuracy: 0.503,
      argumentClarity: 0.205,
      justifyingPersuasiveness: 0.404,
      organizationalStructure: 0.486,
      essayLength: 0.455,
    },
  },
  {
    model: 'DLOM · Qwen3-VL-8B-Instruct',
    setting: 'Five-fold cross-validation',
    score: 0.504,
    metrics: {
      lexicalAccuracy: 0.594,
      lexicalDiversity: 0.544,
      coherence: 0.562,
      grammaticalAccuracy: 0.58,
      grammaticalDiversity: 0.587,
      punctuationAccuracy: 0.498,
      argumentClarity: 0.251,
      justifyingPersuasiveness: 0.425,
      organizationalStructure: 0.517,
      essayLength: 0.477,
    },
  },
  {
    model: 'DLOM-GF · Qwen3-VL-8B-Instruct',
    setting: 'Five-fold cross-validation',
    score: 0.516,
    metrics: {
      lexicalAccuracy: 0.624,
      lexicalDiversity: 0.551,
      coherence: 0.569,
      grammaticalAccuracy: 0.589,
      grammaticalDiversity: 0.613,
      punctuationAccuracy: 0.506,
      argumentClarity: 0.251,
      justifyingPersuasiveness: 0.447,
      organizationalStructure: 0.527,
      essayLength: 0.479,
    },
  },
];
const board: Leaderboard = {
  headline:
    'A follow-up study reports mean quadratic weighted kappa across the ten EssayJudge traits. The three trained systems use Qwen3-VL-8B-Instruct and five-fold cross-validation. The authors include CAFES as an inference-only reference from prior work.',
  parts: {
    lexicalAccuracy: { name: 'Lexical accuracy', unit: 'score', better: 'higher' },
    lexicalDiversity: { name: 'Lexical diversity', unit: 'score', better: 'higher' },
    coherence: { name: 'Coherence', unit: 'score', better: 'higher' },
    grammaticalAccuracy: { name: 'Grammatical accuracy', unit: 'score', better: 'higher' },
    grammaticalDiversity: { name: 'Grammatical diversity', unit: 'score', better: 'higher' },
    punctuationAccuracy: { name: 'Punctuation accuracy', unit: 'score', better: 'higher' },
    argumentClarity: { name: 'Argument clarity', unit: 'score', better: 'higher' },
    justifyingPersuasiveness: { name: 'Justifying persuasiveness', unit: 'score', better: 'higher' },
    organizationalStructure: { name: 'Organizational structure', unit: 'score', better: 'higher' },
    essayLength: { name: 'Essay length', unit: 'score', better: 'higher' },
  },
  benchmark: 'essayjudge',
  terms: 'Results from Table 2 on page 6 and Section 4.2 of arXiv:2603.14891.',
  url: 'https://arxiv.org/abs/2603.14891',
  feed: 'https://arxiv.org/pdf/2603.14891',
  static: 'paper',
  async fetch() {
    return paperChartRows(board.feed, '72ce772f595a756afa598b91fb49e3697e86e2b2f768bf42fec7fcc591f893b7', rows);
  },
};
export default board;
