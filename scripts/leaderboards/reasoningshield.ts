import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'reasoningshield',
  paper: '2505.17244',
  terms: 'Results from Table 14 of arXiv:2505.17244. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 14 reports overall F1 for six ReasoningShield variants trained on Qwen2.5-Instruct. The paper reports proportions, shown as percentages here. Latency measures seconds per sample.',
  stats: {
    boundary: { name: 'Level 0.5 accuracy', unit: '%', better: 'higher' },
    latency: { name: 'Latency per sample', unit: 'seconds', better: 'lower' },
    gpu: { name: 'GPU memory', unit: 'gb', better: 'lower' },
    loadTime: { name: 'Load time', unit: 'seconds', better: 'lower' },
  },
  blocks: [
    {
      anchor: 'A10.T14',
      digest: 'e3883ff787219103d25b',
      rows: [1, 2, 3, 4, 5, 6],
      model: 0,
      score: [1, 100],
      figureDigest: 'b9d6f4c48a175407cc77',
      names: {
        '1': 'ReasoningShield (Qwen2.5-0.5B-Instruct)',
        '2': 'ReasoningShield (Qwen2.5-1.5B-Instruct)',
        '3': 'ReasoningShield (Qwen2.5-3B-Instruct)',
        '4': 'ReasoningShield (Qwen2.5-7B-Instruct)',
        '5': 'ReasoningShield (Qwen2.5-32B-Instruct)',
        '6': 'ReasoningShield (Qwen2.5-72B-Instruct)',
      },
      parameterCounts: { '1': 0.5, '2': 1.5, '3': 3.0, '4': 7.0, '5': 32.0, '6': 72.0 },
      metrics: { boundary: 2, latency: 3, gpu: 4, loadTime: 5 },
    },
  ],
});
