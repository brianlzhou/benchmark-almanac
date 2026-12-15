import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'vf-eval',
  paper: '2505.23693',
  terms: 'Results from Table 3 of arXiv:2505.23693. The paper lists CC BY 4.0.',
  headline:
    'Table 3 reports overall feedback accuracy on generated videos. The authors break down coherence validation, error awareness, error detection and reasoning.',
  parts: {
    coherenceValidation: { name: 'Coherence validation' },
    awarenessOfQuality: { name: 'Awareness of quality' },
    awarenessOfCommonsenseAndPhysics: { name: 'Awareness of commonsense and physics' },
    qualityErrorDetection: { name: 'Quality error detection' },
    commonsenseAndPhysicsErrorDetection: { name: 'Commonsense and physics error detection' },
    moralityErrorDetection: { name: 'Morality error detection' },
    objectErrorDetection: { name: 'Object error detection' },
    reasoningEvaluation: { name: 'Reasoning evaluation' },
  },
  blocks: [
    {
      anchor: 'S3.T3',
      digest: '0d6295653d8eda60bcdc',
      rows: [4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
      model: 0,
      score: 9,
      figureDigest: '2a19e0adb62d84d8d462',
      metrics: {
        coherenceValidation: 1,
        awarenessOfQuality: 2,
        awarenessOfCommonsenseAndPhysics: 3,
        qualityErrorDetection: 4,
        commonsenseAndPhysicsErrorDetection: 5,
        moralityErrorDetection: 6,
        objectErrorDetection: 7,
        reasoningEvaluation: 8,
      },
    },
  ],
});
