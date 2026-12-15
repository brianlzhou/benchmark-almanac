import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'vilbench',
  paper: '2503.20271',
  terms: 'Results from Table 6 of arXiv:2503.20271. The paper lists CC BY 4.0.',
  headline:
    'Table 6 gives the accuracy of each process reward model averaged over four solution generators and four candidate counts. The separate columns give accuracy when selecting from two, four, eight or sixteen solutions.',
  stats: {
    bestOf2: { name: 'Best of 2', unit: '%', better: 'higher' },
    bestOf4: { name: 'Best of 4', unit: '%', better: 'higher' },
    bestOf8: { name: 'Best of 8', unit: '%', better: 'higher' },
    bestOf16: { name: 'Best of 16', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T6',
      digest: '5b13d55ef5716765ca33',
      rows: [1, 2, 3, 4, 5],
      model: 0,
      score: 5,
      figureDigest: 'cde5860192b82651366c',
      names: { '1': 'Qwen2.5-VL-3B', '2': 'LLaVA-OneVision-7B', '3': 'Qwen2.5-VL-7B', '5': 'ViLPRM' },
      metrics: { bestOf2: 1, bestOf4: 2, bestOf8: 3, bestOf16: 4 },
    },
  ],
});
