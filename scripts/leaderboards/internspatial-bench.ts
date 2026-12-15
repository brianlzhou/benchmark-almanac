import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'internspatial-bench',
  paper: '2506.18385',
  terms: 'Results from Table 2 of arXiv:2506.18385. The paper lists CC BY 4.0.',
  headline:
    'Table 2 gives average accuracy across five spatial tasks. The gains for InternVL-Spatial-8B are percentage points relative to InternVL2.5-8B.',
  parts: {
    positionComparison: { name: 'Position comparison' },
    sizeComparison: { name: 'Size comparison' },
    rotationEstimation: { name: 'Rotation estimation' },
    objectCounting: { name: 'Object counting' },
    existenceEstimation: { name: 'Existence estimation' },
  },
  stats: {
    positionComparisonGain: { name: 'Position comparison gain', unit: 'score', better: 'higher' },
    sizeComparisonGain: { name: 'Size comparison gain', unit: 'score', better: 'higher' },
    rotationEstimationGain: { name: 'Rotation estimation gain', unit: 'score', better: 'higher' },
    objectCountingGain: { name: 'Object counting gain', unit: 'score', better: 'higher' },
    existenceEstimationGain: { name: 'Existence estimation gain', unit: 'score', better: 'higher' },
    totalGain: { name: 'Average gain', unit: 'score', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T2',
      digest: 'be261315e57779c72568',
      rows: [1, 2, 3, 4, 5],
      model: 0,
      score: 6,
      figureDigest: '24df163ee3891e3f80ff',
      metrics: { positionComparison: 1, sizeComparison: 2, rotationEstimation: 3, objectCounting: 4, existenceEstimation: 5 },
    },
    {
      anchor: 'S4.T2',
      digest: 'be261315e57779c72568',
      rows: [6],
      model: 0,
      score: 6,
      figureDigest: '24df163ee3891e3f80ff',
      metrics: {
        positionComparison: 1,
        sizeComparison: 2,
        rotationEstimation: 3,
        objectCounting: 4,
        existenceEstimation: 5,
        positionComparisonGain: [1, 1, 'parentheses'],
        sizeComparisonGain: [2, 1, 'parentheses'],
        rotationEstimationGain: [3, 1, 'parentheses'],
        objectCountingGain: [4, 1, 'parentheses'],
        existenceEstimationGain: [5, 1, 'parentheses'],
        totalGain: [6, 1, 'parentheses'],
      },
    },
  ],
});
