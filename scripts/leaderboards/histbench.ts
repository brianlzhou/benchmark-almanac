import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'histbench',
  paper: '2505.20246',
  terms: 'Results from Table 5 of arXiv:2505.20246. The paper lists CC BY-NC-SA 4.0.',
  headline:
    'Table 5 reports average HistBench accuracy across three difficulty levels. The authors distinguish pass@1 and pass@2 for two agent systems. Other rows use the online setting.',
  harnesses: 'system',
  parts: { level1: { name: 'Level 1' }, level2: { name: 'Level 2' }, level3: { name: 'Level 3' } },
  blocks: [
    {
      anchor: 'S5.T5',
      digest: 'bce0b4aba26e99631230',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9],
      model: 0,
      score: 5,
      figureDigest: '22297b3ce768a86a53d6',
      names: {
        '1': 'GPT-4o (snapshot unspecified)',
        '2': 'GPT-4o (snapshot unspecified)',
        '3': 'GPT-4o (snapshot unspecified)',
        '4': 'GPT-4o (snapshot unspecified)',
        '5': 'DeepSeek-R1 (version unspecified)',
        '6': 'GPT-4o (snapshot unspecified)',
        '7': 'o4-mini',
        '8': 'o3',
        '9': 'Grok 3',
      },
      settings: {
        '1': 'pass@1',
        '2': 'pass@2',
        '3': 'pass@1',
        '4': 'pass@2',
        '5': 'Online',
        '6': 'Online',
        '7': 'Online · high reasoning',
        '8': 'Online',
        '9': 'Online',
      },
      harnessNames: { '1': 'HistAgent', '2': 'HistAgent', '3': 'ODR-smolagents', '4': 'ODR-smolagents' },
      metrics: { level1: 2, level2: 3, level3: 4 },
    },
  ],
});
