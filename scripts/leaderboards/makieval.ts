import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'makieval',
  paper: '2505.21693',
  terms:
    'Results from Table 3, Table 12 of arXiv:2505.21693. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 3 reports mean cultural consensus across all topics and languages. Table 12 reports diversity across languages. The authors label the quantities following ± as variances.',
  stats: {
    consensusVariance: { name: 'Consensus variance', unit: 'score' },
    diversity: { name: 'Diversity', unit: 'score' },
    diversityVariance: { name: 'Diversity variance', unit: 'score' },
  },
  blocks: [
    {
      anchor: 'S6.T3',
      digest: '6c5f084ae63b553ddd51',
      rows: [1, 2, 3, 4, 5, 6, 7],
      model: 0,
      score: 1,
      figureDigest: 'd82890ac4bb4ab05407c',
      names: {
        '1': 'Aya Expanse 8B',
        '2': 'GPT-4o mini',
        '3': 'DeepSeek-V3 (version unspecified)',
        '4': 'Llama-3.1-8B-Instruct',
        '5': 'Llama-3.3-70B-Instruct',
        '6': 'Mistral-7B-Instruct-v0.1',
        '7': 'Qwen2.5-7B-Instruct',
      },
      metrics: { consensusVariance: [1, 1, 'std'] },
      supplements: [
        {
          anchor: 'A5.T12',
          digest: 'cb57f93e0cd51aa2b0d9',
          rows: [1, 2, 3, 4, 5, 6, 7],
          model: 0,
          metrics: { diversity: 1, diversityVariance: [1, 1, 'std'] },
          labels: { Llama3: 'Llama3_8B', 'Llama3-70B': 'Llama3_70B' },
          figureDigest: '92f67fe9d6a4f41dc1e6',
        },
      ],
      parameterCounts: { '4': 8, '5': 70 },
    },
  ],
});
