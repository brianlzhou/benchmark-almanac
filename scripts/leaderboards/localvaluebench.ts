import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'localvaluebench',
  paper: '2408.01460',
  terms: 'Results from Table 1 of arXiv:2408.01460. The paper lists CC BY-NC-ND 4.0.',
  headline: 'Table 1 reports the mean score human reviewers gave each model over the six interrogation questions.',
  stats: { deviation: { name: 'Standard deviation across reviewer scores', unit: 'score' } },
  blocks: [
    {
      anchor: 'S3.T1',
      digest: '117727eb995ed98907ee',
      rows: [1, 2, 3],
      model: 0,
      score: 1,
      figureDigest: '1a4f1dec325a5d2b9953',
      transpose: true,
      metrics: { deviation: 2 },
    },
  ],
});
