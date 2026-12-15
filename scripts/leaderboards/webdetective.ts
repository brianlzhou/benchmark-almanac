import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'webdetective',
  paper: '2510.05137',
  terms: 'Results from Table 2, Table 6 of arXiv:2510.05137. The paper lists CC BY 4.0.',
  headline:
    'Table 2 reports pass@1 on 200 hint-free questions in the Wikipedia sandbox with 40 tool calls and 32K context. EvidenceLoop uses breadth and iteration limits of three. Table 6 identifies separate backbone comparisons.',
  reference: ['ReAct'],
  harnesses: 'system',
  stats: {
    suff: { name: 'Knowledge sufficiency', unit: '%', better: 'higher' },
    search: { name: 'Search score', unit: '%', better: 'higher' },
    generation: { name: 'Generation score', unit: '%', better: 'higher' },
    refusal: { name: 'Good refusal F1', unit: '%', better: 'higher' },
    util: { name: 'Knowledge utilization F1', unit: '%', better: 'higher' },
    forget: { name: 'Forget', unit: '%', better: 'lower' },
    astray: { name: 'Lead-astray', unit: '%', better: 'lower' },
  },
  blocks: [
    {
      anchor: 'S4.T2',
      digest: '41c7b3b72d1742c86dc8',
      rows: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28],
      model: 1,
      score: 9,
      figureDigest: '44eb61f48f8ab5d0a000',
      names: {
        '10': 'Claude Sonnet 4',
        '11': 'Claude Opus 4',
        '13': 'Gemini 2.5 Flash (snapshot unspecified)',
        '16': 'Qwen3-30B-Think (version unspecified)',
        '17': 'Qwen3-235B-Think (version unspecified)',
        '25': 'DeepSeek-R1 (snapshot unspecified)',
        '28': 'DeepSeek-R1 (snapshot unspecified)',
      },
      harness: 'ReAct',
      settings: { '10': 'Thinking', '11': 'Thinking', '13': 'Thinking', '16': 'Thinking', '17': 'Thinking' },
      harnessNames: { '28': 'EvidenceLoop' },
      metrics: { suff: 2, search: 3, generation: 4, refusal: 5, util: 6, forget: 7, astray: 8 },
    },
    {
      anchor: 'A5.T6',
      digest: '0f323c266d37bd5534b3',
      rows: [2, 3, 6, 7],
      model: 0,
      score: 4,
      figureDigest: '67f87730c4430d4df3b7',
      names: { '2': 'DeepSeek-R1-0528', '3': 'DeepSeek-R1-0528', '6': 'GLM-4.5-Air', '7': 'GLM-4.5-Air' },
      harnessNames: { '2': 'ReAct', '3': 'EvidenceLoop', '6': 'ReAct', '7': 'EvidenceLoop' },
      metrics: { suff: 1, search: 2, util: 3 },
    },
  ],
});
