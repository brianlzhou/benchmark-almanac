import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'video-to-valence',
  paper: '2210.10039',
  terms: 'Results from Table 3 of arXiv:2210.10039. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 3 reports pairwise accuracy on the Video to Valence test. The two STAM models sample eight and sixteen frames. Listwise accuracy measures longer rankings.',
  stats: { listwise: { name: 'Listwise accuracy', unit: '%', better: 'higher' } },
  blocks: [
    {
      anchor: 'S5.T3',
      digest: 'f3d0f22ff45123813a74',
      rows: [2, 3, 4, 5],
      model: 0,
      score: 1,
      names: { '2': 'STAM-8 (V2V)', '3': 'STAM-8 (V2V)', '4': 'STAM-8 (V2V)', '5': 'STAM-8 (V2V)' },
      settings: { '2': 'Baseline', '3': 'VCE loss', '4': 'Kinetics pretraining', '5': 'Kinetics pretraining and VCE loss' },
      metrics: { listwise: 3 },
    },
    {
      anchor: 'S5.T3',
      digest: 'f3d0f22ff45123813a74',
      rows: [2, 3, 4, 5],
      model: 0,
      score: 2,
      names: { '2': 'STAM-16 (V2V)', '3': 'STAM-16 (V2V)', '4': 'STAM-16 (V2V)', '5': 'STAM-16 (V2V)' },
      settings: { '2': 'Baseline', '3': 'VCE loss', '4': 'Kinetics pretraining', '5': 'Kinetics pretraining and VCE loss' },
      metrics: { listwise: 4 },
    },
  ],
});
