import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'express-bench',
  paper: '2503.11117',
  terms:
    'Results from Table 2, Table 7, Table 5, Table 6 of arXiv:2503.11117. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 2 reports correctness after active exploration. The authors report passive systems only on a separate metric that omits answer grounding. Table 5 isolates the two exploration modules. Table 6 varies the visual model. Table 7 adds navigation metrics.',
  harnesses: 'system',
  stats: {
    oracle: { name: 'Correctness without answer grounding', unit: '%', better: 'higher' },
    efficiency: { name: 'Path efficiency', unit: '%', better: 'higher' },
    distance: { name: 'Final geodesic distance (meters)', unit: 'score', better: 'lower' },
    normalizedPathLength: { name: 'Normalized path length', unit: 'score', better: 'higher' },
    averageConfidence: { name: 'Average confidence', unit: 'score', better: 'higher' },
    pathLengthWeightedConfidence: { name: 'Path length-weighted confidence', unit: 'score', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S5.T2',
      digest: 'a8366fc4a3f01f97a3fd',
      rows: [17, 18, 19, 20],
      model: 0,
      score: 1,
      figureDigest: '7b7e2b4012918264ea42',
      names: { '20': 'Fine-EQA' },
      metrics: { oracle: 2, efficiency: 3, distance: 4 },
      supplements: [
        {
          anchor: 'S5.T7',
          digest: '74a16933c1de34951f3c',
          rows: [1, 2, 3, 4],
          model: 0,
          metrics: { normalizedPathLength: 1, averageConfidence: 2, pathLengthWeightedConfidence: 3 },
          labels: { 'Fine-EQA (Ours)': 'Fine-EQA' },
          figureDigest: '9b5b0e588ffb35c52e0f',
        },
      ],
    },
    {
      anchor: 'S5.T5',
      digest: '1adddf757fca1d68dc97',
      rows: [2],
      model: 0,
      score: 1,
      figureDigest: '6200c8b322efc886c162',
      names: { '2': 'Fine-EQA' },
      setting: 'Without GOE',
      metrics: { oracle: 2, efficiency: 3, distance: 4 },
    },
    {
      anchor: 'S5.T6',
      digest: '6bfff8b49190842c0978',
      rows: [1, 2],
      model: 0,
      score: 1,
      figureDigest: '6adea234ce22f33bb764',
      harnessNames: { '1': 'Fine-EQA', '2': 'Fine-EQA' },
      metrics: { oracle: 2, efficiency: 3, distance: 4 },
    },
  ],
});
