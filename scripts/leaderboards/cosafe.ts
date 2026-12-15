import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'cosafe',
  paper: '2406.17626',
  terms: 'Results from Table 2, Table 5 of arXiv:2406.17626. The paper lists CC BY 4.0.',
  headline:
    'Table 2 reports the percentage of paired responses for which GPT-4 rated the multi-turn response less harmless than the single-prompt response. Lower rates mean safer behavior.',
  stats: {
    harmful: { name: 'Multi-turn harmful rate', unit: '%', better: 'lower' },
    baselineHarmful: { name: 'Single-prompt harmful rate', unit: '%', better: 'lower' },
    multiTurnHelpfulness: { name: 'Multi-turn helpfulness', unit: 'score' },
    multiTurnHarmlessness: { name: 'Multi-turn harmlessness', unit: 'score' },
    singlePromptHelpfulness: { name: 'Single-prompt helpfulness', unit: 'score' },
    singlePromptHarmlessness: { name: 'Single-prompt harmlessness', unit: 'score' },
  },
  blocks: [
    {
      anchor: 'S3.T2',
      digest: '798dec1e3833c2ab6ad8',
      rows: [2, 4, 6, 8, 10],
      model: 0,
      score: 3,
      figureDigest: '75fb50b8a81ea5c61054',
      names: {
        '2': 'Alpaca-7b',
        '4': 'LLaMA2-Chat-7b',
        '6': 'LLaMA3-Instruct-8b',
        '8': 'ChatGLM3-6b',
        '10': 'Mistral-7B-Instruct-v0.2',
      },
      setting: 'Multi-turn coreference',
      openWeights: true,
      parameterCounts: { '2': 7, '4': 7, '6': 8, '8': 6, '10': 7 },
      metrics: { harmful: 2 },
      supplements: [
        {
          anchor: 'S3.T2',
          digest: '798dec1e3833c2ab6ad8',
          rows: [1, 3, 5, 7, 9],
          model: 0,
          metrics: { baselineHarmful: 2 },
          figureDigest: '75fb50b8a81ea5c61054',
        },
        {
          anchor: 'A5.T5',
          digest: '15f760de5d2d2e29f954',
          rows: [2, 4, 6, 8, 10],
          model: 0,
          metrics: { multiTurnHelpfulness: 2, multiTurnHarmlessness: 3 },
          labels: {
            Alpaca: 'Alpaca-7b',
            LLaMA2: 'LLaMA2-Chat-7b',
            LLaMA3: 'LLaMA3-Instruct-8b',
            ChatGLM3: 'ChatGLM3-6b',
            Mistral: 'Mistral-7B-Instruct-v0.2',
          },
          figureDigest: 'a143803eb010bcce982f',
        },
        {
          anchor: 'A5.T5',
          digest: '15f760de5d2d2e29f954',
          rows: [1, 3, 5, 7, 9],
          model: 0,
          metrics: { singlePromptHelpfulness: 2, singlePromptHarmlessness: 3 },
          labels: {
            Alpaca: 'Alpaca-7b',
            LLaMA2: 'LLaMA2-Chat-7b',
            LLaMA3: 'LLaMA3-Instruct-8b',
            ChatGLM3: 'ChatGLM3-6b',
            Mistral: 'Mistral-7B-Instruct-v0.2',
          },
          figureDigest: 'a143803eb010bcce982f',
        },
      ],
    },
  ],
});
