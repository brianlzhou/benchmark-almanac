import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'toolscan',
  paper: '2411.13547',
  terms: 'Results from Table 4 of arXiv:2411.13547. The paper lists CC BY 4.0.',
  headline:
    'Table 4 reports one-shot query success. The seven diagnostic percentages measure calls without each error. Higher is better throughout.',
  stats: {
    iac: { name: 'No insufficient API calls', unit: '%', better: 'higher' },
    rac: { name: 'No repeated API calls', unit: '%', better: 'higher' },
    iav: { name: 'No incorrect argument values', unit: '%', better: 'higher' },
    ife: { name: 'No invalid format errors', unit: '%', better: 'higher' },
    iat: { name: 'No incorrect argument types', unit: '%', better: 'higher' },
    ian: { name: 'No incorrect argument names', unit: '%', better: 'higher' },
    ifn: { name: 'No incorrect function names', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S8.T4',
      digest: 'b65de1dab3c4c181b1e7',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13],
      model: 0,
      score: [1, 100],
      figureDigest: '3b145431776d8922a5a3',
      names: {
        '3': 'GPT-4o-turbo-2024-05-13 (paper label)',
        '6': 'Code-Llama-13B (variant unspecified)',
        '9': 'Meta-Llama3-8b (variant unspecified)',
      },
      setting: 'One-shot',
      metrics: { iac: [2, 100], rac: [3, 100], iav: [4, 100], ife: [5, 100], iat: [6, 100], ian: [7, 100], ifn: [8, 100] },
    },
  ],
});
