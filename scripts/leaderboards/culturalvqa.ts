import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'culturalvqa',
  paper: '2407.10920',
  terms: 'Results from Table 2 of arXiv:2407.10920. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 2 reports the LAVE accuracy averaged over the eleven countries of CulturalVQA. The country columns use the same runs.',
  parts: {
    countryBrazil: { name: 'Brazil', unit: '%', better: 'higher', group: 'Country' },
    countryCanada: { name: 'Canada', unit: '%', better: 'higher', group: 'Country' },
    countryChina: { name: 'China', unit: '%', better: 'higher', group: 'Country' },
    countryEthiopia: { name: 'Ethiopia', unit: '%', better: 'higher', group: 'Country' },
    countryGermany: { name: 'Germany', unit: '%', better: 'higher', group: 'Country' },
    countryIndia: { name: 'India', unit: '%', better: 'higher', group: 'Country' },
    countryIran: { name: 'Iran', unit: '%', better: 'higher', group: 'Country' },
    countryNigeria: { name: 'Nigeria', unit: '%', better: 'higher', group: 'Country' },
    countryRwanda: { name: 'Rwanda', unit: '%', better: 'higher', group: 'Country' },
    countryTurkey: { name: 'Turkey', unit: '%', better: 'higher', group: 'Country' },
    countryUSA: { name: 'USA', unit: '%', better: 'higher', group: 'Country' },
  },
  blocks: [
    {
      anchor: 'S5.T2',
      digest: '5eb2c48c71f1abe632c9',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9],
      model: 1,
      score: 13,
      figureDigest: '8cd6ad7f4354cede33b8',
      transpose: true,
      weightRows: { '1': true, '2': true, '3': true, '4': true, '5': true, '6': true, '7': false, '8': false, '9': false },
      metrics: {
        countryBrazil: 2,
        countryCanada: 3,
        countryChina: 4,
        countryEthiopia: 5,
        countryGermany: 6,
        countryIndia: 7,
        countryIran: 8,
        countryNigeria: 9,
        countryRwanda: 10,
        countryTurkey: 11,
        countryUSA: 12,
      },
    },
  ],
});
