import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'pdi-bench',
  paper: '2605.15185',
  terms: 'Results from Table 1 of arXiv:2605.15185. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 1 reports the mean physical residual with a 95% interval. Lower scores represent more realistic motion. The ground-truth row provides a reference and is excluded.',
  stats: {
    scaleResidual: { name: 'Scale residual', unit: 'score', better: 'lower' },
    trajectoryResidual: { name: 'Trajectory residual', unit: 'score', better: 'lower' },
    rigidityResidual: { name: 'Rigidity residual', unit: 'score', better: 'lower' },
    pdiSD: { name: 'PDI score SD', unit: 'score' },
    outlier: { name: 'Outlier rate', unit: '%', better: 'lower' },
    mathPass: { name: 'MathPass', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T1',
      digest: 'b2a0d29b7c252617ee02',
      rows: [2, 3, 4, 5, 6, 7],
      model: 1,
      score: 2,
      figureDigest: '5e70e9fb9f8ef4d35e6d',
      names: {
        '4': 'Veo 3.1 (variant unspecified)',
        '5': 'Wan 2.2 (variant unspecified)',
        '6': 'Sora (variant unspecified)',
        '7': 'HunyuanVideo (variant unspecified)',
      },
      low: [3, 1, 'lower'],
      high: [3, 1, 'upper'],
      metrics: { scaleResidual: 4, trajectoryResidual: 5, rigidityResidual: 6, pdiSD: 7, outlier: 8, mathPass: 9 },
    },
  ],
});
