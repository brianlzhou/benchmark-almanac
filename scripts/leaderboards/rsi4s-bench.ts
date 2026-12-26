import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'rsi4s-bench',
  // Later editions change the model pool and the pairwise win shares.
  paper: '2612.10785v1',
  terms: 'Results from Table 2 of arXiv:2612.10785v1. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 2 reports pairwise win share across all 48 projects separately for L3 and L4. Domain scores pool both levels. L5 covers seven transfer tasks.',
  aliases: { 'Deepseek-4.1-Flash': 'deepseek-v4-1-flash' },
  stats: {
    lifeSciences: { name: 'Life sciences (L3 and L4 pooled)', unit: '%', better: 'higher' },
    chemistry: { name: 'Chemistry (L3 and L4 pooled)', unit: '%', better: 'higher' },
    materials: { name: 'Materials science (L3 and L4 pooled)', unit: '%', better: 'higher' },
    environment: { name: 'Environment and energy (L3 and L4 pooled)', unit: '%', better: 'higher' },
    medicine: { name: 'Medicine and public health (L3 and L4 pooled)', unit: '%', better: 'higher' },
    transfer: { name: 'L5 transfer win share on seven tasks', unit: '%', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S5.T2',
      digest: '858465734da3b5bf8c42',
      rows: [2, 3, 4, 5, 6, 7, 8],
      model: 0,
      score: 1,
      figureDigest: '746ede126315cc3a63c7',
      setting: 'L3',
      metrics: { lifeSciences: 4, chemistry: 5, materials: 6, environment: 7, medicine: 8, transfer: 3 },
    },
    {
      anchor: 'S5.T2',
      digest: '858465734da3b5bf8c42',
      rows: [2, 3, 4, 5, 6, 7, 8],
      model: 0,
      score: 2,
      figureDigest: '746ede126315cc3a63c7',
      setting: 'L4',
      metrics: { lifeSciences: 4, chemistry: 5, materials: 6, environment: 7, medicine: 8, transfer: 3 },
    },
  ],
});
