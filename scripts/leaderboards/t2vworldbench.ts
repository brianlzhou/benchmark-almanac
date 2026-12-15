import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 't2vworldbench',
  paper: '2507.18107',
  terms: 'Results from Table 2 of arXiv:2507.18107. The paper lists CC BY-NC-SA 4.0.',
  headline:
    'Table 2 reports the published average across six areas of world knowledge. The evaluation combines human and automatic ratings of quality, realism, relevance and consistency.',
  parts: {
    physics: { name: 'Physics', unit: 'score', better: 'higher' },
    nature: { name: 'Nature', unit: 'score', better: 'higher' },
    activity: { name: 'Activity', unit: 'score', better: 'higher' },
    culture: { name: 'Culture', unit: 'score', better: 'higher' },
    causality: { name: 'Causality', unit: 'score', better: 'higher' },
    object: { name: 'Object', unit: 'score', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T2',
      digest: '96c476d55dadf7478348',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      model: 0,
      score: 7,
      figureDigest: '58e384284c042b072141',
      weightRows: {
        '1': true,
        '2': true,
        '3': false,
        '4': false,
        '5': true,
        '6': false,
        '7': false,
        '8': false,
        '9': true,
        '10': false,
      },
      parameterCounts: { '1': 14, '2': 2, '5': 10, '9': 5 },
      metrics: { physics: 1, nature: 2, activity: 3, culture: 4, causality: 5, object: 6 },
    },
  ],
});
