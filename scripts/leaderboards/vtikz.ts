import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'vtikz',
  paper: '2505.04670',
  terms: 'Results from Table 3 of arXiv:2505.04670. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 3 reports mean similarity across rendering configurations and a separate line score. The setting records modality, N and temperature.',
  stats: { lineScore: { name: 'Line score', unit: '%', better: 'higher' } },
  blocks: [
    {
      anchor: 'S5.T3',
      digest: 'c69057f787af703693bd',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      model: 0,
      score: 4,
      figureDigest: 'fc41e90ff52bd860bb6b',
      settings: {
        '1': 'Text · N = 1 · Temperature 0.7',
        '2': 'Text · N = 1 · Temperature 0.7',
        '3': 'Text · N = 1 · Temperature 0.7',
        '4': 'Text · N = 1 · Temperature 0.7',
        '5': 'Text · N = 1 · Temperature 0.7',
        '6': 'Text · N = 5 · Temperature 0.7',
        '7': 'Text · N = 5 · Temperature 1.5',
        '8': 'Text · N = 5 · Temperature 0.7',
        '9': 'Text · N = 5 · Temperature 0.7',
        '10': 'Text+Image · N = 5 · Temperature 0.7',
      },
      metrics: { lineScore: 5 },
    },
  ],
});
