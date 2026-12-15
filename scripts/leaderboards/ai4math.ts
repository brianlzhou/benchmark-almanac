import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'ai4math',
  paper: '2505.18978',
  terms: 'Results from Table 2, Table 3 of arXiv:2505.18978. The paper lists CC BY-NC-SA 4.0.',
  headline:
    'Tables 2 and 3 compare success rates on 105 questions in Spanish. English translations provide paired controls. The authors use McNemar’s test to compare the two languages.',
  stats: {
    english: { name: 'English translation', unit: '%', better: 'higher' },
    statistic: { name: 'McNemar statistic', unit: 'score' },
    pValue: { name: 'p-value', unit: 'score' },
  },
  blocks: [
    {
      anchor: 'S4.T2',
      digest: '225ce23e7bafa24f8e2d',
      rows: [1, 2, 3, 4, 5, 6],
      model: 0,
      score: 2,
      figureDigest: '55f7149b05f298d705c9',
      setting: 'Zero-shot',
      metrics: { english: 1, statistic: 3, pValue: 4 },
    },
    {
      anchor: 'S4.T3',
      digest: '9e93b6a4810ed73cedb7',
      rows: [1, 2, 3, 4, 5, 6],
      model: 0,
      score: 2,
      figureDigest: 'f38d29776d89022d57ab',
      setting: 'Chain of thought',
      metrics: { english: 1, statistic: 3, pValue: 4 },
    },
  ],
});
