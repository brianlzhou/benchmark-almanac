import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'projdevbench',
  paper: '2602.01655',
  terms: 'Results from Table 2 of arXiv:2602.01655. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 2 weights execution at 80% and code review at 20%. The rows compare complete agents and the models they run.',
  harnesses: 'system',
  parts: { easy: { name: 'Easy' }, hard: { name: 'Hard' } },
  stats: {
    easyExecution: { name: 'Easy execution', unit: '%', better: 'higher' },
    easyCodeReview: { name: 'Easy code review', unit: '%', better: 'higher' },
    hardExecution: { name: 'Hard execution', unit: '%', better: 'higher' },
    hardCodeReview: { name: 'Hard code review', unit: '%', better: 'higher' },
    overallExecution: { name: 'Overall execution', unit: '%', better: 'higher' },
    overallCodeReview: { name: 'Overall code review', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T2',
      digest: 'a1d53b133b65acc8f680',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17],
      model: 1,
      score: 10,
      figureDigest: 'cd07de48467141f520ab',
      names: {
        '3': 'Claude Sonnet 4.5',
        '5': 'Claude Sonnet 4.5',
        '8': 'Claude Sonnet 4.5',
        '11': 'Claude Sonnet 4.5',
        '17': 'Claude Sonnet 4.5',
      },
      harness: 0,
      metrics: {
        easy: 4,
        hard: 7,
        easyExecution: 2,
        easyCodeReview: 3,
        hardExecution: 5,
        hardCodeReview: 6,
        overallExecution: 8,
        overallCodeReview: 9,
      },
    },
  ],
});
