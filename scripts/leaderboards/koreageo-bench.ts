import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'koreageo-bench',
  paper: '2506.03371',
  terms: 'Results from Table 2 of arXiv:2506.03371. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 2 reports top-1 accuracy under three input conditions. The headline uses the strictest threshold of 0.1 km. The paper also gives accuracy within 1, 20 and 100 km.',
  stats: {
    street: { name: 'Within 1 km', unit: '%', better: 'higher' },
    city: { name: 'Within 20 km', unit: '%', better: 'higher' },
    regional: { name: 'Within 100 km', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S3.T2',
      digest: 'c6b5cf4368a461b34eb0',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      model: 0,
      score: 1,
      figureDigest: 'f42a9f8c0c6fbd244be7',
      names: { '10': 'Qwen2-VL-72B-Instruct', '11': 'Llama-3.2-90B-Vision-Instruct' },
      setting: 'Image only',
      metrics: { street: 2, city: 3, regional: 4 },
    },
    {
      anchor: 'S3.T2',
      digest: 'c6b5cf4368a461b34eb0',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      model: 0,
      score: [5, 1, 'directional'],
      figureDigest: 'f42a9f8c0c6fbd244be7',
      names: { '10': 'Qwen2-VL-72B-Instruct', '11': 'Llama-3.2-90B-Vision-Instruct' },
      setting: 'Image and functional caption',
      metrics: { street: [6, 1, 'directional'], city: [7, 1, 'directional'], regional: [8, 1, 'directional'] },
    },
    {
      anchor: 'S3.T2',
      digest: 'c6b5cf4368a461b34eb0',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      model: 0,
      score: [9, 1, 'directional'],
      figureDigest: 'f42a9f8c0c6fbd244be7',
      names: { '10': 'Qwen2-VL-72B-Instruct', '11': 'Llama-3.2-90B-Vision-Instruct' },
      setting: 'Image and high-risk caption',
      metrics: { street: [10, 1, 'directional'], city: [11, 1, 'directional'], regional: [12, 1, 'directional'] },
    },
  ],
});
