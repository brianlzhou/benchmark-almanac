import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'coderepoqa',
  paper: '2412.14764',
  terms: 'Results from Table 3 of arXiv:2412.14764. The paper lists CC BY-NC-ND 4.0.',
  headline: 'Table 3 reports the average of BLEU, ROUGE-L, ROUGE-1 and edit similarity on the zero-to-one scale.',
  stats: {
    bleu: { name: 'BLEU', unit: 'score', better: 'higher' },
    rougeL: { name: 'ROUGE-L', unit: 'score', better: 'higher' },
    rouge1: { name: 'ROUGE-1', unit: 'score', better: 'higher' },
    edit: { name: 'Edit similarity', unit: 'score', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S3.T3',
      digest: 'e40f8ad4aec4a8c69914',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
      model: 0,
      score: 5,
      figureDigest: 'd965e2c473e185f6970e',
      transpose: true,
      names: {
        '3': 'Gemini 1.5 Flash (snapshot unspecified)',
        '4': 'Gemini 1.5 Pro (snapshot unspecified)',
        '5': 'Mistral Large 2 (snapshot unspecified)',
        '6': 'CodeQwen-1.5-Chat (7B)',
        '7': 'DeepSeek-Coder-V2 (236B, variant unspecified)',
        '8': 'DeepSeek-Coder-V2-Lite (16B, variant unspecified)',
        '9': 'DeepSeek-Coder (33B, variant unspecified)',
        '10': 'DeepSeek-Coder (6.7B, variant unspecified)',
      },
      metrics: { bleu: 1, rougeL: 2, rouge1: 3, edit: 4 },
    },
  ],
});
