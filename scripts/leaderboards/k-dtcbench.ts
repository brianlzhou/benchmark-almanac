import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'k-dtcbench',
  paper: '2411.19103',
  terms: 'Results from Table 1 of arXiv:2411.19103. The paper lists CC BY-NC-ND 4.0.',
  headline:
    'Table 1 reports multiple-choice accuracy on 240 questions about Korean documents, tables and charts in K-DTCBench.',
  blocks: [
    {
      anchor: 'S3.T1',
      digest: 'f322c8d8a0698ab699d1',
      rows: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
      model: 0,
      score: 4,
      figureDigest: '42623eb53f2fe1001448',
      names: {
        '3': 'VARCO-VISION-14B',
        '11': 'GPT-4o-mini (snapshot unspecified)',
        '12': 'GPT-4V (snapshot unspecified)',
        '13': 'GPT-4o (snapshot unspecified)',
      },
      weightRows: {
        '3': true,
        '4': true,
        '5': true,
        '6': true,
        '7': true,
        '8': true,
        '9': true,
        '10': true,
        '11': false,
        '12': false,
        '13': false,
      },
    },
  ],
});
