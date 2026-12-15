import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'deltabench',
  paper: '2502.19361',
  terms: 'Results from Table 2, Table 3 of arXiv:2502.19361. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 6 reports overall F1 and four domain scores for process reward models and language model critics. Table 7 gives average hit rates for the six reward models.',
  aliases: { 'DeepSeek-V3': 'deepseek-v3', 'DeepSeek-R1': 'deepseek-r1' },
  parts: {
    math: { name: 'Math', unit: '%', better: 'higher' },
    code: { name: 'Code', unit: '%', better: 'higher' },
    pCB: { name: 'PCB', unit: '%', better: 'higher' },
    general: { name: 'General', unit: '%', better: 'higher' },
  },
  stats: {
    recall: { name: 'Recall', unit: '%', better: 'higher' },
    precision: { name: 'Precision', unit: '%', better: 'higher' },
    hitRate1: { name: 'Hit rate@1', unit: '%', better: 'higher' },
    hitRate3: { name: 'Hit rate@3', unit: '%', better: 'higher' },
    hitRate5: { name: 'Hit rate@5', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S3.T2',
      digest: '0b9011f31f684d82da81',
      rows: [3, 4, 5, 6, 7, 8],
      model: 0,
      score: 3,
      figureDigest: 'c26dfd09745fcba2976c',
      metrics: { math: 4, code: 5, pCB: 6, general: 7, recall: 1, precision: 2 },
      supplements: [
        {
          anchor: 'S3.T3',
          digest: 'fbba80caecfa077a5cbe',
          rows: [2, 3, 4, 5, 6, 7],
          model: 0,
          metrics: { hitRate1: 1, hitRate3: 2, hitRate5: 3 },
          labels: {
            'Skywork-o1-Qwen-2.5-1.5B': 'Skywork-o1-Open-PRM-Qwen-2.5-1.5B',
            'Skywork-o1-Qwen-2.5-7B': 'Skywork-o1-Open-PRM-Qwen-2.5-7B',
          },
          figureDigest: 'f39424a768779fe3f414',
        },
      ],
    },
    {
      anchor: 'S3.T2',
      digest: '0b9011f31f684d82da81',
      rows: [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26],
      model: 0,
      score: 3,
      figureDigest: 'c26dfd09745fcba2976c',
      metrics: { math: 4, code: 5, pCB: 6, general: 7, recall: 1, precision: 2 },
    },
  ],
});
