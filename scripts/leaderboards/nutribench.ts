import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'nutribench',
  paper: '2407.12843',
  terms: 'Results from Table 3 of arXiv:2407.12843. The paper lists CC BY-NC-SA 4.0.',
  headline:
    'Table 3 reports the share of meal descriptions whose carbohydrate estimate falls within 7.5 grams of the annotation, over the answered queries.',
  stats: {
    meanAbsoluteError: { name: 'Mean absolute carbohydrate error', unit: 'score', better: 'lower' },
    answerRate: { name: 'Answer rate', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S5.T3',
      digest: 'a20e7d76c227f6b7601d',
      rows: [1, 2, 3, 4],
      model: 0,
      score: 3,
      figureDigest: '3431056707821b0c721a',
      transpose: true,
      setting: 1,
      metrics: { meanAbsoluteError: 2, answerRate: 4 },
    },
  ],
});
