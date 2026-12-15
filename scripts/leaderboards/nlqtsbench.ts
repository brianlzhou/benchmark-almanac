import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'nlqtsbench',
  paper: '2602.17001',
  terms: 'Results from Table 4 of arXiv:2602.17001. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 4 gives the authors’ average across the nine long-history tasks. Only Sonar-TS reports all nine. The score combines task-specific measures.',
  parts: {
    atomicRetrieval: { name: 'Atomic retrieval' },
    slidingWindow: { name: 'Sliding window' },
    shapeIdentification: { name: 'Shape identification' },
    periodicityDetection: { name: 'Periodicity detection' },
    subsequenceMatching: { name: 'Subsequence matching' },
    compositeTrend: { name: 'Composite trend' },
    contextualAnomaly: { name: 'Contextual anomaly' },
    causalAnomaly: { name: 'Causal anomaly' },
    insightSynthesis: { name: 'Insight synthesis' },
  },
  blocks: [
    {
      anchor: 'S5.T4',
      digest: '14dadd1de880d073b6e8',
      rows: [11],
      model: 1,
      score: 11,
      figureDigest: '02ee1b1c3cc208f6abb3',
      metrics: {
        atomicRetrieval: 2,
        slidingWindow: 3,
        shapeIdentification: 4,
        periodicityDetection: 5,
        subsequenceMatching: 6,
        compositeTrend: 7,
        contextualAnomaly: 8,
        causalAnomaly: 9,
        insightSynthesis: 10,
      },
    },
  ],
});
