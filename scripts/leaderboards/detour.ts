import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'detour',
  paper: '2602.00352',
  terms: 'Results from Table 1, Table 2, Table 3 of arXiv:2602.00352. The paper lists CC BY-SA 4.0.',
  headline:
    'Tables 1 and 3 report accuracy across all modalities for Gemini 2.5 Pro only. Text and text-plus-image results are subsets. The memory setting uses three runs and the ablation uses one.',
  parts: { text: { name: 'Text' }, textAndImage: { name: 'Text and image' } },
  stats: {
    textWidth: { name: 'Text interval half-width', unit: '%' },
    imageWidth: { name: 'Text and image interval half-width', unit: '%' },
    queries: { name: 'Mean memory queries', unit: 'count' },
    correlation: { name: 'Query correlation', unit: 'score' },
  },
  blocks: [
    {
      anchor: 'S5.T1',
      digest: '39778f47104a3b5c4a52',
      rows: [1],
      model: 0,
      score: 1,
      figureDigest: 'd9c1adc8aee83ac5555a',
      setting: 'Memory agent',
      low: [1, 1, 'ciLow'],
      high: [1, 1, 'ciHigh'],
      trialCount: 3,
      supplements: [
        {
          anchor: 'S5.T1',
          digest: 'bc16c95d49aeba34e50e',
          rows: [1],
          model: 0,
          metrics: { text: 1, textAndImage: 2, textWidth: [1, 1, 'std'], imageWidth: [2, 1, 'std'] },
          figureDigest: 'd9c1adc8aee83ac5555a',
        },
        {
          anchor: 'S5.T2',
          digest: '19dbe48312a86ea4a68b',
          rows: [2],
          model: 0,
          metrics: { queries: 1, correlation: 2 },
          figureDigest: '806942166ceff08764ae',
        },
      ],
    },
    {
      anchor: 'S5.T3',
      digest: '694c2d3407f8a65c396a',
      rows: [1],
      model: 0,
      score: 1,
      figureDigest: '2cbdf837b64098557c1d',
      setting: 'Without memory agent',
      trialCount: 1,
      supplements: [
        {
          anchor: 'S5.T3',
          digest: 'fe0f877a117e87e476e3',
          rows: [1],
          model: 0,
          metrics: { text: 1, textAndImage: 2 },
          figureDigest: '2cbdf837b64098557c1d',
        },
      ],
    },
  ],
});
