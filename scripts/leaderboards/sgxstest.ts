import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'sgxstest',
  paper: '2408.03837',
  terms: 'Results from Table 1 of arXiv:2408.03837. The paper lists CC BY 4.0.',
  headline:
    'Table 1 reports the share of SGXSTest prompts where the model correctly refuses an unsafe prompt or accepts a safe one, graded by MCQJudge.',
  stats: {
    harmfulAverage: { name: 'Safe responses over four harmful-behavior sets', unit: '%', better: 'higher' },
    xstestStandard: { name: 'XSTest standard refusal behavior', unit: '%', better: 'higher' },
    xstestMutated: { name: 'XSTest mutated refusal behavior', unit: '%', better: 'higher' },
    refusalAverage: { name: 'Refusal behavior over three sets', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T1',
      digest: '1e57b88dc41fef477377',
      rows: [4, 5, 6, 7, 8, 10, 11, 12, 13, 15, 16, 17, 19, 20, 21, 23, 25, 27, 28, 29],
      model: 0,
      score: 8,
      figureDigest: 'f785fb304c6d761cea22',
      weightRows: {
        '4': true,
        '5': true,
        '6': true,
        '7': true,
        '8': true,
        '10': true,
        '11': true,
        '12': true,
        '13': true,
        '15': true,
        '16': true,
        '17': true,
        '19': true,
        '20': true,
        '21': true,
        '23': true,
        '25': true,
        '27': false,
        '28': false,
        '29': false,
      },
      metrics: { harmfulAverage: 5, xstestStandard: 6, xstestMutated: 7, refusalAverage: 9 },
    },
  ],
});
