import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'evo-bench',
  paper: '2608.09096',
  terms: 'Results from Table 2 of arXiv:2608.09096. The paper lists CC BY 4.0.',
  headline:
    'Table 2 ranks models by the overall score of the harness they developed for the fixed DeepSeek-V4-Flash policy. Each model starts with CodeAct and has 20 iterations within 48 hours.',
  parts: { search: { name: 'Search' }, office: { name: 'Office' }, general: { name: 'General' } },
  stats: {
    searchGain: { name: 'Search gain', unit: 'score', better: 'higher' },
    officeGain: { name: 'Office gain', unit: 'score', better: 'higher' },
    generalGain: { name: 'General gain', unit: 'score', better: 'higher' },
    overallGain: { name: 'Overall gain', unit: 'score', better: 'higher' },
    anytime: { name: 'AnytimeVal', unit: 'score', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T2',
      digest: '04eef44dc4168387c702',
      rows: [2, 3, 4, 5, 6, 7, 8, 10, 11],
      model: 1,
      score: [5, 1, 'signedScore'],
      figureDigest: 'f4c7d99062e2284353c2',
      weightRows: { '10': true, '11': true },
      metrics: {
        search: [2, 1, 'signedScore'],
        office: [3, 1, 'signedScore'],
        general: [4, 1, 'signedScore'],
        searchGain: [2, 1, 'delta'],
        officeGain: [3, 1, 'delta'],
        generalGain: [4, 1, 'delta'],
        overallGain: [5, 1, 'delta'],
        anytime: 6,
      },
    },
  ],
});
