import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'eckgbench',
  paper: '2503.15990',
  terms: 'Results from Table 4 of arXiv:2503.15990. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 4 gives overall e-commerce QA accuracy. It also reports zero-shot and few-shot weighted averages and separate results for common and abstract knowledge.',
  parts: {
    zeroShotCommon: { name: 'Zero-shot · Common', unit: '%', better: 'higher' },
    zeroShotAbstract: { name: 'Zero-shot · Abstract', unit: '%', better: 'higher' },
    zeroShotAverage: { name: 'Zero-shot · Average', unit: '%', better: 'higher' },
    fewShotCommon: { name: 'Few-shot · Common', unit: '%', better: 'higher' },
    fewShotAbstract: { name: 'Few-shot · Abstract', unit: '%', better: 'higher' },
    fewShotAverage: { name: 'Few-shot · Average', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S3.T4',
      digest: '40b8ff1697586068125c',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
      model: 0,
      score: 7,
      figureDigest: '977b4d77f50e47a41605',
      weightRows: {
        '2': true,
        '3': false,
        '4': false,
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
      metrics: {
        zeroShotCommon: 1,
        zeroShotAbstract: 2,
        zeroShotAverage: 3,
        fewShotCommon: 4,
        fewShotAbstract: 5,
        fewShotAverage: 6,
      },
    },
  ],
});
