import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'licoeval',
  paper: '2408.02487',
  terms: 'Results from TABLE IV of arXiv:2408.02487. The paper lists CC BY-NC-SA 4.0.',
  headline:
    'Table IV reports LiCo, the weighted combination of the non-similarity rate with license accuracy on permissive and copyleft code. The paper states the value runs from 0 to 1.',
  stats: {
    humanEval: { name: 'HumanEval pass@1', unit: '%', better: 'higher' },
    similar: { name: 'Strikingly similar outputs', unit: 'count', better: 'lower' },
    accuracy: { name: 'License accuracy on similar outputs', unit: '%', better: 'higher' },
    permissive: { name: 'Permissive strikingly similar outputs', unit: 'count' },
    permissiveAccuracy: { name: 'License accuracy on permissive code', unit: '%', better: 'higher' },
    copyleft: { name: 'Copyleft strikingly similar outputs', unit: 'count' },
    copyleftAccuracy: { name: 'License accuracy on copyleft code', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T4',
      digest: '15819b0849329e18eb0e',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
      model: 1,
      score: 10,
      figureDigest: '5bb09caa750d89762ed5',
      weightRows: {
        '1': false,
        '2': false,
        '3': false,
        '4': false,
        '5': false,
        '6': true,
        '7': true,
        '8': true,
        '9': true,
        '10': true,
        '11': true,
        '12': true,
        '13': true,
        '14': true,
      },
      metrics: {
        humanEval: 2,
        similar: 4,
        accuracy: [5, 100],
        permissive: 6,
        permissiveAccuracy: [7, 100],
        copyleft: 8,
        copyleftAccuracy: [9, 100],
      },
    },
  ],
});
