import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'stackeval',
  paper: '2412.05288',
  terms: 'Results from Table 5 of arXiv:2412.05288. The paper lists CC BY-NC-SA 4.0.',
  headline:
    'Table 5 reports the share of StackEval answers accepted with a rating of 2 or 3. StackUnseen is the companion test in the same paper.',
  aliases: { 'Claude-v3 Opus': 'claude-3-opus', 'Claude-v3 Haiku': 'claude-3-haiku' },
  stats: { stackUnseen: { name: 'StackUnseen acceptance rate', unit: '%', better: 'higher' } },
  blocks: [
    {
      anchor: 'A1.T5',
      digest: 'd296b72184deba1df011',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24],
      model: 0,
      score: 2,
      figureDigest: '4df7efb0180037cd4856',
      names: {
        '3': 'Gemini-1.5 Pro (snapshot unspecified)',
        '4': 'Claude-3.5 Sonnet (snapshot unspecified)',
        '5': 'GPT-4 Turbo (snapshot unspecified)',
        '7': 'Gemini-1.5 Flash (snapshot unspecified)',
        '8': 'GPT-4o (snapshot unspecified)',
        '12': 'GPT-4o Mini (snapshot unspecified)',
        '16': 'GPT-4 (snapshot unspecified)',
        '18': 'Mistral Small (snapshot unspecified)',
        '22': 'GPT-3.5 Turbo (snapshot unspecified)',
      },
      setting: 'Direct answers, temperature 0.01, seed 42, 2,048-token limit',
      metrics: { stackUnseen: 3 },
    },
  ],
});
