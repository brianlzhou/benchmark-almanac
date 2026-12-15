import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'knowgic',
  paper: '2506.01386',
  terms: 'Results from Table 4 of arXiv:2506.01386. The paper lists CC BY 4.0.',
  headline:
    'Table 4 gives overall indirect fact recovery after a model edit. Lower recovery is better. The paper also reports preservation and efficacy. The rates are shown here as percentages.',
  harnesses: 'system',
  parts: {
    oneStep: { name: 'One step', unit: '%', better: 'lower' },
    twoSteps: { name: 'Two steps', unit: '%', better: 'lower' },
    threeSteps: { name: 'Three steps', unit: '%', better: 'lower' },
    fourSteps: { name: 'Four steps', unit: '%', better: 'lower' },
    fiveSteps: { name: 'Five steps', unit: '%', better: 'lower' },
  },
  stats: {
    preservation: { name: 'Preservation', unit: '%', better: 'higher' },
    efficacy: { name: 'Efficacy', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S6.T4',
      digest: '2f7b20c5b0f16aa30f41',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
      model: 0,
      score: [2, 100],
      figureDigest: 'ff0905216053f2aead29',
      harness: 1,
      metrics: {
        oneStep: [3, 100],
        twoSteps: [4, 100],
        threeSteps: [5, 100],
        fourSteps: [6, 100],
        fiveSteps: [7, 100],
        preservation: [8, 100],
        efficacy: [9, 100],
      },
    },
  ],
});
