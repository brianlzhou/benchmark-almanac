import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'intentbench-alibaba',
  paper: '2506.21277',
  terms: 'Results from Table 3 of arXiv:2506.21277. The paper lists CC BY-NC-ND 4.0.',
  headline:
    'Table 3 reports average IntentBench accuracy. GPT-4o and o1 use audio transcripts. The paper reports HumanOmniV2 and three training variants separately.',
  parts: {
    why: { name: 'Why', unit: '%', better: 'higher', group: 'Social' },
    how: { name: 'How', unit: '%', better: 'higher', group: 'Social' },
    what: { name: 'What', unit: '%', better: 'higher', group: 'Social' },
    when: { name: 'When', unit: '%', better: 'higher', group: 'Social' },
    whoOrWhich: { name: 'Who or which', unit: '%', better: 'higher', group: 'Social' },
    other: { name: 'Other', unit: '%', better: 'higher', group: 'Social' },
    emotion: { name: 'Emotion' },
    deception: { name: 'Deception' },
  },
  blocks: [
    {
      anchor: 'S5.T3',
      digest: '1867c718b65a2c0de36c',
      rows: [3, 4, 5, 7, 8, 9, 10, 12, 13, 14, 15],
      model: 0,
      score: 10,
      figureDigest: '52fff6dbc2cc37c9500d',
      names: {
        '3': 'GPT-4o',
        '4': 'o1',
        '5': 'Gemini 2.5 Pro (snapshot unspecified)',
        '7': 'MiniCPM-o 8B (version unspecified)',
        '9': 'Ola-7B',
        '10': 'Qwen2.5-Omni-7B',
        '12': 'HumanOmniV2',
        '13': 'HumanOmniV2 SFT (CoT)',
        '14': 'HumanOmniV2 without extra rewards',
        '15': 'HumanOmniV2 without context and extra rewards',
      },
      settings: { '3': 'Transcript', '4': 'Thinking · transcript', '5': 'Thinking' },
      parameterCounts: { '7': 8, '8': 7, '9': 7, '10': 7, '12': 7, '13': 7, '14': 7, '15': 7 },
      metrics: { why: 2, how: 3, what: 4, when: 5, whoOrWhich: 6, other: 7, emotion: 8, deception: 9 },
    },
  ],
});
