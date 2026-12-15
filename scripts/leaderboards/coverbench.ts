import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'coverbench',
  paper: '2408.03325',
  terms: 'Results from Table 2 of arXiv:2408.03325. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 2 reports macro F1 over the 733 vetted CoverBench examples. A score of 50 is the random baseline, and the two NLI classifiers have no chain-of-thought run.',
  blocks: [
    {
      anchor: 'S3.T2',
      digest: 'b3f73dc55652c18af7e3',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
      model: 0,
      score: 1,
      figureDigest: '5fb3b2cbdf7a8dab9099',
      names: {
        '3': 'Gemma-1.1-7b-it',
        '4': 'Mixtral-8x7B-Instruct',
        '7': 'Starling-LM-7B-beta-ExPO',
        '13': 'GPT-4o (10/2024)',
      },
      setting: 'Zero-shot',
    },
    {
      anchor: 'S3.T2',
      digest: 'b3f73dc55652c18af7e3',
      rows: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14],
      model: 0,
      score: 2,
      figureDigest: '5fb3b2cbdf7a8dab9099',
      names: {
        '3': 'Gemma-1.1-7b-it',
        '4': 'Mixtral-8x7B-Instruct',
        '7': 'Starling-LM-7B-beta-ExPO',
        '13': 'GPT-4o (10/2024)',
      },
      setting: 'Zero-shot chain of thought',
    },
  ],
});
