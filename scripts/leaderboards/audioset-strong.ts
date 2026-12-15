import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'audioset-strong',
  paper: '2105.07031',
  terms: 'Results from Table 1 of arXiv:2105.07031. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 1 gives d-prime on the strong-label evaluation with explicit negatives. The authors also report label-weighted label-ranking average precision for each training setup.',
  stats: { lwlrap: { name: 'Label-weighted label-ranking average precision', unit: 'score', better: 'higher' } },
  blocks: [
    {
      anchor: 'S4.T1',
      digest: '9f20d0f0af37fa0fa25f',
      rows: [2, 3, 4, 5, 6, 7],
      model: 0,
      score: 3,
      names: {
        '2': 'ResNet-50 (AudioSet)',
        '3': 'ResNet-50 (AudioSet)',
        '4': 'ResNet-50 (AudioSet)',
        '5': 'ResNet-50 (AudioSet)',
        '6': 'ResNet-50 (AudioSet)',
        '7': 'ResNet-50 (AudioSet)',
      },
      settings: {
        '2': 'Weak-67k',
        '3': 'Diffuse-67k',
        '4': 'Strong-67k',
        '5': 'Weak-1.8M',
        '6': 'Weak-1.8M + Diffuse, μ = 0.7',
        '7': 'Weak-1.8M + Strong, μ = 0.8',
      },
      metrics: { lwlrap: 4 },
    },
  ],
});
