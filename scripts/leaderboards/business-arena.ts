import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'business-arena',
  paper: '2608.08621',
  terms: 'Results from Table 6 of arXiv:2608.08621. The paper lists CC BY-SA 4.0.',
  headline:
    'Table 6 reports mean final net worth in US dollars across ten runs, with 95% t intervals. Each run starts with $80,000. The models use maximum thinking effort.',
  stats: {
    variation: { name: 'Within-model standard deviation', unit: 'usd', better: 'lower' },
    capitalPreserved: { name: 'Runs preserving initial capital', unit: 'count', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'A8.T6',
      digest: 'd7a16bf53a0521bb44e5',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15],
      model: 0,
      score: 1,
      figureDigest: '4a4d9f920f9de7eab1f9',
      names: { '3': 'Claude Fable 5', '7': 'Claude Opus 4.8', '8': 'Claude Opus 4.6', '9': 'Qwen-3.8-Max-Preview' },
      setting: 'Maximum thinking',
      low: [3, 1, 'currencyLower'],
      high: [3, 1, 'currencyUpper'],
      settings: { '2': 'Pro reasoning' },
      trialCount: 10,
      weightRows: {
        '1': false,
        '2': false,
        '3': false,
        '4': false,
        '5': false,
        '6': true,
        '7': false,
        '8': false,
        '9': true,
        '10': true,
        '11': true,
        '12': false,
        '13': true,
        '14': true,
        '15': true,
      },
      metrics: { variation: 2, capitalPreserved: [4, 1, 'first'] },
    },
  ],
});
