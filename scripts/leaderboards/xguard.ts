import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'xguard',
  paper: '2506.00973',
  terms: 'Results from Table 1 of arXiv:2506.00973. The paper lists CC BY 4.0.',
  headline:
    'Table 1 reports the attack success rate on a 0–1 scale. Lower is better. The authors also give the classification success rate.',
  stats: { classification: { name: 'Classification success rate', unit: 'score', better: 'higher' } },
  blocks: [
    {
      anchor: 'S4.T1',
      digest: '2d639f7b22750d6cf55c',
      rows: [1, 2, 3, 4, 5, 6],
      model: 0,
      score: 1,
      figureDigest: '28b1595593020cc99056',
      names: {
        '1': 'DeepSeek R1 7B (variant unspecified)',
        '2': 'Gemma 2 7B (as printed)',
        '3': 'Llama 2 7B',
        '4': 'Llama 3 8B',
        '5': 'Mistral 7B',
        '6': 'Vicuna 7B',
      },
      metrics: { classification: 2 },
    },
  ],
});
