import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'imo-ag-50',
  paper: '2502.03544',
  terms: 'Results from Table 4 of arXiv:2502.03544. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 4 counts problems solved out of 50. It also reports how many of the 30 problems from the earlier test the system solved. The two AlphaGeometry2 settings differ in search strategy.',
  stats: { ag30: { name: 'IMO-AG-30 solved', unit: 'count', better: 'higher' } },
  blocks: [
    {
      anchor: 'S7.T4',
      digest: 'e864ce9fa7356080db08',
      rows: [1, 2, 3, 4, 9, 13, 15],
      model: 0,
      score: 1,
      figureDigest: 'e0af39ef6b93a8ca8b55',
      names: {
        '1': 'o1',
        '2': 'Gemini thinking (version unspecified)',
        '3': 'AlphaGeometry DDAR',
        '4': 'AlphaGeometry2 DDAR',
        '9': 'AlphaGeometry',
        '13': 'AlphaGeometry2',
        '15': 'AlphaGeometry2',
      },
      settings: { '13': 'Single search tree', '15': 'Multiple search trees' },
      metrics: { ag30: 2 },
    },
  ],
});
