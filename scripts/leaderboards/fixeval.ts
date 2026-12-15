import type { Leaderboard } from './types.ts';
import { paperChartRows } from '../lib/boards/arxiv-throttled.ts';
import { completePaperScores, type PaperComponents } from '../lib/boards/complete-paper-scores.ts';

// Table IV p. 5 L19–36, checked verdict rows L31 and L34. Table III p. 5 L11 and L14. Section IV p. 4 L23–49.
const rows: PaperComponents[] = [
  {
    model: 'CodeT5-base (FixEval fine-tuned)',
    metrics: {
      javaPass1: 10.94,
      javaPass3: 18.77,
      javaPass5: 22.66,
      javaPass10: 27.96,
      javaTca1: 44.99,
      javaTca3: 38.8,
      javaTca5: 35.87,
      javaTca10: 32.9,
      javaBleu: 62.54,
      javaEm: 2.45,
      javaSm: 73.93,
      javaDm: 53.29,
      javaCodeBleu: 63.71,
      javaCa: 64.23,
      pythonPass1: 7.32,
      pythonPass3: 13.94,
      pythonPass5: 17.47,
      pythonPass10: 22.63,
      pythonTca1: 48.75,
      pythonTca3: 41.16,
      pythonTca5: 38.37,
      pythonTca10: 34.88,
      pythonBleu: 64.67,
      pythonEm: 2.97,
      pythonSm: 68.45,
      pythonDm: 56.04,
      pythonCodeBleu: 63.28,
      pythonCa: 92.7,
    },
    setting: 'With verdict, beam size 5, 10 outputs per input',
  },
];

const board: Leaderboard = {
  benchmark: 'fixeval',
  url: 'https://arxiv.org/abs/2206.07796',
  feed: 'https://arxiv.org/pdf/2206.07796',
  terms: 'Results from arXiv:2206.07796.',
  static: 'paper',
  headline:
    'We average Java and Python execution Pass@1 with equal weight. The authors sample two program pairs per test problem and run all available test cases.',
  parts: {
    javaPass1: { name: 'Java Pass@1', unit: '%', better: 'higher', group: 'Language' },
    pythonPass1: { name: 'Python Pass@1', unit: '%', better: 'higher', group: 'Language' },
  },
  stats: {
    javaPass3: { name: 'Java Pass@3', unit: '%', better: 'higher' },
    javaPass5: { name: 'Java Pass@5', unit: '%', better: 'higher' },
    javaPass10: { name: 'Java Pass@10', unit: '%', better: 'higher' },
    javaTca1: { name: 'Java top-1 test case average', unit: '%', better: 'higher' },
    javaTca3: { name: 'Java top-3 test case average', unit: '%', better: 'higher' },
    javaTca5: { name: 'Java top-5 test case average', unit: '%', better: 'higher' },
    javaTca10: { name: 'Java top-10 test case average', unit: '%', better: 'higher' },
    javaBleu: { name: 'Java BLEU', unit: 'score', better: 'higher' },
    javaEm: { name: 'Java exact match', unit: '%', better: 'higher' },
    javaSm: { name: 'Java syntax match', unit: '%', better: 'higher' },
    javaDm: { name: 'Java dataflow match', unit: '%', better: 'higher' },
    javaCodeBleu: { name: 'Java CodeBLEU', unit: 'score', better: 'higher' },
    javaCa: { name: 'Java compilation accuracy', unit: '%', better: 'higher' },
    pythonPass3: { name: 'Python Pass@3', unit: '%', better: 'higher' },
    pythonPass5: { name: 'Python Pass@5', unit: '%', better: 'higher' },
    pythonPass10: { name: 'Python Pass@10', unit: '%', better: 'higher' },
    pythonTca1: { name: 'Python top-1 test case average', unit: '%', better: 'higher' },
    pythonTca3: { name: 'Python top-3 test case average', unit: '%', better: 'higher' },
    pythonTca5: { name: 'Python top-5 test case average', unit: '%', better: 'higher' },
    pythonTca10: { name: 'Python top-10 test case average', unit: '%', better: 'higher' },
    pythonBleu: { name: 'Python BLEU', unit: 'score', better: 'higher' },
    pythonEm: { name: 'Python exact match', unit: '%', better: 'higher' },
    pythonSm: { name: 'Python syntax match', unit: '%', better: 'higher' },
    pythonDm: { name: 'Python dataflow match', unit: '%', better: 'higher' },
    pythonCodeBleu: { name: 'Python CodeBLEU', unit: 'score', better: 'higher' },
    pythonCa: { name: 'Python compilation accuracy', unit: '%', better: 'higher' },
  },
  async fetch() {
    return paperChartRows(
      board.feed,
      'aad8885e12b6eb69949afe3fe65164790bbaa2d8dd224a708a1bf392de324aac',
      completePaperScores(rows, { kind: 'mean', keys: ['javaPass1', 'pythonPass1'] }),
    );
  },
};
export default board;
