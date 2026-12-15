import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'cockpit-routing-benchmark-qwen',
  paper: '2609.25195',
  terms: 'Results from Table 2 of arXiv:2609.25195. The paper lists CC BY 4.0.',
  headline:
    'Table 2 reports task success on 134 cases. The two delegated configurations use a separate backend model. Latency covers only the 80 turns completed successfully by all configurations.',
  stats: {
    tool: { name: 'Tool F1', unit: 'score', better: 'higher' },
    argument: { name: 'Argument accuracy', unit: '%', better: 'higher' },
    reply: { name: 'Reply quality', unit: '%', better: 'higher' },
    shortTaskLatency: { name: 'Short-task latency', unit: 'seconds', better: 'lower' },
    multiStepLatency: { name: 'Multi-step latency', unit: 'seconds', better: 'lower' },
    meanLatency: { name: 'Mean latency', unit: 'seconds', better: 'lower' },
  },
  blocks: [
    {
      anchor: 'S4.T2',
      digest: '24e93f5555ba83ef7f68',
      rows: [2, 3, 4, 5],
      model: 0,
      score: 3,
      figureDigest: 'c3f0b9d2ba3865386cac',
      names: {
        '2': 'Qwen Audio 3.0 Realtime Plus',
        '3': 'Qwen Audio 3.0 Realtime Plus',
        '4': 'Qwen3.8-Max',
        '5': 'Qwen Audio 3.0 Realtime Plus',
      },
      setting: 0,
      modelPools: {
        '3': ['Qwen Audio 3.0 Realtime Plus', 'Qwen3.8-Max'],
        '5': ['Qwen Audio 3.0 Realtime Plus', 'Qwen3.8-Max'],
      },
      metrics: { tool: 1, argument: 2, reply: 4 },
      supplements: [
        {
          anchor: 'S4.T2',
          digest: '1d0432430fa4ffa69232',
          rows: [2, 3, 4, 5],
          model: 0,
          metrics: { shortTaskLatency: 1, multiStepLatency: 2, meanLatency: 3 },
          figureDigest: 'c3f0b9d2ba3865386cac',
        },
      ],
    },
  ],
});
