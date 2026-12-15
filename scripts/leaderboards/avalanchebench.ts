import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'avalanchebench',
  paper: '2605.24183v1',
  terms: 'Results from Table 2 of arXiv:2605.24183v1. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 2 gives the mean percentage of the available rubric points across three trials. Cortex Code v1.0.80 uses Claude Opus 4.7 both as agent backbone and as judge.',
  harnesses: 'system',
  stats: { scoreSD: { name: 'Score SD', unit: '%' } },
  blocks: [
    {
      anchor: 'S4.T2',
      digest: 'bccf59cd7919a5648af7',
      rows: [1, 2, 3],
      model: 0,
      score: 1,
      figureDigest: '814bd7a665c39621a44f',
      names: { '1': 'Claude Opus 4.7', '2': 'Claude Opus 4.7', '3': 'Claude Opus 4.7' },
      setting: 0,
      harness: 'Cortex Code v1.0.80',
      trialCount: 3,
      metrics: { scoreSD: [1, 1, 'std'] },
    },
  ],
});
