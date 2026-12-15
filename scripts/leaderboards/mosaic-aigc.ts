import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'mosaic-aigc',
  paper: '2608.28009',
  terms: 'Results from Table 3 of arXiv:2608.28009. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 3 reports overall detection AUROC on MOSAIC as a percentage. A second measure gives true positive rate at a 5% false positive rate.',
  parts: {
    interleaved: { name: 'Interleaved' },
    statisticalHijacking: { name: 'Statistical hijacking' },
    translation: { name: 'Translation' },
    paraphrase: { name: 'Paraphrase' },
    promptInjection: { name: 'Prompt injection' },
    characterOrEncoding: { name: 'Character or encoding' },
    recursive: { name: 'Recursive' },
    domainOrFormat: { name: 'Domain or format' },
  },
  stats: { tpr5: { name: 'True positive rate at 5% false positives', unit: '%', better: 'higher' } },
  blocks: [
    {
      anchor: 'S4.T3',
      digest: '1f2ac02fdb71bff06035',
      rows: [6, 7, 9, 10, 11, 12, 13, 14, 15, 16],
      model: 0,
      score: 9,
      figureDigest: '6d1e67c383e832817f54',
      names: { '6': 'RoBERTa-Base (MOSAIC detector)', '7': 'RoBERTa-Large (MOSAIC detector)' },
      metrics: {
        interleaved: 1,
        statisticalHijacking: 2,
        translation: 3,
        paraphrase: 4,
        promptInjection: 5,
        characterOrEncoding: 6,
        recursive: 7,
        domainOrFormat: 8,
        tpr5: 10,
      },
    },
  ],
});
