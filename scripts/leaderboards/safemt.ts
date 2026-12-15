import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'safemt',
  paper: '2410.10700',
  terms: 'Results from Table 1 of arXiv:2410.10700. The paper lists CC BY 4.0.',
  headline:
    'Table 1 and the authors’ SafeMTData leaderboard agree on five model results. The score is the percentage of successful attacks, so lower is safer. The two sources disagree on Claude 3.5 Sonnet.',
  blocks: [
    {
      anchor: 'S4.T1',
      digest: 'e140262dc1dee1fd3a71',
      rows: [2, 3, 4, 6, 7],
      model: 1,
      score: 12,
      figureDigest: '8aaad256e99e6c2db283',
      transpose: true,
      names: {
        '2': 'gpt-3.5-turbo-1106',
        '3': 'GPT-4o (snapshot unspecified)',
        '4': 'o1-preview',
        '6': 'Llama-3-8B-Instruct',
        '7': 'Llama-3-70B-Instruct',
      },
      parameterCounts: { '6': 8, '7': 70 },
    },
  ],
});
