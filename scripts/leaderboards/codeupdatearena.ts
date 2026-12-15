import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'codeupdatearena',
  paper: '2407.06249',
  terms: 'Results from Table 4 of arXiv:2407.06249. The paper lists CC BY 4.0.',
  headline:
    'Table 4 reports UPass@1, the share of the 670 program-synthesis tasks solved with the updated API after knowledge editing. Rows other than the base model also print the change against that model.',
  harnesses: 'system',
  stats: {
    updatePass5: { name: 'Update pass@5', unit: '%', better: 'higher' },
    specificity1: { name: 'Specificity pass@1', unit: '%', better: 'higher' },
    specificity5: { name: 'Specificity pass@5', unit: '%', better: 'higher' },
    withDocs1: { name: 'Pass@1 with the update in context', unit: '%', better: 'higher' },
    withDocs5: { name: 'Pass@5 with the update in context', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S6.T4',
      digest: '3be557e71dc70454cfc6',
      rows: [2, 4, 6, 10, 14],
      model: 0,
      score: 2,
      figureDigest: '1353c67b3515597d6a67',
      names: { '2': 'GPT-4', '4': 'Claude-3.5', '6': 'CodeLlama', '10': 'DS-Coder-v1', '14': 'DS-Coder-v1.5' },
      harness: 1,
      metrics: { updatePass5: 3, specificity1: 4, specificity5: 5, withDocs1: 6, withDocs5: 7 },
    },
    {
      anchor: 'S6.T4',
      digest: '3be557e71dc70454cfc6',
      rows: [3, 5, 7, 8, 9, 11, 12, 13, 15, 16, 17],
      model: 0,
      score: [2, 1, 'signedScore'],
      figureDigest: '1353c67b3515597d6a67',
      names: {
        '3': 'GPT-4',
        '5': 'Claude-3.5',
        '7': 'CodeLlama',
        '8': 'CodeLlama',
        '9': 'CodeLlama',
        '11': 'DS-Coder-v1',
        '12': 'DS-Coder-v1',
        '13': 'DS-Coder-v1',
        '15': 'DS-Coder-v1.5',
        '16': 'DS-Coder-v1.5',
        '17': 'DS-Coder-v1.5',
      },
      harness: 1,
      metrics: {
        updatePass5: [3, 1, 'signedScore'],
        specificity1: [4, 1, 'signedScore'],
        specificity5: [5, 1, 'signedScore'],
        withDocs1: [6, 1, 'signedScore'],
        withDocs5: [7, 1, 'signedScore'],
      },
    },
  ],
});
