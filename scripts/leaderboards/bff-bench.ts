import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'bff-bench',
  paper: '2503.05061',
  terms: 'Results from Table 2 of arXiv:2503.05061. The paper lists CC BY-NC-SA 4.0.',
  headline:
    'Table 2 gives the percentage of correct answers on the 160 BFF-Bench questions as graded by human domain experts. The separate VERDICTS study evaluates judges across two question collections.',
  blocks: [
    {
      anchor: 'S5.T3',
      digest: '4615bb5477fda7d15c99',
      rows: [1, 2, 3, 4, 5, 6],
      model: 0,
      score: 1,
      figureDigest: '4cde5845eee8837ab8c4',
      names: { '3': 'Phi-4' },
    },
  ],
});
