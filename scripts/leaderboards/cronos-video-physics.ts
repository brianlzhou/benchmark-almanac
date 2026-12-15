import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'cronos-video-physics',
  paper: '2605.23699',
  terms: 'Results from Table 1 of arXiv:2605.23699. The paper lists CC BY 4.0.',
  headline:
    'Table 1 reports the success rate across all videos for video-to-video and image-to-video conditioning. The five individual metrics retain the paper’s zero-to-one scale.',
  stats: {
    backgroundStability: { name: 'Background stability', unit: 'score', better: 'higher' },
    motionSimilarity: { name: 'Motion similarity', unit: 'score', better: 'higher' },
    appearanceStability: { name: 'Appearance stability', unit: 'score', better: 'higher' },
    '3DShapeStability': { name: '3D shape stability', unit: 'score', better: 'higher' },
    physicalPlausibility: { name: 'Physical plausibility', unit: 'score', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T1',
      digest: '567579305c2cd9d62154',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      model: 1,
      score: [7, 100],
      figureDigest: 'abc2194d5e111f1c163f',
      setting: 0,
      metrics: {
        backgroundStability: 2,
        motionSimilarity: 3,
        appearanceStability: 4,
        '3DShapeStability': 5,
        physicalPlausibility: 6,
      },
    },
  ],
});
