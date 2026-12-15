import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'muse-reasoning-segmentation',
  paper: '2312.02228',
  terms: 'Results from Table 1 of arXiv:2312.02228. The paper lists CC BY 4.0.',
  headline:
    'Table 1 gives overall test gIoU on MUSE. The authors also report cumulative IoU, results by target count and validation scores. They use merged target masks for SEEM and the original LISA.',
  parts: {
    few: { name: 'Few targets', unit: '%', better: 'higher', group: 'Test gIoU' },
    many: { name: 'Many targets', unit: '%', better: 'higher', group: 'Test gIoU' },
    fewC: { name: 'Few targets', unit: '%', better: 'higher', group: 'Test cIoU' },
    manyC: { name: 'Many targets', unit: '%', better: 'higher', group: 'Test cIoU' },
  },
  stats: {
    tf: { name: 'Compute (TFLOPs)', unit: 'score', better: 'lower' },
    valG: { name: 'Validation gIoU', unit: '%', better: 'higher' },
    valC: { name: 'Validation cIoU', unit: '%', better: 'higher' },
    testC: { name: 'Test cIoU', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S5.T1',
      digest: '799a131465349bd1e0a5',
      rows: [3, 4, 5, 6, 8, 9, 10, 12],
      model: 0,
      score: 9,
      figureDigest: '0d0dac58b3959442ee7e',
      names: { '5': 'LISA-7B rec with LLaVA-13B', '6': 'LISA-7B aug', '10': 'LISA-Llama2-13B aug' },
      settings: {
        '3': 'Merged target masks',
        '4': 'Merged target masks',
        '5': 'Two-step segmentation',
        '6': 'MUSE training',
        '9': 'Merged target masks',
        '10': 'MUSE training',
      },
      modelPools: { '5': ['LISA-7B', 'LLaVA-13B (version unspecified)'] },
      metrics: { few: 5, many: 7, fewC: 6, manyC: 8, tf: 2, valG: 3, valC: 4, testC: 10 },
    },
  ],
});
