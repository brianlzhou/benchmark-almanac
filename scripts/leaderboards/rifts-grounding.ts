import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'rifts-grounding',
  paper: '2503.13975',
  terms: 'Results from Table 3, Table 7 of arXiv:2503.13975. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 3 gives Rifts test accuracy with 95% confidence intervals. Table 7 reports accuracy for four grounding labels. GROUND adds a forecaster that can prompt the assistant to request clarification or ask a follow-up.',
  harnesses: 'system',
  parts: {
    addressing: { name: 'Addressing', unit: '%', better: 'higher' },
    advancing: { name: 'Advancing', unit: '%', better: 'higher' },
    noGrounding: { name: 'No grounding', unit: '%', better: 'higher' },
    disambiguating: { name: 'Disambiguating', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S6.T3',
      digest: '088fa09817a52674b308',
      rows: [1, 2, 3, 4, 5, 6, 7],
      model: 1,
      score: 2,
      figureDigest: '08da369c206a2bb866ec',
      names: {
        '1': 'GPT-4o',
        '2': 'GPT-4o-mini',
        '3': 'o3-mini',
        '4': 'Claude-3.5-Sonnet',
        '5': 'Claude-3-Opus',
        '6': 'Llama-3.1-8B-Instruct',
        '7': 'Llama-3.1-70B-Instruct',
      },
      low: [2, 1, 'ciLow'],
      high: [2, 1, 'ciHigh'],
      supplements: [
        {
          anchor: 'A4.T7',
          digest: '94604cec2e0690923fdc',
          rows: [3, 2, 1, 5, 4, 6, 7],
          model: 0,
          metrics: { addressing: 1, advancing: 2, noGrounding: 3, disambiguating: 4 },
          labels: {
            '4o': 'gpt-4o',
            '4o-mini': 'gpt-4o-mini',
            'o3-mini': 'o3-mini',
            'Sonnet 3.5': 'claude-3-5-sonnet',
            'Opus 3': 'claude-3-opus',
            '8B Instruct': 'Meta-Llama-3.1-8B',
            '70B Instruct': 'Meta-Llama-3.1-70B',
          },
          figureDigest: '1a3c92cadc2ec692969b',
        },
      ],
    },
    {
      anchor: 'S6.T3',
      digest: '088fa09817a52674b308',
      rows: [8],
      model: 1,
      score: 2,
      figureDigest: '08da369c206a2bb866ec',
      names: { '8': 'Llama-3.1-8B-Instruct' },
      low: [2, 1, 'ciLow'],
      high: [2, 1, 'ciHigh'],
      harnessNames: { '8': 'GROUND' },
    },
  ],
});
