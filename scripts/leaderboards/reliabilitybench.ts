import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'reliabilitybench',
  paper: '2601.06112',
  terms: 'Results from Table 5, Table 10 of arXiv:2601.06112. The paper lists CC BY 4.0.',
  headline:
    'Table 5 measures the share of tasks where both trials succeed. Each model runs 480 episodes across ReAct and Reflexion. Costs and token counts cover the whole run.',
  costPer: 'run',
  stats: {
    epsilon00: { name: 'Epsilon 0.0', unit: '%', better: 'higher' },
    epsilon01: { name: 'Epsilon 0.1', unit: '%', better: 'higher' },
    epsilon02: { name: 'Epsilon 0.2', unit: '%', better: 'higher' },
    runTokens: { name: 'Total tokens', unit: 'tokens', better: 'lower' },
    costHundred: { name: 'Cost per 100 episodes', unit: 'usd', better: 'lower' },
    costRatio: { name: 'Cost ratio', unit: 'score', better: 'lower' },
  },
  blocks: [
    {
      anchor: 'S5.T5',
      digest: '16fc6c388da8497e2ad2',
      rows: [1, 2],
      model: 0,
      score: 1,
      figureDigest: 'e13506f2b60f36f61c83',
      cost: 5,
      metrics: { epsilon00: 2, epsilon01: 3, epsilon02: 4 },
      supplements: [
        {
          anchor: 'S5.T10',
          digest: '276acea3f5c25968879f',
          rows: [1, 2],
          model: 0,
          metrics: { runTokens: 1, costHundred: 3, costRatio: [4, 1, 'speedup'] },
          figureDigest: '0ff794bfba4f9fccc4b3',
        },
      ],
    },
  ],
});
