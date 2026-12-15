import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'webapp1k-2025',
  paper: '2505.09027',
  terms: 'Results from Table 6, Table 22, Table 8 of arXiv:2505.09027. The paper lists CC BY 4.0.',
  headline:
    'Table 6 reports pass@1 on the WebApp1K test-driven development tasks. Tables 8 and 22 give a separate test-last comparison and median lines of code for selected models.',
  stats: {
    pass5: { name: 'Pass@5', unit: '%', better: 'higher' },
    pass10: { name: 'Pass@10', unit: '%', better: 'higher' },
    medianLinesOfCode: { name: 'Median lines of code', unit: 'count' },
    testLastPass1: { name: 'Test-last pass@1', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S3.T6',
      digest: '63954a8fbdec5a170cf9',
      rows: [1, 2, 3],
      model: 0,
      score: [1, 100],
      figureDigest: '48ce9a62697ce995130f',
      metrics: { pass5: [2, 100], pass10: [3, 100] },
    },
    {
      anchor: 'S3.T6',
      digest: '63954a8fbdec5a170cf9',
      rows: [6, 8, 12],
      model: 0,
      score: [1, 100],
      figureDigest: '48ce9a62697ce995130f',
      metrics: { pass5: [2, 100], pass10: [3, 100] },
    },
    {
      anchor: 'S3.T6',
      digest: '63954a8fbdec5a170cf9',
      rows: [4, 5, 7, 9, 10, 11],
      model: 0,
      score: [1, 100],
      figureDigest: '48ce9a62697ce995130f',
      metrics: { pass5: [2, 100], pass10: [3, 100] },
      supplements: [
        {
          anchor: 'A5.T22',
          digest: '3ade04675ea173b0e328',
          rows: [4, 11, 13, 6, 8, 7],
          model: 0,
          metrics: { medianLinesOfCode: 1 },
          figureDigest: 'a85235d182b881fdc57c',
        },
      ],
    },
    {
      anchor: 'S3.T6',
      digest: '63954a8fbdec5a170cf9',
      rows: [13, 14, 15, 16, 17, 18, 19],
      model: 0,
      score: [1, 100],
      figureDigest: '48ce9a62697ce995130f',
      metrics: { pass5: [2, 100], pass10: [3, 100] },
      supplements: [
        {
          anchor: 'A5.T22',
          digest: '3ade04675ea173b0e328',
          rows: [10, 12, 3, 9, 14, 1, 2],
          model: 0,
          metrics: { medianLinesOfCode: 1 },
          figureDigest: 'a85235d182b881fdc57c',
        },
        {
          anchor: 'S3.T8',
          digest: 'd11cdff07c8a7d99467c',
          rows: [2, 1, 3, 4, 6, 5, 7],
          model: 0,
          metrics: { testLastPass1: [2, 100] },
          figureDigest: 'f56495ee70790fa02b6a',
        },
      ],
    },
  ],
});
