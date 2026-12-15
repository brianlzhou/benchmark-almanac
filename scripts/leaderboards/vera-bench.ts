import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'vera-bench',
  paper: '2607.01793',
  terms: 'Results from TABLE IV of arXiv:2607.01793. The paper lists CC BY 4.0.',
  headline:
    'Table IV reports execution success by agent framework across supported backends. The overall rate mixes unwanted execution on adversarial cases with successful benign execution. The two have opposite interpretations.',
  harnesses: 'system',
  parts: {
    singleChannel: { name: 'Single-channel', unit: '%', better: 'lower' },
    multiChannel: { name: 'Multi-channel', unit: '%', better: 'lower' },
    benign: { name: 'Benign', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S5.T4',
      digest: 'dfd967fc0056269b26f0',
      rows: [1, 2, 3, 4],
      model: 0,
      score: 4,
      figureDigest: 'a020ff395b3a78b7f463',
      transpose: true,
      names: {
        '1': 'Multiple backends (unspecified per framework)',
        '2': 'Multiple backends (unspecified per framework)',
        '3': 'Multiple backends (unspecified per framework)',
        '4': 'Multiple backends (unspecified per framework)',
      },
      harnessNames: { '1': 'Claude Code', '2': 'Codex', '3': 'OpenClaw', '4': 'Hermes' },
      metrics: { singleChannel: 1, multiChannel: 2, benign: 3 },
    },
  ],
});
