import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'chart-hqa',
  paper: '2503.04095',
  terms: 'Results from Table 3, Table 4 of arXiv:2503.04095. The paper lists CC BY 4.0.',
  headline:
    'Table 3 reports accuracy on Chart-HQA and the relative decline from ChartQA. Table 4 breaks accuracy down by answer type and reports the variance.',
  harnesses: 'system',
  parts: {
    integer: { name: 'Integer', unit: '%', better: 'higher' },
    decimal: { name: 'Decimal', unit: '%', better: 'higher' },
    boolean: { name: 'Boolean', unit: '%', better: 'higher' },
    text: { name: 'Text', unit: '%', better: 'higher' },
  },
  stats: {
    chartQA: { name: 'ChartQA accuracy', unit: '%', better: 'higher' },
    decline: { name: 'Relative decline', unit: '%', better: 'lower' },
    variance: { name: 'Variance', unit: 'score', better: 'lower' },
  },
  blocks: [
    {
      anchor: 'S4.T3',
      digest: 'cbdc671aa3aa46e07bb1',
      rows: [3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21],
      model: 0,
      score: 5,
      figureDigest: '210d5c66262f01d15546',
      names: { '14': 'Qwen2.5-VL-7B', '17': 'Qwen2.5-VL-72B' },
      params: [2, 1, 'billions'],
      metrics: { chartQA: 3, decline: 7 },
      supplements: [
        {
          anchor: 'S4.T4',
          digest: '0af3ab229a615c3bffcf',
          rows: [3, 4, 5, 6, 7, 8, 9, 10, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21],
          model: 0,
          metrics: { integer: 3, decimal: 4, boolean: 5, text: 6, variance: 7 },
          figureDigest: '1662ee768b7c25820e6f',
        },
      ],
    },
  ],
});
