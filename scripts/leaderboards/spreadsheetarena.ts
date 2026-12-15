import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'spreadsheetarena',
  paper: '2603.10002',
  terms: 'Results from Table 1, Table 23, Table 24 of arXiv:2603.10002. The paper lists CC BY-NC-SA 4.0.',
  headline:
    'Table 1 anchors baseline Elo to GPT-4o at 1,000. The feature-adjusted rating removes the estimated contribution of observed output features. Tables 23 and 24 cover all executions, including those without votes.',
  costPer: 'run',
  stats: {
    featureElo: { name: 'Feature-adjusted Elo', unit: 'elo', better: 'higher' },
    deltaElo: { name: 'Reported Elo change', unit: 'elo' },
    deltaRank: { name: 'Reported rank change', unit: 'score' },
    executions: { name: 'Executions', unit: 'count' },
    inputAvg: { name: 'Average input', unit: 'tokens' },
    totalInput: { name: 'Total input', unit: 'tokens' },
    totalOutput: { name: 'Total output', unit: 'tokens' },
    totalTokens: { name: 'Total tokens', unit: 'tokens' },
  },
  blocks: [
    {
      anchor: 'S5.T1',
      digest: 'c3c6a4c5591abd947c35',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16],
      model: 0,
      score: 1,
      figureDigest: '03879ed56d77afd6bf42',
      names: {
        '2': 'Gemini 3 Pro (snapshot unspecified)',
        '9': 'Grok 4.1 Fast (snapshot unspecified)',
        '13': 'Kimi K2 Instruct (snapshot unspecified)',
        '14': 'GPT-4o (snapshot unspecified)',
        '15': 'Qwen3 30B (variant unspecified)',
      },
      metrics: { featureElo: 2, deltaElo: 3, deltaRank: 4 },
      supplements: [
        {
          anchor: 'A13.T23',
          digest: 'eb8a3f0ed56e85cdb4b8',
          rows: [2, 7, 3, 1, 15, 5, 6, 4, 12, 16, 8, 9, 10, 11, 13, 14],
          model: 0,
          metrics: { executions: 1, inputAvg: 2, totalInput: 4, totalOutput: 5, totalTokens: 6 },
          tokens: 3,
          figureDigest: 'eadc17f8422dda6d45ff',
        },
        {
          anchor: 'A13.T24',
          digest: '3043c130a34bca943271',
          rows: [2, 7, 1, 3, 13, 6, 5, 4, 14, 10, 8, 11, 12, 9, 15, 16],
          model: 0,
          metrics: {},
          cost: 6,
          figureDigest: '41aa25961e33b975cc05',
        },
      ],
    },
  ],
});
