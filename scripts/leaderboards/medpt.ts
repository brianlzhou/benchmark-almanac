import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'medpt',
  paper: '2511.11878',
  terms: 'Results from Table 3 of arXiv:2511.11878. The paper lists CC BY 4.0.',
  headline:
    'Table 3 gives macro F1 for the original 20-specialty MedPT classification test. Each split reserves 20% for testing. The authors compare zero-shot and few-shot prompting with five epochs of fine-tuning.',
  stats: {
    macroPrecision: { name: 'Macro precision', unit: 'score', better: 'higher' },
    macroRecall: { name: 'Macro recall', unit: 'score', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S5.T3',
      digest: '4d0bb5f4896843f374d8',
      rows: [9, 10, 11, 12],
      model: 1,
      score: 4,
      figureDigest: '5da7d72000b9864c8402',
      names: { '9': 'Qwen3-1.7B', '10': 'Qwen3-1.7B', '11': 'Qwen3-1.7B', '12': 'Qwen3-1.7B (MedPT fine-tune)' },
      settings: { '9': 'Zero-shot', '10': '3-shot', '11': '5-shot', '12': 'Fine-tuned for five epochs' },
      parameterCounts: { '9': 1.7, '10': 1.7, '11': 1.7, '12': 1.7 },
      metrics: { macroPrecision: 2, macroRecall: 3 },
    },
  ],
});
