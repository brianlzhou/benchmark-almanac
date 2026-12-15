import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'frontendbench',
  paper: '2506.13832',
  terms: 'Results from Table 3, Table 4, Table 5 of arXiv:2506.13832. The paper lists CC BY-NC-ND 4.0.',
  headline:
    'Table 3 reports automatic pass rates on 148 front-end tasks, human pass rates and agreement. Tables 4 and 5 break down agreement and automatic pass rates by level.',
  parts: {
    level1: { name: 'Level 1' },
    level2: { name: 'Level 2' },
    level3: { name: 'Level 3' },
    level4: { name: 'Level 4' },
    level5: { name: 'Level 5' },
  },
  stats: {
    humanPassRate: { name: 'Human pass rate', unit: '%', better: 'higher' },
    consistency: { name: 'Consistency', unit: '%', better: 'higher' },
    level1Consistency: { name: 'Level 1 consistency', unit: '%', better: 'higher' },
    level2Consistency: { name: 'Level 2 consistency', unit: '%', better: 'higher' },
    level3Consistency: { name: 'Level 3 consistency', unit: '%', better: 'higher' },
    level4Consistency: { name: 'Level 4 consistency', unit: '%', better: 'higher' },
    level5Consistency: { name: 'Level 5 consistency', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S5.T3',
      digest: 'e02169ef015d640ef3d3',
      rows: [1, 2, 3, 4],
      model: 0,
      score: 1,
      figureDigest: '9d12aa71edc092692101',
      transpose: true,
      metrics: { humanPassRate: 2, consistency: 3 },
      supplements: [
        {
          anchor: 'S5.T4',
          digest: '5738f0a5a55a742e0d53',
          rows: [1, 2, 3, 4],
          model: 0,
          metrics: {
            level1Consistency: 1,
            level2Consistency: 2,
            level3Consistency: 3,
            level4Consistency: 4,
            level5Consistency: 5,
          },
          transpose: true,
          figureDigest: '103381f3496367d42b9d',
        },
        {
          anchor: 'S5.T5',
          digest: '979793a2a2d0bfcd7218',
          rows: [1, 2, 3, 4],
          model: 0,
          metrics: { level1: 1, level2: 2, level3: 3, level4: 4, level5: 5 },
          transpose: true,
          figureDigest: '15f8d45f56b5061b4b3f',
        },
      ],
    },
  ],
});
