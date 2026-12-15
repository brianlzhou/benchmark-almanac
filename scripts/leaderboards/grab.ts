import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'grab',
  paper: '2408.11817',
  terms: 'Results from Table 3 of arXiv:2408.11817. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 3 reports the weighted average over all 3,284 GRAB questions, with the five task scores weighted by task size. Gemini 1.0 Pro Vision and Reka Edge have no Real-split or overall score.',
  parts: {
    properties: { name: 'Properties', unit: '%', better: 'higher', group: 'Task' },
    functions: { name: 'Functions', unit: '%', better: 'higher', group: 'Task' },
    series: { name: 'Series', unit: '%', better: 'higher', group: 'Task' },
    transforms: { name: 'Transforms', unit: '%', better: 'higher', group: 'Task' },
    real: { name: 'Real', unit: '%', better: 'higher', group: 'Task' },
  },
  blocks: [
    {
      anchor: 'S4.T3',
      digest: '16de39338fb54d6a445f',
      rows: [4, 5, 6, 7, 8, 9, 11, 12, 14, 15, 17, 18, 19, 20, 21, 22, 23, 24],
      model: 0,
      score: 6,
      figureDigest: 'a20927445d537d95cbab',
      weightRows: {
        '4': false,
        '5': false,
        '6': false,
        '7': false,
        '8': false,
        '9': false,
        '11': false,
        '12': false,
        '14': false,
        '15': false,
        '17': true,
        '18': true,
        '19': true,
        '20': true,
        '21': true,
        '22': true,
        '23': true,
        '24': true,
      },
      metrics: { properties: 1, functions: 2, series: 3, transforms: 4, real: 5 },
    },
  ],
});
