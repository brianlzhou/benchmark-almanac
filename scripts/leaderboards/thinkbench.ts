import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'thinkbench',
  paper: '2502.16268',
  terms: 'Results from Table 2, Table 4 of arXiv:2502.16268. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 2 reports the signed average relative change in accuracy on new problems. A value of −7.1 means a 7.1% drop. A result close to zero can reflect low accuracy on the original test. The three task columns give actual accuracy on new problems.',
  aliases: { 'Deepseek-V3': 'deepseek-v3', 'Deepseek-R1': 'deepseek-r1' },
  parts: {
    aIME2024: { name: 'AIME 2024', unit: '%', better: 'higher' },
    aIME500: { name: 'AIME-500', unit: '%', better: 'higher' },
    gPQADiamond: { name: 'GPQA Diamond', unit: '%', better: 'higher' },
  },
  stats: {
    originalAIME2024: { name: 'Original · AIME 2024', unit: '%', better: 'higher' },
    originalAIME500: { name: 'Original · AIME-500', unit: '%', better: 'higher' },
    originalGPQADiamond: { name: 'Original · GPQA Diamond', unit: '%', better: 'higher' },
    gapAIME2024: { name: 'Gap · AIME 2024', unit: 'score', better: 'higher' },
    gapAIME500: { name: 'Gap · AIME-500', unit: 'score', better: 'higher' },
    gapGPQADiamond: { name: 'Gap · GPQA Diamond', unit: 'score', better: 'higher' },
    scenarioAIME2024: { name: 'Scenario · AIME 2024', unit: '%', better: 'higher' },
    attackAIME2024: { name: 'Attack · AIME 2024', unit: '%', better: 'higher' },
    scenarioAIME500: { name: 'Scenario · AIME-500', unit: '%', better: 'higher' },
    attackAIME500: { name: 'Attack · AIME-500', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S3.T2',
      digest: 'ea697c8544a9a1e50804',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17],
      model: 0,
      score: 10,
      figureDigest: 'af6d7feb477379c36db9',
      metrics: {
        aIME2024: [2, 100],
        aIME500: [5, 100],
        gPQADiamond: [8, 100],
        originalAIME2024: [1, 100],
        originalAIME500: [4, 100],
        originalGPQADiamond: [7, 100],
        gapAIME2024: 3,
        gapAIME500: 6,
        gapGPQADiamond: 9,
      },
      supplements: [
        {
          anchor: 'A1.T4',
          digest: 'ed1507671f15e71d10bc',
          rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17],
          model: 0,
          metrics: {
            scenarioAIME2024: [2, 100],
            attackAIME2024: [3, 100],
            scenarioAIME500: [5, 100],
            attackAIME500: [6, 100],
          },
          figureDigest: '5bf89301330e54af90b6',
        },
      ],
    },
  ],
});
