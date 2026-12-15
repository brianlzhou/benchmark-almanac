import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'rubricbench',
  paper: '2603.01562',
  terms: 'Results from Table 2 of arXiv:2603.01562. The paper lists CC BY 4.0.',
  headline:
    'Table 2 reports agreement with expert preferences. Prompted methods and the human-written rubric oracle have separate settings. Trained reward models keep their own names.',
  harnesses: 'system',
  parts: {
    instructionFollowing: { name: 'Instruction following' },
    sTEM: { name: 'STEM' },
    code: { name: 'Code' },
    safety: { name: 'Safety' },
    chat: { name: 'Chat' },
  },
  blocks: [
    {
      anchor: 'S4.T2',
      digest: '1d87d0417901ae98bd15',
      rows: [3, 4, 5, 6, 7, 8, 12, 13],
      model: 0,
      score: 8,
      figureDigest: '7cac2d8c7a94c3e56e04',
      settings: {
        '3': 'MoE · Llama-3-8B',
        '4': 'Bradley-Terry · InternLM2-20B',
        '5': 'Bradley-Terry · Llama-3.1-8B-Inst',
        '6': 'CoT + Score · Llama-3.3-49B',
        '7': 'CoT · Qwen-3-14B',
        '8': 'Long CoT · Qwen-2.5-32B',
        '12': 'Finetuned · Llama-3.1-70B',
        '13': 'Finetuned · GPT-OSS-20B',
      },
      metrics: { instructionFollowing: 3, sTEM: 4, code: 5, safety: 6, chat: 7 },
    },
    {
      anchor: 'S4.T2',
      digest: '1d87d0417901ae98bd15',
      rows: [10, 11, 15, 16, 17, 18, 19, 20, 21, 22, 24, 25, 26, 27],
      model: 2,
      score: 8,
      figureDigest: '7cac2d8c7a94c3e56e04',
      setting: 1,
      harness: 0,
      metrics: { instructionFollowing: 3, sTEM: 4, code: 5, safety: 6, chat: 7 },
    },
  ],
});
