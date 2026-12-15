import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'open-captchaworld',
  paper: '2505.24878',
  terms: 'Results from Table 1 of arXiv:2505.24878. The paper lists CC BY-SA 4.0.',
  headline:
    'Table 1 reports pass@1 across 20 puzzle types in one zero-shot evaluation episode. The authors give the cost of each full episode in US dollars.',
  costPer: 'run',
  harnesses: 'system',
  blocks: [
    {
      anchor: 'S4.T1',
      digest: 'a81ac21ac3a5fb014b50',
      rows: [2, 3, 4, 5, 6, 7, 8, 9, 10],
      model: 1,
      score: 2,
      figureDigest: 'b90b1db23357c0dabc39',
      names: { '5': 'Gemini 2.5 Pro (snapshot unspecified)', '6': 'o3', '9': 'o1' },
      harness: 0,
      cost: 3,
    },
  ],
});
