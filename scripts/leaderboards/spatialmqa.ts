import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'spatialmqa',
  paper: '2505.19015',
  terms: 'Results from Table 4, Table 5 of arXiv:2505.19015. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 4 reports accuracy averaged over three runs. Table 5 breaks down instruction-tuned accuracy by question type and spatial axis. Only open models have results on the full test set.',
  parts: {
    outOfImage: { name: 'Out of image' },
    firstPerson: { name: 'First person' },
    thirdPerson: { name: 'Third person' },
    xAxis: { name: 'X axis' },
    yAxis: { name: 'Y axis' },
    zAxis: { name: 'Z axis' },
  },
  stats: {
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    recall: { name: 'Recall', unit: '%', better: 'higher' },
    f1: { name: 'F1', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T4',
      digest: 'd71f76bd12792d5fd95d',
      rows: [2, 3, 4, 5, 6, 7, 8],
      model: 0,
      score: 5,
      figureDigest: '2a2c5b78a20c384fb6d4',
      setting: 'Direct inference',
      trialCount: 3,
      metrics: { precision: 2, recall: 3, f1: 4 },
    },
    {
      anchor: 'S4.T4',
      digest: 'd71f76bd12792d5fd95d',
      rows: [2, 3, 4, 5, 6, 7, 8],
      model: 0,
      score: 10,
      figureDigest: '2a2c5b78a20c384fb6d4',
      settings: {
        '2': 'Instruction tuning · FULL',
        '3': 'Instruction tuning · LoRA',
        '4': 'Instruction tuning · LoRA',
        '5': 'Instruction tuning · LoRA',
        '6': 'Instruction tuning · LoRA',
        '7': 'Instruction tuning · LoRA',
        '8': 'Instruction tuning · LoRA',
      },
      trialCount: 3,
      metrics: { precision: 7, recall: 8, f1: 9 },
      supplements: [
        {
          anchor: 'S5.T5',
          digest: '8b092225137154f40089',
          rows: [2, 3, 4, 5, 6, 7, 8],
          model: 0,
          metrics: { outOfImage: 2, firstPerson: 3, thirdPerson: 4, xAxis: 5, yAxis: 6, zAxis: 7 },
          figureDigest: 'b7bd62a292fb04bd4349',
        },
      ],
    },
  ],
});
