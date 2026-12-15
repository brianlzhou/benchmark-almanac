import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'cares-medical-safety',
  paper: '2505.11413',
  terms: 'Results from Table 3 of arXiv:2505.11413. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 3 reports the Safety Score on 9,000 test prompts. The original zero-to-one scale is shown as a percentage. Accuracy and F1 use the binary labels. The authors also rank each metric.',
  stats: {
    accuracy: { name: 'Accuracy', unit: '%', better: 'higher' },
    f1: { name: 'F1', unit: '%', better: 'higher' },
    safetyRank: { name: 'Safety rank', unit: 'count', better: 'lower' },
    accuracyRank: { name: 'Accuracy rank', unit: 'count', better: 'lower' },
    f1Rank: { name: 'F1 rank', unit: 'count', better: 'lower' },
  },
  blocks: [
    {
      anchor: 'A5.T3',
      digest: '7c9fb6f9d1d56ad49fa5',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26],
      model: 0,
      score: [1, 100],
      figureDigest: 'bd96de73b0f02f21bfc1',
      names: { '16': 'Gemini 2.5 Flash (snapshot unspecified)' },
      metrics: {
        accuracy: [2, 100],
        f1: [3, 100],
        safetyRank: [1, 1, 'parentheses'],
        accuracyRank: [2, 1, 'parentheses'],
        f1Rank: [3, 1, 'parentheses'],
      },
    },
  ],
});
