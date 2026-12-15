import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'tag-bench',
  paper: '2408.14717',
  terms: 'Results from Table 1, Table 2 of arXiv:2408.14717. The paper lists CC BY 4.0.',
  headline:
    'Table 1 reports exact match over the 80 modified BIRD queries, averaged across the match-based, comparison and ranking types. The aggregation type carries no accuracy. Every pipeline runs on Llama-3.1-70B-Instruct.',
  harnesses: 'system',
  parts: {
    matchBased: { name: 'Match-based', unit: '%', better: 'higher', group: 'Query type' },
    comparison: { name: 'Comparison', unit: '%', better: 'higher', group: 'Query type' },
    ranking: { name: 'Ranking', unit: '%', better: 'higher', group: 'Query type' },
    knowledge: { name: 'Requires world knowledge', unit: '%', better: 'higher', group: 'Capability' },
    reasoning: { name: 'Requires semantic reasoning', unit: '%', better: 'higher', group: 'Capability' },
  },
  stats: { executionTime: { name: 'Mean execution time per query', unit: 'seconds', better: 'lower' } },
  blocks: [
    {
      anchor: 'S4.T1',
      digest: '5b119dcdd29296f4ee33',
      rows: [2, 3, 4, 5, 6],
      model: 0,
      score: [1, 100],
      figureDigest: '90a22eacf5f25e29884e',
      names: {
        '2': 'Llama-3.1-70B-Instruct',
        '3': 'Llama-3.1-70B-Instruct',
        '4': 'Llama-3.1-70B-Instruct',
        '5': 'Llama-3.1-70B-Instruct',
        '6': 'Llama-3.1-70B-Instruct',
      },
      harnessNames: {
        '2': 'Text2SQL',
        '3': 'RAG',
        '4': 'Retrieval + LM Rank',
        '5': 'Text2SQL + LM',
        '6': 'Hand-written TAG',
      },
      metrics: { matchBased: [3, 100], comparison: [5, 100], ranking: [7, 100], executionTime: 2 },
      supplements: [
        {
          anchor: 'S4.T2',
          digest: '342e7c5677dfa1195379',
          rows: [2, 3, 4, 5, 6],
          model: 0,
          metrics: { knowledge: [1, 100], reasoning: [3, 100] },
          figureDigest: '47920191b02fd6563507',
        },
      ],
    },
  ],
});
