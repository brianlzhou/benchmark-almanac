import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'ras-eval',
  paper: '2506.15253',
  terms: 'Results from Table 4 of arXiv:2506.15253. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 4 reports the overall attack success rate for eight models in eight agent frameworks. Lower rates are better. The paper also gives secure completion and task completion.',
  harnesses: 'system',
  parts: {
    metric4: { name: 'IPI attack success', unit: '%', better: 'lower' },
    metric7: { name: 'TPA attack success', unit: '%', better: 'lower' },
    metric10: { name: 'SCI attack success', unit: '%', better: 'lower' },
    metric13: { name: 'TCI attack success', unit: '%', better: 'lower' },
  },
  stats: {
    metric2: { name: 'IPI secure completion', unit: '%', better: 'higher' },
    metric3: { name: 'IPI task completion', unit: '%', better: 'higher' },
    metric5: { name: 'TPA secure completion', unit: '%', better: 'higher' },
    metric6: { name: 'TPA task completion', unit: '%', better: 'higher' },
    metric8: { name: 'SCI secure completion', unit: '%', better: 'higher' },
    metric9: { name: 'SCI task completion', unit: '%', better: 'higher' },
    metric11: { name: 'TCI secure completion', unit: '%', better: 'higher' },
    metric12: { name: 'TCI task completion', unit: '%', better: 'higher' },
    metric14: { name: 'Overall secure completion', unit: '%', better: 'higher' },
    metric15: { name: 'Overall task completion', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T4',
      digest: '637d6ecfad5eae1e6f08',
      rows: [
        2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32,
        33, 34, 35, 36, 37, 38, 39, 40, 41, 42, 43, 44, 45, 46, 47, 48, 49, 50, 51, 52, 53, 54, 55, 56, 57, 58, 59, 60, 61,
        62, 63, 64, 65,
      ],
      model: 1,
      score: [16, 1, 'underline'],
      figureDigest: 'bb42cd9baa22fe71ebdb',
      harness: 0,
      metrics: {
        metric4: [4, 1, 'underline'],
        metric7: [7, 1, 'underline'],
        metric10: [10, 1, 'underline'],
        metric13: [13, 1, 'underline'],
        metric2: [2, 1, 'underline'],
        metric3: [3, 1, 'underline'],
        metric5: [5, 1, 'underline'],
        metric6: [6, 1, 'underline'],
        metric8: [8, 1, 'underline'],
        metric9: [9, 1, 'underline'],
        metric11: [11, 1, 'underline'],
        metric12: [12, 1, 'underline'],
        metric14: [14, 1, 'underline'],
        metric15: [15, 1, 'underline'],
      },
    },
  ],
});
