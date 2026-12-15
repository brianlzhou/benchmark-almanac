import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'wcxb',
  paper: '2605.21097',
  terms: 'Results from Table 8, Table 5 of arXiv:2605.21097. The paper lists CC BY 4.0.',
  headline:
    'Table 8 reports held-out F1 on 511 pages. Tables 5 and 8 also report the same systems on the 1,497 development pages. The change is in percentage points.',
  stats: {
    devF1: { name: 'Development F1', unit: '%', better: 'higher' },
    change: { name: 'Test minus development F1 (points)', unit: 'score' },
    devPrecision: { name: 'Development precision', unit: '%', better: 'higher' },
    devRecall: { name: 'Development recall', unit: '%', better: 'higher' },
    latency: { name: 'Development time per page', unit: 'ms', better: 'lower' },
  },
  blocks: [
    {
      anchor: 'S6.T8',
      digest: 'c1ce1c19a418318c9f18',
      rows: [1, 2, 3, 4, 5, 6, 7],
      model: 0,
      score: [2, 100],
      figureDigest: '4a603e6fb8850943c309',
      metrics: { devF1: [1, 100], change: [3, 100] },
      supplements: [
        {
          anchor: 'S6.T5',
          digest: 'bdc086f7d35c7c975810',
          rows: [1, 3, 4, 5, 8, 12, 13],
          model: 0,
          metrics: { devPrecision: [3, 100], devRecall: [4, 100], latency: 5 },
          figureDigest: '53c6c6043db6ee93cdc6',
        },
      ],
    },
  ],
});
