import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'vmbench-motion',
  paper: '2503.10076',
  terms: 'Results from Table 3 of arXiv:2503.10076. The paper lists CC BY-NC-SA 4.0.',
  headline:
    'Table 3 gives the authors’ overall percentage and five motion measures for each video generator. Tables 1 and 2 evaluate agreement with human judgments separately.',
  parts: {
    commonsenseAdherence: { name: 'Commonsense adherence', unit: '%', better: 'higher' },
    motionSmoothness: { name: 'Motion smoothness', unit: '%', better: 'higher' },
    objectIntegrity: { name: 'Object integrity', unit: '%', better: 'higher' },
    perceptibleAmplitude: { name: 'Perceptible amplitude', unit: '%', better: 'higher' },
    temporalCoherence: { name: 'Temporal coherence', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T3',
      digest: '83d0d578bf7cc02fad88',
      rows: [1, 2, 3, 4, 5, 6],
      model: 0,
      score: 1,
      figureDigest: '35d4a189dc436d8e1f80',
      openWeights: true,
      metrics: {
        commonsenseAdherence: 2,
        motionSmoothness: 3,
        objectIntegrity: 4,
        perceptibleAmplitude: 5,
        temporalCoherence: 6,
      },
    },
  ],
});
