import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'graph-theory-bench',
  paper: '2609.12265',
  terms: 'Results from Table 4 of arXiv:2609.12265. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 4 reports GT Bench accuracy for four equivalent input formats. Every graph problem is available in each format.',
  blocks: [
    {
      anchor: 'S4.T4',
      digest: '67ba425074fa3af3978e',
      rows: [1, 2, 3, 4, 5, 6, 7, 8],
      model: 0,
      score: 1,
      figureDigest: '790178875436fde5793d',
      setting: 'Natural language',
    },
    {
      anchor: 'S4.T4',
      digest: '67ba425074fa3af3978e',
      rows: [1, 2, 3, 4, 5, 6, 7, 8],
      model: 0,
      score: 2,
      figureDigest: '790178875436fde5793d',
      setting: 'Structured language',
    },
    {
      anchor: 'S4.T4',
      digest: '67ba425074fa3af3978e',
      rows: [1, 2, 3, 4, 5, 6, 7, 8],
      model: 0,
      score: 3,
      figureDigest: '790178875436fde5793d',
      setting: 'Adjacency matrix',
    },
    {
      anchor: 'S4.T4',
      digest: '67ba425074fa3af3978e',
      rows: [1, 2, 3, 4, 5, 6, 7, 8],
      model: 0,
      score: 4,
      figureDigest: '790178875436fde5793d',
      setting: 'Adjacency list',
    },
  ],
});
