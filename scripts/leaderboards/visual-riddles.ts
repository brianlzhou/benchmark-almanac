import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'visual-riddles',
  paper: '2407.19474',
  terms: 'Results from Table 2, Table 1 of arXiv:2407.19474. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 2 reports multiple-choice accuracy over the 400 riddles. Table 1 reports the separate open-ended answers, where people rated each response.',
  stats: {
    cannotDetermine: { name: 'Cannot determine answers', unit: '%', better: 'lower' },
    excludingCannotDetermine: { name: 'Accuracy excluding cannot determine', unit: '%', better: 'higher' },
    withHint: { name: 'Accuracy with a hint', unit: '%', better: 'higher' },
    withAttribution: { name: 'Accuracy with attribution', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S5.T2',
      digest: '5f46cbf3df5fe1766e79',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10],
      model: 0,
      score: 1,
      figureDigest: '3762e90e3ff3ad42bb86',
      setting: 'Multiple choice',
      metrics: { cannotDetermine: 2, excludingCannotDetermine: 3, withHint: 4, withAttribution: 5 },
    },
    {
      anchor: 'S5.T1',
      digest: 'bae1d5ebf52cf8e1a2d2',
      rows: [1, 2, 3, 4, 5, 6],
      model: 1,
      score: 2,
      figureDigest: 'd04d2c6ca9787763b36a',
      setting: 'Open ended, rated by people',
    },
  ],
});
