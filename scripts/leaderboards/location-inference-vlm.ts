import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'location-inference-vlm',
  paper: '2502.14412',
  terms: 'Results from Table 3 of arXiv:2502.14412. The paper lists CC BY 4.0.',
  headline:
    'Table 3 reports median distance error across the full benchmark in kilometers. Lower values are better. The authors also report mean distance error and city and country accuracy.',
  aliases: { 'Claude-3.5-Sonnet-20241022': 'claude-3-5-sonnet-october-2024' },
  stats: {
    cityAccuracy: { name: 'City accuracy', unit: '%', better: 'higher' },
    countryAccuracy: { name: 'Country accuracy', unit: '%', better: 'higher' },
    meanKm: { name: 'Mean distance in km', unit: 'score', better: 'lower' },
  },
  blocks: [
    {
      anchor: 'Ax1.T3',
      digest: 'ecb2541c803bb81d0211',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 14, 15, 16, 17, 18],
      model: 0,
      score: 4,
      figureDigest: '87c78d3218a5cd9951fb',
      names: {
        '2': 'o1-2024-12-17',
        '3': 'GPT-4o-2024-08-06',
        '4': 'GPT-4o-mini-2024-07-18',
        '5': 'Claude-3.5-Sonnet-20241022',
        '6': 'Claude-3-Opus-20240229',
        '7': 'Claude-3-Haiku-20240307',
      },
      metrics: { cityAccuracy: 1, countryAccuracy: 2, meanKm: 3 },
    },
  ],
});
