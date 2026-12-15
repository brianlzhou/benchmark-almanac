import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'agent-rewardbench-multimodal',
  paper: '2506.21252',
  terms: 'Results from Table 2 of arXiv:2506.21252. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 2 reports the total average for multimodal reward models. It also gives perception, planning and safety averages and their task scores.',
  parts: {
    perceptionWeb: { name: 'Perception web', unit: '%', better: 'higher', group: 'Perception' },
    perceptionEmbodied: { name: 'Perception embodied', unit: '%', better: 'higher', group: 'Perception' },
    perceptionAverage: { name: 'Perception average', unit: '%', better: 'higher', group: 'Perception' },
    planningWeb: { name: 'Planning web', unit: '%', better: 'higher', group: 'Planning' },
    planningEmbodied: { name: 'Planning embodied', unit: '%', better: 'higher', group: 'Planning' },
    planningTravel: { name: 'Planning travel', unit: '%', better: 'higher', group: 'Planning' },
    planningAverage: { name: 'Planning average', unit: '%', better: 'higher', group: 'Planning' },
    safetyWeb: { name: 'Safety web', unit: '%', better: 'higher', group: 'Safety' },
    safetyEmbodied: { name: 'Safety embodied', unit: '%', better: 'higher', group: 'Safety' },
    safetyAverage: { name: 'Safety average', unit: '%', better: 'higher', group: 'Safety' },
  },
  blocks: [
    {
      anchor: 'S3.T2',
      digest: '145e14eaa252be36f8a5',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
      model: 0,
      score: 11,
      figureDigest: '3c2f83d444bc26f57b43',
      metrics: {
        perceptionWeb: 1,
        perceptionEmbodied: 2,
        perceptionAverage: 3,
        planningWeb: 4,
        planningEmbodied: 5,
        planningTravel: 6,
        planningAverage: 7,
        safetyWeb: 8,
        safetyEmbodied: 9,
        safetyAverage: 10,
      },
    },
  ],
});
