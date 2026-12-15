import { publishedArxiv } from '../lib/boards/published-arxiv.ts';

export default publishedArxiv({
  benchmark: 'gpic',
  paper: '2605.30341',
  terms: 'Results from Table 3 of arXiv:2605.30341. The paper lists the arXiv.org perpetual non-exclusive license.',
  headline:
    'Table 3 reports Fréchet distance for JiT-T2I trained for one epoch on GPIC-Full. The model generated images for the 50,000 released test captions with three classifier-free guidance scales.',
  stats: {
    precision: { name: 'Precision', unit: 'score', better: 'higher' },
    recall: { name: 'Recall', unit: 'score', better: 'higher' },
    density: { name: 'Density', unit: 'score', better: 'higher' },
    coverage: { name: 'Coverage', unit: 'score', better: 'higher' },
  },
  blocks: [
    {
      anchor: 'S4.T3',
      digest: '3881a8aef15bfa3fbcef',
      rows: [1, 2, 3],
      model: 0,
      score: 1,
      figureDigest: 'c7773b440c4f84dec401',
      names: { '1': 'JiT-T2I', '2': 'JiT-T2I', '3': 'JiT-T2I' },
      settings: { '1': 'CFG 1.75', '2': 'CFG 4.00', '3': 'CFG 6.25' },
      metrics: { precision: 2, recall: 3, density: 4, coverage: 5 },
    },
  ],
});
