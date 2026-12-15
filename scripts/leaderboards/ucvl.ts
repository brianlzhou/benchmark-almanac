import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'ucvl',
  paper: '2502.09325',
  terms: 'Results from TABLE IV, TABLE V of arXiv:2502.09325. The paper lists CC BY-NC-SA 4.0.',
  headline:
    'Table IV gives the authors’ weighted total across six video tasks on a scale from zero to 100. Table V repeats the evaluation with four different frame counts.',
  parts: {
    anomalyDetection: { name: 'Anomaly detection', unit: '%', better: 'higher' },
    anomalyClassification: { name: 'Anomaly classification', unit: '%', better: 'higher' },
    multipleChoice: { name: 'Multiple choice', unit: '%', better: 'higher' },
    eventDescription: { name: 'Event description', unit: '%', better: 'higher' },
    anomalyDescription: { name: 'Anomaly description', unit: '%', better: 'higher' },
    temporalGrounding: { name: 'Temporal grounding', unit: '%', better: 'higher' },
  },
  stats: {
    '8Frames': { name: '8 frames', unit: '%', better: 'higher' },
    '16Frames': { name: '16 frames', unit: '%', better: 'higher' },
    '32Frames': { name: '32 frames', unit: '%', better: 'higher' },
    '64Frames': { name: '64 frames', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T4',
      digest: '562cbd12b3f53d33d2a2',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      model: 0,
      score: 8,
      figureDigest: '0acea9660653f63575ac',
      names: { '1': 'LLaVA-OneVision-0.5B', '5': 'LLaVA-OneVision-7B' },
      metrics: {
        anomalyDetection: 2,
        anomalyClassification: 3,
        multipleChoice: 4,
        eventDescription: 5,
        anomalyDescription: 6,
        temporalGrounding: 7,
      },
      supplements: [
        {
          anchor: 'S4.T5',
          digest: '6764ab4c637e164e7e40',
          rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
          model: 0,
          metrics: { '8Frames': 2, '16Frames': 3, '32Frames': 4, '64Frames': 5 },
          figureDigest: '18e9458268e599dc97ea',
        },
      ],
    },
  ],
});
