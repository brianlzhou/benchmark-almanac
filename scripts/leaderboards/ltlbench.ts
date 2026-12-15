import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'ltlbench',
  paper: '2407.05434',
  terms: 'Results from Table 1 of arXiv:2407.05434. The paper lists CC BY 4.0.',
  headline:
    'Table 1 reports accuracy over the 2,000 synthesised linear temporal logic problems under five prompting methods.',
  blocks: [
    {
      anchor: 'S6.T1',
      digest: 'cb7577ad42d9a8f64e50',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      model: 0,
      score: 1,
      figureDigest: 'f92d7fb7587075527c65',
      setting: 'Direct prompting',
    },
    {
      anchor: 'S6.T1',
      digest: 'cb7577ad42d9a8f64e50',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      model: 0,
      score: 2,
      figureDigest: 'f92d7fb7587075527c65',
      setting: 'Zero-shot chain of thought',
    },
    {
      anchor: 'S6.T1',
      digest: 'cb7577ad42d9a8f64e50',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      model: 0,
      score: 3,
      figureDigest: 'f92d7fb7587075527c65',
      setting: 'Few-shot chain of thought',
    },
    {
      anchor: 'S6.T1',
      digest: 'cb7577ad42d9a8f64e50',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      model: 0,
      score: 4,
      figureDigest: 'f92d7fb7587075527c65',
      setting: 'Self-consistency',
    },
    {
      anchor: 'S6.T1',
      digest: 'cb7577ad42d9a8f64e50',
      rows: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
      model: 0,
      score: 5,
      figureDigest: 'f92d7fb7587075527c65',
      setting: 'Least-to-most',
    },
  ],
});
