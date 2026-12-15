import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'faithbench',
  paper: '2410.13210',
  terms: 'Results from Table 2 of arXiv:2410.13210. The paper lists CC BY-SA 4.0.',
  headline:
    'Table 2 reports balanced accuracy against human labels on FaithBench. Unwanted and questionable hallucinations count as positive. The authors also report macro F1.',
  stats: { macroF1: { name: 'Macro F1', unit: '%', better: 'higher' } },
  blocks: [
    {
      anchor: 'S3.T2',
      digest: 'd4d8e45b6f2d9b8f0455',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      model: 0,
      score: 1,
      figureDigest: '2a81d206ac935837ad32',
      names: {
        '6': 'GPT-4-Turbo (snapshot unspecified)',
        '7': 'GPT-4o (snapshot unspecified)',
        '8': 'GPT-4 (snapshot unspecified)',
        '9': 'GPT-3.5-Turbo (snapshot unspecified)',
      },
      settings: { '6': 'Zero-shot', '7': 'Zero-shot', '8': 'Zero-shot', '9': 'Zero-shot' },
      metrics: { macroF1: 2 },
    },
  ],
});
