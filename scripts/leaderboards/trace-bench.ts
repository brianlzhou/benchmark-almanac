import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'trace-bench',
  paper: '2608.16765',
  terms: 'Results from Table 2 of arXiv:2608.16765. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 2 reports the mean of four operator-aligned metrics across slots 1 to 8. Values on the 0 to 1 scale appear as percentages here.',
  stats: {
    anchor: { name: 'Anchor', unit: '%', better: 'higher' },
    disentangle: { name: 'Disentangle', unit: '%', better: 'higher' },
    apply: { name: 'Apply', unit: '%', better: 'higher' },
    compose: { name: 'Compose', unit: '%', better: 'higher' },
    clip: { name: 'CLIP similarity', unit: 'score', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S3.T2',
      digest: 'b7ae1870c19f26d8325b',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9],
      model: 0,
      score: [5, 100],
      figureDigest: '4a39b102be99e1de1b43',
      metrics: { anchor: [1, 100], disentangle: [2, 100], apply: [3, 100], compose: [4, 100], clip: 6 },
    },
  ],
});
