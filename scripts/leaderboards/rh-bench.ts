import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'rh-bench',
  paper: '2505.21523',
  terms: 'Results from Table 1 of arXiv:2505.21523. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 1 reports RH-AUC across reasoning lengths. Higher scores indicate a better balance between reasoning accuracy and visual perception. The paper also reports average lengths and training data sizes.',
  parts: { perception: { name: 'Perception' }, reasoning: { name: 'Reasoning' } },
  stats: {
    perceptionLength: { name: 'Perception length', unit: 'tokens' },
    reasoningLength: { name: 'Reasoning length', unit: 'tokens' },
    perceptionTrainingExamples: { name: 'Perception training examples', unit: 'count' },
    reasoningTrainingExamples: { name: 'Reasoning training examples', unit: 'count' },
  },
  blocks: [
    {
      anchor: 'S5.T1',
      digest: '9c8b5dcba23fcd0b5da7',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10],
      model: 0,
      score: 8,
      figureDigest: '7d0487f46fed1785115d',
      setting: 1,
      parameterCounts: { '2': 3, '3': 3, '4': 3, '5': 7, '6': 7, '7': 7, '8': 7, '9': 7, '10': 7 },
      metrics: {
        perception: 2,
        reasoning: 4,
        perceptionLength: 3,
        reasoningLength: 5,
        perceptionTrainingExamples: [6, 1, 'kilo'],
        reasoningTrainingExamples: [7, 1, 'kilo'],
      },
    },
  ],
});
