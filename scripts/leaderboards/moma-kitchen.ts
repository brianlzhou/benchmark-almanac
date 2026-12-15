import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'moma-kitchen',
  paper: '2503.11081',
  terms:
    'Results from Table 3, Table 2, Table 4 of arXiv:2503.11081. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 3 reports the manipulation success rate at the highest-ranked location in each test scene. Top five averages success across the five highest-ranked locations. Tables 2 and 4 add affordance metrics and ablations.',
  stats: {
    top5: { name: 'Top five success rate', unit: '%', better: 'higher' },
    rootMeanSquareError: { name: 'Root mean square error', unit: 'score', better: 'lower' },
    logMeanSquareError: { name: 'Log mean square error', unit: 'score', better: 'lower' },
    pearsonCorrelation: { name: 'Pearson correlation', unit: 'score', better: 'higher' },
    similarity: { name: 'Similarity', unit: 'score', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T3',
      digest: '590582011f5a7883dae0',
      rows: [2, 3, 4, 5],
      model: 0,
      score: [1, 100],
      figureDigest: 'cb174f063750179a52e7',
      transpose: true,
      metrics: { top5: [2, 100] },
      supplements: [
        {
          anchor: 'S4.T2',
          digest: '9db584d52a2536ec9149',
          rows: [3, 2, 1, 4],
          model: 0,
          metrics: { rootMeanSquareError: 1, logMeanSquareError: 2, pearsonCorrelation: 3, similarity: 4 },
          figureDigest: '89ed9c6de078d85c67af',
        },
      ],
    },
    {
      anchor: 'S4.T4',
      digest: '60aafa178260a9b23f03',
      rows: [2, 3, 4],
      model: 0,
      score: [5, 100],
      figureDigest: '9543dc5cf0f0ec456a5d',
      names: { '2': 'NavAff', '3': 'NavAff', '4': 'NavAff' },
      settings: { '2': 'w/o robot information', '3': 'w/o VAM', '4': 'w/o global point cloud' },
      metrics: { rootMeanSquareError: 1, logMeanSquareError: 2, pearsonCorrelation: 3, similarity: 4 },
    },
  ],
});
